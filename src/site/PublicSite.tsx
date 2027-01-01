import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useQueries, useQuery } from 'convex/react'
import { useLocation } from 'react-router-dom'
import { api } from '../../convex/_generated/api'
import { ArrowRight, ArrowUpRight, Mail, Menu, X } from 'lucide-react'
import logo from '../assets/logo.png'
import RandomWalks from '../components/RandomWalks'
import { GroupedPlacementGrid } from '../components/PlacementGrid'
import { defaultPlacements, resolvePublicPlacements, type Placement } from '../utils/placements'
import ConvexErrorBoundary from '../components/ConvexErrorBoundary'
import { siteAssetUrl } from '../utils/siteAssetUrl'
import './site.css'
import { benefits, steps, tracks as recruitingTracks } from './recruiting'
import { AboutPage, ArticlePage, ResearchPage, TeamPage } from './PublicPages'
import { JoinGraphic, PageIntro } from './PageArtwork'

const home = '/'
const join = '/join-us'
const about = '/our-mission'
const team = '/meet-the-team'
const research = '/our-work'
const articlePrefix = '/markdown-viewer/'
const terplink = 'https://terplink.umd.edu/organization/apexfund'
const hasContentBackend = Boolean(import.meta.env.VITE_CONVEX_URL?.trim())

function readArticleSlug(path: string) {
  if (!path.startsWith(articlePrefix)) return null
  const encodedSlug = path.slice(articlePrefix.length)
  if (!encodedSlug || encodedSlug.includes('/')) return null
  try {
    const slug = decodeURIComponent(encodedSlug)
    return slug.includes('/') ? null : slug
  } catch {
    return null
  }
}

const pageTitles: Record<string, string> = {
  [home]: 'Apex Fund',
  [about]: 'Our Mission | Apex Fund',
  [team]: 'Meet the Team | Apex Fund',
  [research]: 'Research Reports | Apex Fund',
  [join]: 'Join Apex Fund',
}
const wings = [
  {
    name: 'Apex Quant',
    description: 'We use mathematical modeling and empirical market data to research and execute profitable systematic trading strategies.',
  },
  {
    name: 'Apex Fundamental',
    description: 'We invest in durable public businesses with strong free cash flow generation, seeking to deliver attractive risk-adjusted returns.',
  },
]

function Brand() {
  return (
    <a className="apex-brand" href={siteAssetUrl(home)} aria-label="Apex Fund home">
      <span className="apex-mark" aria-hidden="true"><img src={logo} alt="" /></span>
      <span>Apex Fund</span>
    </a>
  )
}

function Header({ route, articleSlug }: { route: string; articleSlug: string | null }) {
  const [open, setOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  return (
    <header
      className="apex-header"
      onBlur={event => {
        if (open && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
      onKeyDown={event => {
        if (event.key === 'Escape' && open) {
          setOpen(false)
          menuButton.current?.focus()
        }
      }}
    >
      <div className="rail header-inner">
        <Brand />
        <button ref={menuButton} type="button" className="menu-toggle" aria-controls="site-nav" aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
        <nav id="site-nav" className={'site-nav' + (open ? ' open' : '')} aria-label="Main navigation">
          <a href={siteAssetUrl(about)} aria-current={route === '/our-mission' ? 'page' : undefined}>About</a>
          <a href={siteAssetUrl(research)} aria-current={route === '/our-work' || articleSlug ? 'page' : undefined}>Research</a>
          <a href={siteAssetUrl(team)} aria-current={route === '/meet-the-team' ? 'page' : undefined}>Team</a>
          <a href={siteAssetUrl(join)} aria-current={route === join ? 'page' : undefined}>Join Us</a>
        </nav>
      </div>
    </header>
  )
}

const targetAssets = 10_000

function useAssetsUnderManagement(visible: boolean) {
  const [assets, setAssets] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? targetAssets : 0,
  )

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!visible || motion.matches) return

    const start = performance.now()
    let frame = requestAnimationFrame(animate)
    function animate(now: number) {
      const progress = Math.min((now - start) / 1500, 1)
      const eased = 1 - (1 - progress) ** 4
      setAssets(Math.round(targetAssets * eased))
      if (progress < 1) frame = requestAnimationFrame(animate)
    }

    const settle = () => {
      if (motion.matches) {
        cancelAnimationFrame(frame)
        setAssets(targetAssets)
      }
    }
    motion.addEventListener('change', settle)
    return () => {
      cancelAnimationFrame(frame)
      motion.removeEventListener('change', settle)
    }
  }, [visible])

  return assets
}

function AssetAmount({ amount }: { amount: number }) {
  return (
    <>
      <span className="sr-only">~$10,000</span>
      <span className="asset-amount" aria-hidden="true">
        <span className="asset-amount-width">~$10,000</span>
        <span>~${amount.toLocaleString('en-US')}</span>
      </span>
    </>
  )
}

function Stats({ assets }: { assets: number }) {
  return (
    <dl className="stats">
      <div className="hero-slide"><dt>Assets Under Management</dt><dd><AssetAmount amount={assets} /></dd></div>
      <div className="hero-slide"><dt>Investment team members</dt><dd>30+</dd></div>
      <div className="hero-slide"><dt>Year founded</dt><dd>2020</dd></div>
    </dl>
  )
}

function Simulation({ visible }: { visible: boolean }) {
  return <div className="simulation" aria-hidden="true">{visible && <RandomWalks />}</div>
}

function OutcomesGraphic({ placements = defaultPlacements }: { placements?: Placement[] }) {
  return (
    <div className="original-outcomes">
        <section id="placements" className="placements-section max-w-7xl mx-auto px-6 sm:px-8" aria-labelledby="placements-heading">
          <div className="section-inner">
            <h2 id="placements-heading">Member Outcomes</h2>
            <p className="placements-section__intro">
              Our members have received offers for roles at top firms across industries.
            </p>
            <GroupedPlacementGrid placements={placements} />
          </div>
        </section>
    </div>
  )
}

function LiveOutcomes() {
  const placements = useQuery(api.placements.list)
  const { removedKeys } = useQueries({
    removedKeys: { query: api.placements.listRemovedCatalogKeys, args: {} },
  })
  return <OutcomesGraphic placements={resolvePublicPlacements(placements, Array.isArray(removedKeys) ? removedKeys : undefined)} />
}

function Outcomes() {
  if (!hasContentBackend) return <OutcomesGraphic />
  return <ConvexErrorBoundary fallback={<OutcomesGraphic />}><LiveOutcomes /></ConvexErrorBoundary>
}

type SponsorRecord = { _id: string; name: string; url: string | null; storageId?: string }

const defaultSponsor = {
  _id: 'susquehanna',
  name: 'Susquehanna International Group',
  url: '/sponsors/susquehanna-white.svg',
} satisfies SponsorRecord
const defaultSponsors = [defaultSponsor]
const legacySponsorLogo = 'kg2axhmsaf1m7r4anfhg2ez3rh8afp63'

function SponsorMark({ sponsor, sole }: { sponsor: SponsorRecord; sole: boolean }) {
  const [failed, setFailed] = useState(false)
  const originalMark = sponsor._id === defaultSponsor._id || sponsor.storageId === legacySponsorLogo
  const artwork = originalMark ? defaultSponsor.url : sponsor.url

  if (!artwork || failed) return sole ? null : <li className="sponsor-name">{sponsor.name}</li>
  return (
    <li className={originalMark ? undefined : 'sponsor-mark'}>
      <img src={siteAssetUrl(artwork)} alt={sole ? '' : sponsor.name} width="228" height="35" loading="lazy" decoding="async" onError={() => setFailed(true)} />
    </li>
  )
}

function SponsorBand({ sponsors = defaultSponsors }: { sponsors?: SponsorRecord[] }) {
  if (!sponsors.length) return null
  const soleSponsor = sponsors.length === 1 ? sponsors[0] : null
  return (
    <section className="sponsor" aria-labelledby="sponsor-title">
      <div className="rail sponsor-inner">
        <div>
          <h2 id="sponsor-title">{soleSponsor ? 'Our Sponsor' : 'Our Sponsors'}</h2>
          <p>We’re grateful to {soleSponsor?.name ?? 'our sponsors'} for supporting Apex and our members.</p>
        </div>
        <ul className="sponsor-logos">
          {sponsors.map(sponsor => <SponsorMark key={sponsor._id + (sponsor.url ?? '')} sponsor={sponsor} sole={Boolean(soleSponsor)} />)}
        </ul>
      </div>
    </section>
  )
}

function LiveSponsors() {
  return <SponsorBand sponsors={useQuery(api.sponsors.list)} />
}

function Sponsors() {
  if (!hasContentBackend) return <SponsorBand />
  return <ConvexErrorBoundary fallback={<SponsorBand />}><LiveSponsors /></ConvexErrorBoundary>
}

function Footer() {
  return (
    <footer className="apex-footer">
      <div className="rail">
        <div className="footer-grid">
          <div className="footer-identity">
            <a className="footer-brand" href={siteAssetUrl(home)} aria-label="Apex Fund home"><img src={logo} alt="" /></a>
            <p>University of Maryland, College Park</p>
          </div>
          <div><p className="footer-heading">Explore</p><a href={siteAssetUrl(about)}>About Apex</a><a href={siteAssetUrl(research)}>Research</a><a href={siteAssetUrl(home) + '#placements'}>Member Outcomes</a></div>
          <div><p className="footer-heading">Get involved</p><a href={siteAssetUrl(join)}>Join Us</a><a href={siteAssetUrl(team)}>Meet the Team</a></div>
          <div>
            <p className="footer-heading">Contact</p>
            <a href="mailto:apexfundquant@gmail.com">Email</a>
            <a href={terplink} target="_blank" rel="noreferrer">TerpLink <ArrowUpRight size={13} aria-hidden="true" /></a>
          </div>
        </div>
        <div className="footer-bottom">© {new Date().getFullYear()} Apex Fund</div>
      </div>
    </footer>
  )
}

function Home() {
  const hero = useRef<HTMLElement>(null)
  const [hasEntered, setHasEntered] = useState(false)
  const assets = useAssetsUnderManagement(hasEntered)

  useEffect(() => {
    const section = hero.current
    if (!section) return

    const visibleThreshold = 0.2
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < visibleThreshold) return
      setHasEntered(true)
      observer.disconnect()
    }, { rootMargin: '-72px 0px 0px 0px', threshold: visibleThreshold })

    observer.observe(section)
    return () => observer.disconnect()
  }, [])

  return (
    <>
      <section className="hero" aria-labelledby="hero-title" ref={hero} data-entered={hasEntered || undefined}>
        <div className="rail">
          <div className="hero-grid">
            <div className="hero-copy">
              <h1 id="hero-title" className="hero-slide">
                <span>Where Future</span>{' '}
                <span>Financial Leaders</span>{' '}
                <span>Are Made.</span>
              </h1>
              <p className="hero-slide">
                Apex Fund is a student-managed investment fund at UMD. We provide real-world financial
                experience by managing <strong>~$10,000</strong> in assets through{' '}
                <span>quantitative trading</span> and <span className="hero-phrase">fundamental analysis.</span>
              </p>
            </div>
            <Simulation visible={hasEntered} />
          </div>
          <Stats assets={assets} />
        </div>
      </section>
      <section className="investing" id="investing" aria-labelledby="investing-title">
        <div className="rail investing-inner">
          <h2 id="investing-title">How we invest</h2>
          <div className="wings">
            {wings.map(wing => (
              <article key={wing.name}>
                <h3>{wing.name}</h3>
                <p>{wing.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <div className="outcomes-band">
        <Outcomes />
        <Sponsors />
      </div>
      <section className="apex-cta" aria-labelledby="cta-title">
        <div className="rail cta-inner">
          <div>
            <h2 id="cta-title">Ready to Join?</h2>
            <p>Understand our analyst roles and recruiting process.</p>
          </div>
          <a className="apex-button" href={siteAssetUrl(join)}>View Opportunities <ArrowRight size={16} aria-hidden="true" /></a>
        </div>
      </section>
    </>
  )
}

function Join() {
  const applicationsOpen = recruitingTracks.some(track => track.status === 'open')

  return (
    <>
      <PageIntro
        title={<>Join <span className="brand-name">Apex Fund</span></>}
        description="Work on projects with other driven UMD students on your wavelength. Learn skills and receive mentorship here that has jumpstarted many careers across quant, software, and banking."
        artwork={<JoinGraphic />}
      />
      <section className="recruiting-band" aria-label="Application status">
        <div className="rail recruiting-status">
          <div>
            <strong>{applicationsOpen ? 'Applications are open.' : 'Applications are currently closed.'}</strong>
            <p className="application-window">Applications open at the beginning of every fall and spring semester. All submissions received by the deadline will be reviewed on a rolling basis and may receive next steps afterwards.</p>
            <p className="application-note">We respect your time and aim to review applications as efficiently as possible. Intermediate and final decisions will be communicated via email.</p>
          </div>
          <div className="recruiting-contact" role="group" aria-label="Recruiting contacts">
            <a className="apex-button contact-button" href={terplink + '/contact'} target="_blank" rel="noreferrer">
              TerpLink Contact <ArrowUpRight size={16} aria-hidden="true" />
            </a>
            <a className="apex-button contact-button" href="mailto:apexfundquant@gmail.com">
              Email Us <Mail size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
      <section id="tracks" className="join-tracks" aria-labelledby="tracks-title">
        <div className="rail">
          <h2 id="tracks-title">Investment Tracks</h2>
          <p className="track-eligibility">Applicants must be current University of Maryland students.</p>
          <div className="role-list">
            {recruitingTracks.map(track => (
              <article id={track.id} className="role" key={track.id}>
                <div className="role-overview">
                  <h3>{track.title}</h3>
                  <p>{track.description}</p>
                  {track.status === 'open' && (
                    <a className="apex-button" href={track.formLink} target="_blank" rel="noreferrer" aria-label={'Apply for ' + track.title}>Apply Now <ArrowUpRight size={16} aria-hidden="true" /></a>
                  )}
                  {applicationsOpen && track.status === 'closed' && <p>Applications for this track are closed.</p>}
                </div>
                <dl className="role-facts">
                  <div>
                    <dt>Ideal background</dt>
                    <dd>{track.ideal}</dd>
                  </div>
                  <div>
                    <dt>What we look for</dt>
                    <dd><ul>{track.skills.map(skill => <li key={skill}>{skill}</li>)}</ul></dd>
                  </div>
                  <div>
                    <dt>Helpful experience</dt>
                    <dd>{track.helpful}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="apply-steps">
        <div className="rail">
          <h2>How to Apply</h2>
          <ol>
            {steps.map(step => <li key={step.title}><h3>{step.title}</h3><p>{step.desc}</p></li>)}
          </ol>
        </div>
      </section>
      <section className="recruiting-benefits" aria-labelledby="why-apex">
        <div className="rail">
          <h2 id="why-apex">When You Join</h2>
          <ul>
            {benefits.map(benefit => (
              <li key={benefit.title}>
                <h3>{benefit.title}</h3>
                <p>{benefit.desc}</p>
                {benefit.showOutcomes && <a className="line-link" href={siteAssetUrl(home) + '#placements'}>View Member Outcomes <ArrowRight size={16} aria-hidden="true" /></a>}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  )
}

function Content({ route, articleSlug }: { route: string; articleSlug: string | null }) {
  if (route === join) return <Join />
  if (route === '/our-mission') return <AboutPage />
  if (route === '/meet-the-team') return <TeamPage />
  if (route === '/our-work') return <ResearchPage articleUrl={slug => siteAssetUrl(articlePrefix + encodeURIComponent(slug))} />
  if (articleSlug) return <ArticlePage slug={articleSlug} research={siteAssetUrl(research)} />
  if (route === home) return <Home />
  return (
    <section className="rail missing-page">
      <h1>Page not found</h1>
      <p>This link may have moved or expired.</p>
      <a className="apex-button" href={siteAssetUrl(home)}>Back to the homepage <ArrowRight size={16} aria-hidden="true" /></a>
    </section>
  )
}

export default function PublicSite() {
  const { pathname, hash } = useLocation()
  const path = pathname.replace(/\/+$/, '') || home
  const route = path === '/join' || path === '/application' ? join : path
  const articleSlug = readArticleSlug(route)

  useLayoutEffect(() => {
    document.title = pageTitles[route] ?? (articleSlug ? 'Research Report | Apex Fund' : 'Page Not Found | Apex Fund')
  }, [route, articleSlug])

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [hash])
  return (
    <div className="apex-site">
      <a className="skip-link" href="#content">Skip to content</a>
      <Header route={route} articleSlug={articleSlug} />
      <main id="content" tabIndex={-1}><Content route={route} articleSlug={articleSlug} /></main>
      <Footer />
    </div>
  )
}
