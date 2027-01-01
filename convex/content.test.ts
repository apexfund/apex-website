/// <reference types="vite/client" />
import { convexTest, type TestConvex } from 'convex-test'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { api, internal } from './_generated/api'
import { placementCatalog } from './placementCatalog'
import { resolvePublicPlacements } from '../src/utils/placements'
import schema from './schema'

const modules = import.meta.glob(['./**/*.ts', '!./**/*.test.ts'])
const password = 'test-admin-password'
const article = { title: 'Risk Update', date: '2026-12-30', slug: 'risk-update', content: 'Report body' }

beforeEach(() => {
  vi.stubEnv('ADMIN_PASSWORD', password)
  vi.stubEnv('ADMIN_SESSION_VERSION', 'test-version')
  vi.stubEnv('CONVEX_SITE_URL', 'https://apex.example')
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

async function signIn(t: TestConvex<typeof schema>) {
  const token = await t.mutation(api.adminAuth.adminLogin, { password })
  if (!token) throw new Error('Expected an admin session')
  return token
}

test('old, revoked, and expired sessions cannot write content', async () => {
  const t = convexTest(schema, modules)
  await t.run(ctx => ctx.db.insert('adminSessions', { token: 'old-token', createdAt: Date.now() }))
  await expect(t.mutation(api.articles.create, { ...article, sessionToken: 'old-token' })).rejects.toThrow('Unauthorized')

  const revokedToken = await signIn(t)
  vi.stubEnv('ADMIN_SESSION_VERSION', 'next-version')
  await expect(t.mutation(api.articles.create, { ...article, sessionToken: revokedToken })).rejects.toThrow('Unauthorized')

  const sessionToken = await signIn(t)
  const lifetime = 8 * 60 * 60 * 1000
  const session = await t.run(ctx => ctx.db.query('adminSessions').withIndex('by_token', q => q.eq('token', sessionToken)).unique())
  if (!session) throw new Error('Expected a session record')
  await expect(t.query(api.adminAuth.validateSession, { token: sessionToken })).resolves.toBe(session.createdAt + lifetime)
  await t.run(ctx => ctx.db.patch('adminSessions', session._id, { createdAt: Date.now() - lifetime - 1000 }))
  await expect(t.mutation(api.articles.create, { ...article, sessionToken })).rejects.toThrow('Unauthorized')
})

test('failed logins trigger a rate limit that clears after a minute', async () => {
  const t = convexTest(schema, modules)
  for (let i = 0; i < 10; i++) {
    await expect(t.mutation(api.adminAuth.adminLogin, { password: 'incorrect-test-password' })).resolves.toBeNull()
  }
  await expect(t.mutation(api.adminAuth.adminLogin, { password })).resolves.toBeNull()
  await t.run(async ctx => {
    const limit = await ctx.db.query('adminLoginLimits').first()
    if (!limit) throw new Error('Expected a rate limit record')
    await ctx.db.patch('adminLoginLimits', limit._id, { windowStartedAt: Date.now() - 60_000 })
  })
  await expect(t.mutation(api.adminAuth.adminLogin, { password })).resolves.toEqual(expect.any(String))
})

test('articles have unique URLs, clear optional fields, and list metadata only', async () => {
  const t = convexTest(schema, modules)
  const sessionToken = await signIn(t)
  const id = await t.mutation(api.articles.create, { ...article, sessionToken, category: 'Research', description: 'Short description' })

  await expect(t.mutation(api.articles.create, { ...article, sessionToken })).rejects.toThrow('already in use')
  await expect(t.mutation(api.articles.create, { ...article, sessionToken, slug: 'a/b' })).rejects.toThrow('URL slug')
  const secondId = await t.mutation(api.articles.create, { ...article, sessionToken, slug: 'second-article' })
  await expect(t.mutation(api.articles.update, { ...article, sessionToken, id: secondId, expectedRevision: 0 })).rejects.toThrow('already in use')

  await t.mutation(api.articles.update, { ...article, id, sessionToken, expectedRevision: 0, category: null, description: null })
  const cards = await t.query(api.articles.list)
  const card = cards.find(card => card._id === id)
  expect(card).toMatchObject({ title: article.title, slug: article.slug, date: article.date })
  expect(card).not.toHaveProperty('content')
  expect(card).not.toHaveProperty('category')
  expect(card).not.toHaveProperty('description')
  await expect(t.query(api.articles.getForEdit, { id, sessionToken })).resolves.toMatchObject({ content: article.content })
})

test('legacy URLs survive edits and renames, and stale edits leave the saved report intact', async () => {
  const t = convexTest(schema, modules)
  const sessionToken = await signIn(t)
  const legacyReport = { ...article, slug: 'risk_update' }
  const id = await t.run(ctx => ctx.db.insert('articles', legacyReport))
  await t.mutation(api.articles.update, { ...legacyReport, title: 'Corrected title', id, sessionToken, expectedRevision: 0 })
  await expect(t.mutation(api.articles.update, { ...legacyReport, id, sessionToken, expectedRevision: 0 }))
    .rejects.toThrow('changed while you were editing')
  await expect(t.query(api.articles.getBySlug, { slug: legacyReport.slug }))
    .resolves.toMatchObject({ _id: id, title: 'Corrected title', revision: 1 })

  await t.mutation(api.articles.update, { ...article, id, sessionToken, expectedRevision: 1 })
  await expect(t.query(api.articles.getBySlug, { slug: legacyReport.slug })).resolves.toMatchObject({ _id: id, slug: article.slug })
  await t.mutation(api.articles.update, { ...article, slug: 'renamed-report', id, sessionToken, expectedRevision: 2 })
  await expect(t.mutation(api.articles.create, { ...article, sessionToken })).rejects.toThrow('already in use')
  await t.mutation(api.articles.update, { ...article, id, sessionToken, expectedRevision: 3 })
  await expect(t.query(api.articles.getBySlug, { slug: 'renamed-report' })).resolves.toMatchObject({ _id: id, slug: article.slug })
  await t.mutation(api.articles.remove, { id, sessionToken })
  await expect(t.query(api.articles.getBySlug, { slug: legacyReport.slug })).resolves.toBeNull()
})

test('report image cleanup removes abandoned uploads and preserves copied images until the last report is removed', async () => {
  vi.useFakeTimers()
  const t = convexTest(schema, modules)
  const sessionToken = await signIn(t)
  const upload = { sessionToken, bytes: new Uint8Array([1, 2, 3]).buffer, contentType: 'image/png' }
  const { storageId: abandoned } = await t.mutation(api.articles.uploadImage, upload)
  const { storageId, url } = await t.mutation(api.articles.uploadImage, upload)
  const content = `![Shared figure](${url})`
  const first = await t.mutation(api.articles.create, { ...article, sessionToken, content, images: [storageId] })
  const second = await t.mutation(api.articles.create, { ...article, slug: 'follow-up', sessionToken, content })

  await t.mutation(api.articles.remove, { id: first, sessionToken })
  await t.finishAllScheduledFunctions(() => vi.runAllTimers())
  await expect(t.run(ctx => ctx.db.system.get('_storage', abandoned))).resolves.toBeNull()
  await expect(t.run(ctx => ctx.db.system.get('_storage', storageId))).resolves.not.toBeNull()

  await t.mutation(api.articles.remove, { id: second, sessionToken: await signIn(t) })
  await t.finishAllScheduledFunctions(() => vi.runAllTimers())
  await expect(t.run(ctx => ctx.db.system.get('_storage', storageId))).resolves.toBeNull()
})

test('the article audit reports existing duplicate and invalid URLs without changing them', async () => {
  const t = convexTest(schema, modules)
  const { firstId, secondId, invalidId } = await t.run(async ctx => ({
    firstId: await ctx.db.insert('articles', article),
    secondId: await ctx.db.insert('articles', article),
    invalidId: await ctx.db.insert('articles', { ...article, slug: '' }),
  }))

  await expect(t.query(internal.articles.auditSlugs, {})).resolves.toEqual([
    { slug: article.slug, ids: [firstId, secondId] },
    { slug: '', ids: [invalidId] },
  ])
  await expect(t.query(api.articles.getBySlug, { slug: article.slug })).resolves.toMatchObject({ _id: firstId })
})

test('analysts need a team when added or removed from the executive board', async () => {
  const t = convexTest(schema, modules)
  const sessionToken = await signIn(t)
  const member = { name: 'Test Analyst', role: 'Analyst', sessionToken }
  await expect(t.mutation(api.teamMembers.create, member)).rejects.toThrow('Choose an investment team')
  const id = await t.mutation(api.teamMembers.create, { ...member, execBoard: true })
  await expect(t.mutation(api.teamMembers.update, { ...member, id })).rejects.toThrow('Choose an investment team')
  await t.mutation(api.teamMembers.update, { ...member, id, team: 'Quantitative Team' })
  await expect(t.query(api.teamMembers.list)).resolves.toEqual([
    expect.objectContaining({ _id: id, team: 'Quantitative Team', execBoard: false }),
  ])
})

test('catalog additions follow an existing custom placement order', async () => {
  const t = convexTest(schema, modules)
  const existing = placementCatalog.filter(entry => entry.key !== 'susquehanna').reverse()
  await t.run(async ctx => {
    for (const [order, { key, name }] of existing.entries()) {
      await ctx.db.insert('placements', { name, catalogKey: key, order })
    }
  })

  await expect(t.mutation(internal.placements.refreshCatalog, { dryRun: true })).resolves.toMatchObject({ added: 1, updated: 0 })
  await t.mutation(internal.placements.refreshCatalog, {})
  const placements = await t.query(api.placements.list)
  expect(placements.map(placement => placement.catalogKey)).toEqual([...existing.map(entry => entry.key), 'susquehanna'])
})

test('the initial catalog import keeps legacy record IDs and curated positions', async () => {
  const t = convexTest(schema, modules)
  const id = await t.run(ctx => ctx.db.insert('placements', { name: 'Citadel', order: 20 }))
  await t.mutation(internal.placements.refreshCatalog, {})

  const placements = await t.query(api.placements.list)
  expect(placements[0]).toMatchObject({ _id: id, catalogKey: 'citadel', order: 0 })
  expect(placements.map(placement => placement.catalogKey)).toEqual(placementCatalog.map(entry => entry.key))
})

test('refreshing the catalog keeps an intentional removal off both placement grids', async () => {
  const t = convexTest(schema, modules)
  const sessionToken = await signIn(t)
  await t.mutation(internal.placements.refreshCatalog, {})
  const original = await t.query(api.placements.list)
  const removed = original.find(placement => placement.catalogKey === 'citadel')!
  await t.mutation(api.placements.remove, { id: removed._id, sessionToken })

  await expect(t.mutation(internal.placements.refreshCatalog, { dryRun: true })).resolves.toMatchObject({ added: 0 })
  await t.mutation(internal.placements.refreshCatalog, {})
  const removedKeys = await t.query(api.placements.listRemovedCatalogKeys)
  const remaining = await t.query(api.placements.list)
  expect(removedKeys).toEqual(['citadel'])
  expect(remaining.map(placement => placement._id)).toEqual(original.filter(row => row._id !== removed._id).map(row => row._id))
  expect(resolvePublicPlacements(remaining, removedKeys).some(row => row.catalogKey === 'citadel')).toBe(false)
  expect(resolvePublicPlacements(undefined, removedKeys).some(row => row.asset === 'citadel')).toBe(false)
})

test('a new sponsor follows existing sponsors even when earlier positions were deleted', async () => {
  const t = convexTest(schema, modules)
  const sessionToken = await signIn(t)
  const storageId = await t.run(ctx => ctx.storage.store(new Blob(['logo'], { type: 'image/png' })))
  await t.run(ctx => ctx.db.insert('sponsors', { name: 'Existing', storageId, order: 3 }))
  await t.mutation(api.sponsors.create, { sessionToken, name: 'New', storageId })
  const sponsors = await t.query(api.sponsors.list)
  expect(sponsors.map(({ name, order }) => [name, order])).toEqual([['Existing', 3], ['New', 4]])
})
