import { useState, useEffect, Component } from "react";
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import Header from "../components/header";
import Footer from "../components/footer";
import { GroupedPlacementGrid } from "../components/PlacementGrid";
import { defaultPlacements, resolvePublicPlacements, type Placement } from "../utils/placements";
import RandomWalks from "../components/RandomWalks";
import { siteAssetUrl } from "../utils/siteAssetUrl";

/* ─── tokens ─────────────────────────────────────────────── */
const STRIP      = '#96BFCF'
const ON_STRIP   = '#0C1929'
const ON_STRIP_M = 'rgba(12,25,41,0.58)'
const SERIF      = 'Georgia, serif'

/* Hero gradient — deeper blue so white text reads comfortably */
const HERO_GRADIENT = 'linear-gradient(145deg, #1B5470 0%, #2B7291 30%, #3E8DAA 65%, #6BAABF 100%)'

/* ─── Shared sub-components ─────────────────────────────── */

/* ─── Landing page ─────────────────────────────────────── */
type Sponsor = { _id: string; name: string; url: string | null; storageId?: string }

const susquehannaSponsor = {
  _id: 'susquehanna',
  name: 'Susquehanna International Group',
  url: '/sponsors/susquehanna-white.svg',
} satisfies Sponsor
const defaultSponsors = [susquehannaSponsor]
const legacySusquehannaLogo = 'kg2axhmsaf1m7r4anfhg2ez3rh8afp63'
const fundAssets = 10000
const reduceMotionQuery = '(prefers-reduced-motion: reduce)'

const Landing = ({ placements = defaultPlacements, sponsors = defaultSponsors }: { placements?: Placement[], sponsors?: Sponsor[] }) => {
  const soleSponsor = sponsors.length === 1 ? sponsors[0] : undefined
  const { hash, key } = useLocation()
  const [animatedNumber, setAnimatedNumber] = useState(() =>
    window.matchMedia(reduceMotionQuery).matches ? fundAssets : 0
  )

  useEffect(() => {
    if (hash === '#placements') document.getElementById('placements')?.scrollIntoView()
  }, [hash, key])

  useEffect(() => {
    const motion = window.matchMedia(reduceMotionQuery)
    if (motion.matches) return

    const duration = 5000, target = fundAssets, start = Date.now()
    let frame = 0
    const animate = () => {
      const p = Math.min((Date.now() - start) / duration, 1)
      const eased = 1 - Math.pow(1 - p, 6)
      const rand = p < 0.7 ? (Math.random() - 0.5) * 0.05 : 0
      setAnimatedNumber(Math.max(0, Math.min(Math.floor(target * eased + target * rand), target)))
      if (p < 1) frame = requestAnimationFrame(animate); else setAnimatedNumber(target)
    }
    const timer = window.setTimeout(() => { frame = requestAnimationFrame(animate) }, 600)
    const stop = () => {
      window.clearTimeout(timer)
      window.cancelAnimationFrame(frame)
    }
    const handleMotionChange = () => {
      if (motion.matches) {
        stop()
        setAnimatedNumber(target)
      }
    }
    motion.addEventListener('change', handleMotionChange)
    return () => {
      stop()
      motion.removeEventListener('change', handleMotionChange)
    }
  }, [])

  return (
    <div style={{ minHeight: '100vh', paddingTop: 72 }}>
      {/* ════ GRADIENT — hero + placements + sponsors ════ */}
      <div style={{ background: HERO_GRADIENT, overflowX: 'hidden' }}>
        <Header />

        <section
          className="max-w-7xl mx-auto px-6 sm:px-8"
          style={{ position: 'relative', paddingTop: 96, paddingBottom: 80 }}
        >
          {/* Random walks — background graphic, right side */}
          <div
            className="hidden lg:block"
            style={{
              position: 'absolute',
              right: -20,
              top: 80,
              width: '49%',
              pointerEvents: 'none',
            }}
          >
            <RandomWalks />
          </div>

          {/* Heading — left side */}
          <div className="section-inner" style={{ position: 'relative', zIndex: 1, maxWidth: 600 }}>
            {/* Label — white variant for hero */}
            <div className="hero-slide" style={{ marginBottom: 20, animationDelay: '0.05s' }}>
              <span style={{ color: 'rgba(220,236,244,0.85)', fontSize: 11, fontWeight: 600, letterSpacing: '0.14em', textTransform: 'uppercase' }}>
                Apex Fund · University of Maryland
              </span>
            </div>

            <h1 className="hero-slide" style={{
              fontFamily: SERIF,
              fontSize: 'clamp(38px, 4.8vw, 70px)',
              fontWeight: 400,
              lineHeight: 1.1,
              letterSpacing: '-0.02em',
              color: '#DCF0F8',
              margin: '0 0 24px 0',
              animationDelay: '0.18s',
            }}>
              Where Future<br />
              Financial Leaders<br />
              Are Made.
            </h1>

            <p className="hero-slide" style={{ color: 'rgba(220,240,250,0.75)', fontSize: 17, lineHeight: 1.8, maxWidth: 480, margin: 0, animationDelay: '0.32s' }}>
              Apex Fund is a student-managed investment fund at UMD. We provide
              real-world financial experience by managing{' '}
              <strong style={{ color: '#DCF0F8', fontWeight: 600 }}>
                ~${animatedNumber.toLocaleString()}
              </strong>{' '}
              in assets through{' '}
              <span style={{ color: '#DCF0F8' }}>quantitative trading</span>{' '}
              and <span style={{ color: '#DCF0F8' }}>fundamental analysis</span>.
            </p>
          </div>

          {/* Stats — full-width across the hero, BAM-style */}
          <div
            className="section-inner grid grid-cols-1 sm:grid-cols-3"
            style={{
              position: 'relative',
              zIndex: 1,
              marginTop: 56,
              gap: 32,
            }}
          >
            {[
              { value: `~$${animatedNumber.toLocaleString()}`, label: 'Assets Under Management' },
              { value: '30+',  label: 'Investment Team Members' },
              { value: '2020', label: 'Year Founded' },
            ].map((stat, i) => (
              <div
                key={stat.label}
                className={`hero-slide ${i === 1 ? 'sm:text-center' : i === 2 ? 'sm:text-right' : ''}`}
                style={{
                  animationDelay: `${0.46 + i * 0.13}s`,
                }}
              >
                <p style={{
                  fontFamily: SERIF,
                  fontSize: 'clamp(24px, 3.2vw, 44px)',
                  fontWeight: 400,
                  color: '#DCF0F8',
                  margin: '0 0 8px 0',
                  lineHeight: 1,
                }}>
                  {stat.value}
                </p>
                <p style={{ fontSize: 13, color: 'rgba(220,240,250,0.65)', margin: 0, letterSpacing: '0.02em' }}>
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section id="placements" className="placements-section max-w-7xl mx-auto px-6 sm:px-8" aria-labelledby="placements-heading">
          <div className="section-inner">
            <h2 id="placements-heading">Member Outcomes</h2>
            <p className="placements-section__intro">
              Our members have received offers for roles at top firms across industries, a testament to the skills gained through Apex.
            </p>
            <GroupedPlacementGrid placements={placements} />
          </div>
        </section>

        {sponsors.length > 0 && (
          <section id="sponsorships" className="max-w-7xl mx-auto px-6 pb-11 sm:px-8 sm:pb-14" aria-labelledby="sponsorships-heading">
            <div className="section-inner flex flex-col items-start gap-5 rounded-lg bg-[#1a4a60]/55 p-5 sm:p-6 md:flex-row md:items-center md:gap-10">
              <div className="max-w-lg">
                <h2 id="sponsorships-heading" className="mb-2 text-2xl leading-tight text-[#f3faff] sm:text-[1.75rem]" style={{ fontFamily: SERIF }}>
                  {soleSponsor ? 'Our Sponsor' : 'Our Sponsors'}
                </h2>
                <p className="m-0 text-sm leading-relaxed text-white sm:text-base">
                  We’re grateful to {soleSponsor?.name ?? 'our sponsors'} for supporting Apex and our members.
                </p>
              </div>
              <ul className="m-0 flex min-w-0 max-w-full list-none flex-wrap gap-3 p-0 md:justify-end" role="list">
                {sponsors.map(({ _id, name, url, storageId }) => {
                  // Use Susquehanna's reverse logo for the original upload and respect replacements.
                  const useReverseLogo = _id === susquehannaSponsor._id || storageId === legacySusquehannaLogo
                  const artwork = useReverseLogo ? susquehannaSponsor.url : url
                  return (
                    <li
                      key={_id}
                      className={useReverseLogo
                        ? 'flex min-h-8 w-56 max-w-full items-center'
                        : 'flex min-h-14 w-56 max-w-full items-center justify-center rounded-lg bg-white px-4 py-3'}
                    >
                      {artwork
                        ? <img src={siteAssetUrl(artwork)} alt={soleSponsor ? '' : name} className="block h-8 w-full object-contain" loading="lazy" decoding="async" />
                        : <span className="text-center text-sm font-medium text-[#1a4a60]">{name}</span>}
                    </li>
                  )
                })}
              </ul>
            </div>
          </section>
        )}

      </div>

      {/* ════ LIGHT-BLUE CTA STRIP ════ */}
      <div style={{ backgroundColor: STRIP, paddingTop: 96, paddingBottom: 96 }}>
        <div className="max-w-7xl mx-auto px-6 sm:px-8" style={{ textAlign: 'center' }}>
          <div style={{ marginBottom: 20 }}>
            <span style={{ color: 'rgba(12,25,41,0.45)', fontSize: 11, fontWeight: 600, letterSpacing: '0.14em', textTransform: 'uppercase' }}>
              Join the Team
            </span>
          </div>
          <h2 style={{ fontFamily: SERIF, fontSize: 'clamp(40px,5.5vw,72px)', fontWeight: 400, lineHeight: 1.1, letterSpacing: '-0.02em', color: ON_STRIP, margin: '0 0 20px 0' }}>
            Ready to Join?
          </h2>
          <p style={{ color: ON_STRIP_M, fontSize: 17, lineHeight: 1.7, maxWidth: 380, margin: '0 auto 40px' }}>
            Applications open each semester. Gain real-world investment experience at UMD.
          </p>
          <Link
            to="/join-us"
            style={{ display: 'inline-block', padding: '14px 36px', backgroundColor: ON_STRIP, color: '#fff', fontSize: 14, fontWeight: 600, letterSpacing: '0.03em', textDecoration: 'none', borderRadius: 2 }}
          >
            View Opportunities →
          </Link>
        </div>
      </div>

      <Footer />
    </div>
  )
}

class ConvexBoundary extends Component<{ children: ReactNode }, { dead: boolean }> {
  state = { dead: false }
  static getDerivedStateFromError() { return { dead: true } }
  render() { return this.state.dead ? <Landing /> : this.props.children }
}

function LandingWithData() {
  const placements = useQuery(api.placements.list)
  const removedKeys = useQuery(api.placements.listRemovedCatalogKeys)
  const sponsors = useQuery(api.sponsors.list)
  return <Landing placements={resolvePublicPlacements(placements, removedKeys)} sponsors={sponsors} />
}

export default function LandingPage() {
  if (!import.meta.env.VITE_CONVEX_URL) return <Landing />
  return <ConvexBoundary><LandingWithData /></ConvexBoundary>
}
