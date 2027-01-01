import { lazy, Suspense, useEffect, useState } from 'react'
import { useQuery } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { api } from '../../convex/_generated/api'
import { teamNames } from '../../convex/teamNames'
import ConvexErrorBoundary from '../components/ConvexErrorBoundary'
import { values } from './mission'
import { MissionGraphic, PageIntro, TeamGraphic, WorkGraphic } from './PageArtwork'
import '../styles/markdown.css'

const hasContentBackend = Boolean(import.meta.env.VITE_CONVEX_URL?.trim())
const ArticleContent = lazy(() => import('../components/ArticleContent'))

function DataStatus({ message }: { message: string }) {
  return <p role="status" className="data-status">{message}</p>
}

export function AboutPage() {
  return (
    <>
      <PageIntro
        title="Our Mission"
        description="Apex was started to allow UMD students to make investment decisions together, with real capital at stake. Our people form a community that unlocks their future careers and professional network."
        artwork={<MissionGraphic />}
      />
      <section className="rail mission-overview" aria-labelledby="mission-title">
        <h2 id="mission-title">Building Future Leaders.</h2>
        <div>
          <p>
            Apex Fundamental starts with the business and its cash flows. Broader themes and data science
            help inform the thesis, and market timing helps guide when to act. Apex Quant tests trading
            hypotheses against market data and continually assesses if our signals will continue to yield positive results.
          </p>
          <p>
            Managing a portfolio means following up after an investor pitch or a strong backtest. Members learn to say what
            would invalidate a thesis and to revisit it when the evidence changes.
          </p>
        </div>
      </section>
      <section className="mission-values" aria-labelledby="values-title">
        <div className="rail">
          <h2 id="values-title">What Drives Us</h2>
          <dl>
            {values.map(value => <div key={value.title}><dt>{value.title}</dt><dd>{value.body}</dd></div>)}
          </dl>
        </div>
      </section>
    </>
  )
}

type Member = FunctionReturnType<typeof api.teamMembers.list>[number]

const groupDefinitions = [
  { id: 'executive-board', heading: 'Executive Board', matches: (member: Member) => member.execBoard },
  { id: 'quantitative-team', heading: teamNames[0], matches: (member: Member) => !member.execBoard && member.team === teamNames[0] },
  { id: 'fundamental-team', heading: teamNames[1], matches: (member: Member) => !member.execBoard && member.team === teamNames[1] },
]

function Portrait({ member }: { member: Member }) {
  const [photo, setPhoto] = useState<'loading' | 'ready' | 'failed'>('loading')
  const initials = member.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase()).join('')
  const linkedIn = member.linkedIn?.trim()
  const url = linkedIn && (/^https?:\/\//i.test(linkedIn) ? linkedIn : 'https://' + linkedIn.replace(/^\/+/, ''))

  const profile = (
    <>
      <div className="roster-photo">
        {photo !== 'ready' && <span aria-hidden="true">{initials}</span>}
        {member.url && photo !== 'failed' && (
          <img src={member.url} loading="lazy" decoding="async" alt="" data-ready={photo === 'ready'}
            onLoad={() => setPhoto('ready')} onError={() => setPhoto('failed')} />
        )}
      </div>
      <div className="roster-caption">
        <h3>
          <span>{member.name}</span>
          {url && <ArrowUpRight size={15} aria-hidden="true" />}
        </h3>
        <p>{member.role}</p>
      </div>
    </>
  )

  return (
    <article className="roster-card">
      {url
        ? <a className="roster-profile" href={url} target="_blank" rel="noreferrer" aria-label={member.name + ' on LinkedIn'}>{profile}</a>
        : profile}
    </article>
  )
}

function TeamRoster() {
  const members = useQuery(api.teamMembers.list)
  const loaded = members !== undefined
  useEffect(() => {
    if (loaded && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }, [loaded])

  if (!members) return <DataStatus message="Loading the team…" />
  const groups = groupDefinitions.map(group => ({ ...group, members: members.filter(group.matches) })).filter(group => group.members.length)
  if (!groups.length) return <DataStatus message="Team profiles are coming soon." />

  return (
    <div className="rail roster">
      {groups.map(group => (
        <section className="roster-section" id={group.id} aria-labelledby={group.id + '-title'} key={group.id}>
          <h2 id={group.id + '-title'}>{group.heading}</h2>
          <div className="roster-grid">
            {group.members.map(member => <Portrait key={member._id + (member.url ?? '')} member={member} />)}
          </div>
        </section>
      ))}
    </div>
  )
}

export function TeamPage() {
  return (
    <>
      <PageIntro
        title="Meet the Team"
        description="Get to know the students driving Apex Fund's research and investment strategies."
        artwork={<TeamGraphic />}
      />
      <ConvexErrorBoundary fallback={<DataStatus message="Team profiles couldn’t load. Please try again later." />}>
        {hasContentBackend ? <TeamRoster /> : <DataStatus message="Team profiles aren’t available right now." />}
      </ConvexErrorBoundary>
    </>
  )
}

const postDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })

function ReportDate({ date }: { date: string }) {
  const parsed = new Date(date)
  if (!Number.isFinite(parsed.getTime())) return null
  return <time dateTime={date}>{postDate.format(parsed)}</time>
}

function ResearchIndex({ articleUrl }: { articleUrl: (slug: string) => string }) {
  const articles = useQuery(api.articles.list)
  if (!articles) return <DataStatus message="Loading research…" />
  if (!articles.length) return <DataStatus message="No research has been published yet." />

  return (
    <section className="rail research-index" aria-label="Research articles">
      <div className="research-list">
        {articles.map(article => (
          <article className="research-item" key={article._id}>
            <div className="research-meta">
              {article.category?.trim() && <span>{article.category.trim()}</span>}
              <ReportDate date={article.date} />
            </div>
            <div>
              <h2><a href={articleUrl(article.slug)}><span>{article.title}</span><ArrowRight size={22} aria-hidden="true" /></a></h2>
              {article.description && <p>{article.description}</p>}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

export function ResearchPage({ articleUrl }: { articleUrl: (slug: string) => string }) {
  return (
    <>
      <PageIntro
        title="Research Reports"
        description="A selection of Apex research articles from some of our pods."
        artwork={<WorkGraphic />}
      />
      <ConvexErrorBoundary fallback={<DataStatus message="Research couldn’t load. Please try again later." />}>
        {hasContentBackend ? <ResearchIndex articleUrl={articleUrl} /> : <DataStatus message="Research isn’t available right now." />}
      </ConvexErrorBoundary>
    </>
  )
}

function ResearchArticle({ slug }: { slug: string }) {
  const article = useQuery(api.articles.getBySlug, { slug })
  useEffect(() => {
    if (article) document.title = article.title + ' | Apex Fund'
    if (article === null) document.title = 'Report Not Found | Apex Fund'
  }, [article])

  if (article === undefined) return <DataStatus message="Loading article…" />
  if (!article) return <h1>Report not found</h1>
  const hasTitle = /^\s*#\s+\S/m.test(article.content)
  return (
    <>
      <p className="article-byline">
        {article.category?.trim() && <span>{article.category.trim()}</span>}
        <ReportDate date={article.date} />
      </p>
      {!hasTitle && <h1>{article.title}</h1>}
      <Suspense fallback={<DataStatus message="Loading article…" />}><ArticleContent content={article.content} /></Suspense>
    </>
  )
}

export function ArticlePage({ slug, research }: { slug: string; research: string }) {
  return (
    <div className="rail research-article">
      <a href={research} className="line-link"><ArrowLeft size={16} aria-hidden="true" /> Back to research</a>
      <ConvexErrorBoundary fallback={<DataStatus message="This article couldn’t load. Please try again later." />}>
        {hasContentBackend ? <ResearchArticle slug={slug} /> : <DataStatus message="This article isn’t available right now." />}
      </ConvexErrorBoundary>
    </div>
  )
}
