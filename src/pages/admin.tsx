import { useEffect, useRef, useState } from 'react'
import { Link, useBlocker } from 'react-router-dom'
import { useConvex, useQuery, useMutation } from 'convex/react'
import { ConvexError } from 'convex/values'
import { api } from '../../convex/_generated/api'
import type { Id } from '../../convex/_generated/dataModel'
import LogoManager from '../components/LogoManager'
import TeamManager from '../components/TeamManager'
import ConvexErrorBoundary from '../components/ConvexErrorBoundary'
import { resizeImage } from '../lib/imageResize'

const SESSION_KEY = 'apexAdminToken'

const SERIF = 'Georgia, serif'
const TEXT = '#0C1929'
const ACCENT = '#96BFCF'

// Article body copy tops out around 860px wide; cap inline images well above
// that (with retina headroom) instead of serving whatever resolution the
// original upload was.
const MAX_ARTICLE_IMAGE_DIMENSION = 1600
// Hard cap on the uploaded file (after resizing); larger images are rejected.
const MAX_ARTICLE_IMAGE_BYTES = 1.5 * 1024 * 1024

function articleError(error: unknown, fallback: string) {
  if (error instanceof ConvexError && typeof error.data === 'string') return error.data
  return error instanceof Error ? error.message : fallback
}

function slugify(title: string) {
  return title
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

function emptyForm() {
  const now = new Date()
  const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map(part => String(part).padStart(2, '0')).join('-')
  return { title: '', date, category: '', description: '', content: '', slug: '', images: [] as Id<'_storage'>[] }
}

type AdminTab = 'list' | 'write' | 'placements' | 'sponsors' | 'team'
type ArticleRequest = 'open' | 'upload' | 'save' | 'delete'

function Admin() {
  // Restore session from localStorage on mount
  const [sessionToken, setSessionToken] = useState<string | null>(
    () => localStorage.getItem(SESSION_KEY)
  )
  const [pw, setPw] = useState('')
  const [pwError, setPwError] = useState(false)
  const [loginLoading, setLoginLoading] = useState(false)

  const [form, setForm] = useState(emptyForm)
  const savedForm = useRef(form)
  const [editing, setEditing] = useState<{ id: Id<'articles'>; revision: number } | null>(null)
  const [tab, setTab] = useState<AdminTab>('list')
  const [deleteConfirm, setDeleteConfirm] = useState<Id<'articles'> | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [articleRequest, setArticleRequest] = useState<ArticleRequest | null>(null)
  const articleRequestRef = useRef<ArticleRequest | null>(null)
  const contentRef = useRef<HTMLTextAreaElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const isDirty = (Object.keys(form) as (keyof typeof form)[]).some(key => form[key] !== savedForm.current[key])
  const blocker = useBlocker(isDirty || !!articleRequest)

  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm('Leave this page? Unsaved report changes will be lost.')) blocker.proceed()
    else blocker.reset()
  }, [blocker])

  useEffect(() => {
    if (!isDirty && !articleRequest) return
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [isDirty, articleRequest])

  const expiresAt = useQuery(
    api.adminAuth.validateSession,
    sessionToken ? { token: sessionToken } : 'skip'
  )

  const authed = typeof expiresAt === 'number' && expiresAt > Date.now()
  const convex = useConvex()
  const articles = useQuery(api.articles.list, authed && tab === 'list' ? {} : 'skip')
  const loginMutation = useMutation(api.adminAuth.adminLogin)
  const logoutMutation = useMutation(api.adminAuth.adminLogout)
  const createArticle = useMutation(api.articles.create)
  const updateArticle = useMutation(api.articles.update)
  const removeArticle = useMutation(api.articles.remove)
  const uploadImage = useMutation(api.articles.uploadImage)

  useEffect(() => {
    if (!sessionToken || expiresAt === undefined) return
    const timer = window.setTimeout(() => {
      if (localStorage.getItem(SESSION_KEY) === sessionToken) localStorage.removeItem(SESSION_KEY)
      setSessionToken(null)
    }, expiresAt === null ? 0 : Math.max(expiresAt - Date.now(), 0))
    return () => window.clearTimeout(timer)
  }, [sessionToken, expiresAt])

  function beginArticleRequest(request: ArticleRequest) {
    if (articleRequestRef.current) return false
    articleRequestRef.current = request
    setArticleRequest(request)
    setSaveError(null)
    return true
  }

  function finishArticleRequest() {
    articleRequestRef.current = null
    setArticleRequest(null)
  }

  async function handleLogin() {
    if (loginLoading || !pw) return
    setLoginLoading(true)
    setPwError(false)
    try {
      const token = await loginMutation({ password: pw })
      if (token) {
        localStorage.setItem(SESSION_KEY, token)
        setSessionToken(token)
        setPw('')
      } else {
        setPwError(true)
      }
    } catch {
      setPwError(true)
    } finally {
      setLoginLoading(false)
    }
  }

  async function handleLogout() {
    if (articleRequestRef.current || !sessionToken) return
    if (isDirty && !window.confirm('Discard unsaved changes to this report and sign out?')) return
    try {
      await logoutMutation({ token: sessionToken })
    } catch {
      setSaveError('Could not log out. Check your connection and try again.')
      return
    }
    localStorage.removeItem(SESSION_KEY)
    setSessionToken(null)
    resetForm()
  }

  async function startEdit(id: Id<'articles'>) {
    if (!sessionToken || !beginArticleRequest('open')) return
    try {
      const article = await convex.query(api.articles.getForEdit, { sessionToken, id })
      if (!article) throw new Error('This article is no longer available.')
      savedForm.current = { title: article.title, date: article.date, category: article.category ?? '', description: article.description ?? '', content: article.content, slug: article.slug, images: article.images ?? [] }
      setForm(savedForm.current)
      setEditing({ id: article._id, revision: article.revision ?? 0 })
      setTab('write')
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to open article')
    } finally {
      finishArticleRequest()
    }
  }

  function insertIntoContent(snippet: string, storageId: Id<'_storage'>) {
    const el = contentRef.current
    const start = el?.selectionStart ?? form.content.length
    const end = el?.selectionEnd ?? form.content.length
    const before = form.content.slice(0, start)
    const lead = before === '' || before.endsWith('\n') ? '' : '\n'
    const insert = `${lead}${snippet}\n`
    setForm(f => ({ ...f, content: before + insert + form.content.slice(end), images: [...f.images, storageId] }))
    requestAnimationFrame(() => {
      const caret = before.length + insert.length
      el?.focus()
      el?.setSelectionRange(caret, caret)
    })
  }

  async function handleInsertImage(file: File) {
    if (!sessionToken || articleRequestRef.current) return
    if (!file.type.startsWith('image/')) {
      setSaveError('Please choose an image file.')
      return
    }
    if (!beginArticleRequest('upload')) return
    try {
      const resized = await resizeImage(file, MAX_ARTICLE_IMAGE_DIMENSION, MAX_ARTICLE_IMAGE_BYTES)
      const { storageId, url } = await uploadImage({ sessionToken, bytes: await resized.arrayBuffer(), contentType: resized.type })
      const alt = file.name.replace(/\.[^.]+$/, '').replace(/[\\[\]]/g, '\\$&')
      insertIntoContent(`![${alt}](${url})`, storageId)
    } catch (err) {
      setSaveError(articleError(err, 'Failed to upload image'))
    } finally {
      finishArticleRequest()
      if (imageInputRef.current) imageInputRef.current.value = ''
    }
  }

  function resetForm(nextTab: AdminTab = 'list') {
    savedForm.current = emptyForm()
    setForm(savedForm.current)
    setEditing(null)
    setTab(nextTab)
    setDeleteConfirm(null)
    setSaveError(null)
  }

  function switchTab(nextTab: AdminTab) {
    if (articleRequestRef.current || (isDirty && !window.confirm('Discard unsaved changes to this report?'))) return
    resetForm(nextTab)
  }

  async function handleSubmit() {
    const title = form.title.trim()
    if (!title || !form.date || !form.content.trim() || !sessionToken || !beginArticleRequest('save')) return
    const slug = editing && form.slug === savedForm.current.slug ? form.slug : form.slug.trim() || slugify(title)
    const category = form.category.trim()
    const description = form.description.trim()
    const payload = {
      sessionToken,
      title,
      date: form.date,
      slug,
      content: form.content,
      images: form.images,
    }
    try {
      if (editing) {
        await updateArticle({ id: editing.id, expectedRevision: editing.revision, ...payload, category: category || null, description: description || null })
      } else {
        await createArticle({ ...payload, category: category || undefined, description: description || undefined })
      }
      resetForm()
    } catch (err) {
      setSaveError(articleError(err, 'Failed to save article'))
    } finally {
      finishArticleRequest()
    }
  }

  async function handleDelete(id: Id<'articles'>) {
    if (!sessionToken || !beginArticleRequest('delete')) return
    try {
      await removeArticle({ id, sessionToken })
      setDeleteConfirm(null)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to delete article')
    } finally {
      finishArticleRequest()
    }
  }

  if (sessionToken && expiresAt === undefined) {
    return <p role="status" style={{ padding: 40 }}>Checking your session…</p>
  }

  // ── Login screen ──────────────────────────────────────────────────────────
  if (!authed) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F8F9FA' }}>
        <div style={{ width: 360, padding: '48px 40px', backgroundColor: '#fff', border: '1px solid rgba(0,0,0,0.08)' }}>
          <p style={{ fontFamily: SERIF, fontSize: 24, color: TEXT, margin: '0 0 8px 0' }}>Admin</p>
          <p style={{ fontSize: 13, color: '#9CA3AF', margin: '0 0 28px 0' }}>Apex Fund — Content Management</p>
          <input
            type="password"
            placeholder="Password"
            value={pw}
            onChange={e => { setPw(e.target.value); setPwError(false) }}
            onKeyDown={e => { if (e.key === 'Enter') handleLogin() }}
            style={{ width: '100%', padding: '10px 12px', border: `1px solid ${pwError ? '#EF4444' : 'rgba(0,0,0,0.12)'}`, fontSize: 14, outline: 'none', boxSizing: 'border-box', marginBottom: 8 }}
          />
          {pwError && <p role="alert" style={{ fontSize: 12, color: '#EF4444', margin: '0 0 12px 0' }}>Sign-in failed. Check the password or try again in a minute.</p>}
          <button
            onClick={handleLogin}
            disabled={loginLoading}
            style={{ width: '100%', padding: '11px', backgroundColor: TEXT, color: '#fff', fontSize: 14, fontWeight: 600, border: 'none', cursor: loginLoading ? 'not-allowed' : 'pointer', opacity: loginLoading ? 0.7 : 1 }}
          >
            {loginLoading ? 'Signing in…' : 'Sign In'}
          </button>
          <Link
            to="/"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 20, color: '#6B7280', fontSize: 13, textDecoration: 'none' }}
            onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.color = TEXT }}
            onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.color = '#6B7280' }}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M10 3L5 8L10 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Back to Home
          </Link>
        </div>
      </div>
    )
  }

  // ── Admin UI ──────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#F8F9FA' }}>
      {/* Top bar */}
      <div style={{ backgroundColor: TEXT, padding: '0 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 56 }}>
        <span style={{ fontFamily: SERIF, color: '#DCF0F8', fontSize: 18 }}>Apex Admin</span>
        <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
          <button disabled={!!articleRequest} onClick={() => switchTab('list')} style={{ background: 'none', border: 'none', color: tab === 'list' ? '#fff' : 'rgba(220,240,250,0.5)', fontSize: 13, cursor: 'pointer', fontWeight: tab === 'list' ? 600 : 400 }}>Articles</button>
          <button disabled={!!articleRequest} onClick={() => switchTab('placements')} style={{ background: 'none', border: 'none', color: tab === 'placements' ? '#fff' : 'rgba(220,240,250,0.5)', fontSize: 13, cursor: 'pointer', fontWeight: tab === 'placements' ? 600 : 400 }}>Placements</button>
          <button disabled={!!articleRequest} onClick={() => switchTab('sponsors')} style={{ background: 'none', border: 'none', color: tab === 'sponsors' ? '#fff' : 'rgba(220,240,250,0.5)', fontSize: 13, cursor: 'pointer', fontWeight: tab === 'sponsors' ? 600 : 400 }}>Sponsors</button>
          <button disabled={!!articleRequest} onClick={() => switchTab('team')} style={{ background: 'none', border: 'none', color: tab === 'team' ? '#fff' : 'rgba(220,240,250,0.5)', fontSize: 13, cursor: 'pointer', fontWeight: tab === 'team' ? 600 : 400 }}>Team</button>
          <button
            onClick={handleLogout}
            disabled={!!articleRequest}
            style={{ background: 'none', border: '1px solid rgba(255,255,255,0.2)', color: 'rgba(220,240,250,0.6)', fontSize: 12, cursor: 'pointer', padding: '4px 12px', borderRadius: 2 }}
          >
            Log out
          </button>
        </div>
      </div>

      <div style={{ maxWidth: 860, margin: '0 auto', padding: '48px 24px' }}>
        {saveError && <p role="alert" style={{ fontSize: 13, color: '#B91C1C', margin: '0 0 16px' }}>{saveError}</p>}

        {/* Article list */}
        {tab === 'list' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, margin: '0 0 32px 0' }}>
              <p style={{ fontFamily: SERIF, fontSize: 28, color: TEXT, margin: 0 }}>Articles {articles && <span style={{ fontSize: 16, color: '#9CA3AF', fontFamily: 'sans-serif' }}>({articles.length})</span>}</p>
              <button
                disabled={!!articleRequest}
                onClick={() => switchTab('write')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 18px', backgroundColor: TEXT, color: '#fff', border: 'none', fontSize: 13, fontWeight: 600, cursor: 'pointer', flexShrink: 0 }}
              >
                + New Article
              </button>
            </div>
            {articles === undefined && <p role="status">Loading articles…</p>}
            {articleRequest === 'open' && <p role="status">Opening article…</p>}
            {articles?.length === 0 && (
              <div style={{ padding: '48px 0', textAlign: 'center', color: '#9CA3AF', fontSize: 15 }}>No articles yet. Click "+ New Article" to add one.</div>
            )}
            {articles?.map(a => (
              <div key={a._id} style={{ backgroundColor: '#fff', border: '1px solid rgba(0,0,0,0.08)', padding: '20px 24px', marginBottom: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontFamily: SERIF, fontSize: 17, color: TEXT, margin: '0 0 4px 0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.title}</p>
                  <p style={{ fontSize: 12, color: '#9CA3AF', margin: 0 }}>{a.date}{a.category ? ` · ${a.category}` : ''}</p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                  <button disabled={!!articleRequest} onClick={() => void startEdit(a._id)} style={{ padding: '6px 16px', border: `1px solid ${ACCENT}`, backgroundColor: 'transparent', color: TEXT, fontSize: 13, cursor: 'pointer' }}>Edit</button>
                  {deleteConfirm === a._id ? (
                    <>
                      <button disabled={!!articleRequest} onClick={() => void handleDelete(a._id)} style={{ padding: '6px 16px', backgroundColor: '#EF4444', border: 'none', color: '#fff', fontSize: 13, cursor: 'pointer' }}>Confirm</button>
                      <button disabled={!!articleRequest} onClick={() => setDeleteConfirm(null)} style={{ padding: '6px 12px', border: '1px solid rgba(0,0,0,0.12)', backgroundColor: 'transparent', fontSize: 13, cursor: 'pointer' }}>Cancel</button>
                    </>
                  ) : (
                    <button disabled={!!articleRequest} onClick={() => setDeleteConfirm(a._id)} style={{ padding: '6px 16px', border: '1px solid rgba(0,0,0,0.12)', backgroundColor: 'transparent', color: '#9CA3AF', fontSize: 13, cursor: 'pointer' }}>Delete</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Write / Edit form */}
        {tab === 'write' && (
          <div>
            <p style={{ fontFamily: SERIF, fontSize: 28, color: TEXT, margin: '0 0 32px 0' }}>{editing ? 'Edit Article' : 'New Article'}</p>
            <fieldset disabled={!!articleRequest} style={{ display: 'flex', flexDirection: 'column', gap: 16, border: 0, padding: 0, margin: 0, minWidth: 0 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div>
                  <label style={labelStyle}>Title *</label>
                  <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} style={inputStyle} placeholder="Article title" />
                </div>
                <div>
                  <label style={labelStyle}>Date *</label>
                  <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} style={inputStyle} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div>
                  <label style={labelStyle}>Category</label>
                  <input value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} style={inputStyle} placeholder="e.g. Quantitative, Fundamental" />
                </div>
                <div>
                  <label style={labelStyle}>Slug</label>
                  <input value={form.slug} onChange={e => setForm(f => ({ ...f, slug: e.target.value }))} style={inputStyle} placeholder={slugify(form.title) || 'Generated from the title'} />
                </div>
              </div>
              <div>
                <label style={labelStyle}>Description</label>
                <input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} style={inputStyle} placeholder="Short summary shown on the article list" />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 6 }}>
                  <label style={{ ...labelStyle, marginBottom: 0 }}>Content (Markdown) *</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {articleRequest === 'upload' && <span role="status" style={{ fontSize: 12, color: '#6B7280' }}>Uploading…</span>}
                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={e => { const f = e.target.files?.[0]; if (f) void handleInsertImage(f) }}
                    />
                    <button
                      type="button"
                      onClick={() => imageInputRef.current?.click()}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', border: `1px solid ${ACCENT}`, backgroundColor: 'transparent', color: TEXT, fontSize: 12, fontWeight: 600, cursor: articleRequest ? 'not-allowed' : 'pointer', borderRadius: 3 }}
                    >
                      + Insert image
                    </button>
                  </div>
                </div>
                <textarea
                  ref={contentRef}
                  value={form.content}
                  onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
                  style={{ ...inputStyle, height: 380, resize: 'vertical', fontFamily: 'monospace', fontSize: 13, lineHeight: 1.6 }}
                  placeholder="Write your article in Markdown..."
                />
                <p style={{ fontSize: 12, color: '#9CA3AF', margin: '6px 0 0 0' }}>
                  Click “Insert image” to upload a photo — it’s added as markdown (<code>![alt](url)</code>) at your cursor. You can also resize it with HTML, e.g. <code>&lt;img src="url" width="400" /&gt;</code>.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 12, paddingTop: 8 }}>
                <button onClick={handleSubmit} style={{ padding: '11px 32px', backgroundColor: TEXT, color: '#fff', border: 'none', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
                  {articleRequest === 'save' ? 'Saving…' : editing ? 'Save Changes' : 'Publish Article'}
                </button>
                <button onClick={() => switchTab('list')} style={{ padding: '11px 24px', border: '1px solid rgba(0,0,0,0.12)', backgroundColor: 'transparent', fontSize: 14, cursor: 'pointer', color: '#6B7280' }}>
                  Cancel
                </button>
              </div>
            </fieldset>
          </div>
        )}

        {/* Placements — company logos */}
        {tab === 'placements' && (
          <LogoManager
            sessionToken={sessionToken!}
            apiModule={api.placements}
            heading="Placements"
            blurb="Upload transparent PNG company logos for a white background. Placements appear on the home page and Join Us."
          />
        )}

        {/* Sponsors — partner logos */}
        {tab === 'sponsors' && (
          <LogoManager
            sessionToken={sessionToken!}
            apiModule={api.sponsors as unknown as typeof api.placements}
            heading="Sponsors"
            blurb="Upload transparent PNG sponsor logos. They appear in the Sponsorships section on the home page."
          />
        )}

        {/* Team — member roster */}
        {tab === 'team' && (
          <TeamManager sessionToken={sessionToken!} />
        )}
      </div>
    </div>
  )
}

export default function AdminPage() {
  return (
    <ConvexErrorBoundary fallback={<div style={{ padding: 40, fontFamily: 'sans-serif' }}>Convex connection error — check the Convex dashboard at dashboard.convex.dev</div>}>
      <Admin />
    </ConvexErrorBoundary>
  )
}

const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: 11, fontWeight: 600, color: '#9CA3AF',
  letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 6,
}

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '10px 12px', border: '1px solid rgba(0,0,0,0.12)',
  fontSize: 14, outline: 'none', boxSizing: 'border-box', backgroundColor: '#fff',
}
