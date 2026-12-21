import { useState, useEffect, Component } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import Header from "../components/header";
import Footer from "../components/footer";
import LogoShowcase from "../components/LogoShowcase";
import RandomWalks from "../components/RandomWalks";

/* ─── tokens ─────────────────────────────────────────────── */
const STRIP      = '#96BFCF'
const ON_STRIP   = '#0C1929'
const ON_STRIP_M = 'rgba(12,25,41,0.58)'
const SERIF      = 'Georgia, serif'

/* Hero gradient — deeper blue so white text reads comfortably */
const HERO_GRADIENT = 'linear-gradient(145deg, #1B5470 0%, #2B7291 30%, #3E8DAA 65%, #6BAABF 100%)'

/* ─── Shared sub-components ─────────────────────────────── */

/* ─── Landing page ─────────────────────────────────────── */
type Logo = { _id: string; name: string; url: string | null }
const Landing = ({ placements = [], sponsors = [] }: { placements?: Logo[], sponsors?: Logo[] }) => {
  const [animatedNumber, setAnimatedNumber] = useState(0)

  useEffect(() => {
    const duration = 5000, target = 10000, start = Date.now()
    const animate = () => {
      const p = Math.min((Date.now() - start) / duration, 1)
      const eased = 1 - Math.pow(1 - p, 6)
      const rand = p < 0.7 ? (Math.random() - 0.5) * 0.05 : 0
      setAnimatedNumber(Math.max(0, Math.min(Math.floor(target * eased + target * rand), target)))
      if (p < 1) requestAnimationFrame(animate); else setAnimatedNumber(target)
    }
    const t = setTimeout(() => requestAnimationFrame(animate), 600)
    return () => clearTimeout(t)
  }, [])

  return (
    <div style={{ minHeight: '100vh', paddingTop: 72 }}>
      <style>{`
        @keyframes heroSlideIn {
          from { opacity: 0; transform: translateX(-32px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        .hero-slide {
          opacity: 0;
          animation: heroSlideIn 0.75s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
      `}</style>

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

        {/* Member Placements */}
        <section id="placements" className="max-w-7xl mx-auto px-6 sm:px-8" style={{ paddingTop: 64, paddingBottom: 64 }}>
          <div className="section-inner">
            <div style={{ marginBottom: 20 }}>
              <span style={{ color: 'rgba(220,240,250,0.75)', fontSize: 11, fontWeight: 600, letterSpacing: '0.14em', textTransform: 'uppercase' }}>Alumni Network</span>
            </div>
            <h2 style={{ fontFamily: SERIF, fontSize: 'clamp(30px,4vw,52px)', fontWeight: 400, lineHeight: 1.15, letterSpacing: '-0.02em', color: '#DCF0F8', margin: '0 0 16px 0' }}>
              Member Placements
            </h2>
            <p style={{ fontSize: 16, color: 'rgba(220,240,250,0.65)', lineHeight: 1.7, maxWidth: 500, margin: '0 0 48px 0' }}>
              Our members have secured positions at top firms in the industry, a testament to the skills gained through Apex.
            </p>
            <div style={{ padding: '8px 0' }}>
              <LogoShowcase logos={placements} emptyLabel="Placements will appear here soon." sizeScale={1.45} />
            </div>
          </div>
        </section>

        {/* Sponsorships */}
        <section id="sponsorships" className="max-w-7xl mx-auto px-6 sm:px-8" style={{ paddingTop: 64, paddingBottom: 64 }}>
          <div className="section-inner">
            <div style={{ marginBottom: 20 }}>
              <span style={{ color: 'rgba(220,240,250,0.75)', fontSize: 11, fontWeight: 600, letterSpacing: '0.14em', textTransform: 'uppercase' }}>Partners</span>
            </div>
            <h2 style={{ fontFamily: SERIF, fontSize: 'clamp(30px,4vw,52px)', fontWeight: 400, lineHeight: 1.15, letterSpacing: '-0.02em', color: '#DCF0F8', margin: '0 0 16px 0' }}>
              Sponsorships
            </h2>
            <p style={{ fontSize: 16, color: 'rgba(220,240,250,0.65)', lineHeight: 1.7, maxWidth: 500, margin: '0 0 48px 0' }}>
              We're grateful to partner with organizations that support Apex and our members.
            </p>
            <div style={{ padding: '8px 0' }}>
              <LogoShowcase logos={sponsors} emptyLabel="Sponsors will appear here soon." uniform />
            </div>
          </div>
        </section>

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
  const placements = useQuery(api.placements.list) ?? []
  const sponsors = useQuery(api.sponsors.list) ?? []
  return <Landing placements={placements} sponsors={sponsors} />
}

export default function LandingPage() {
  return <ConvexBoundary><LandingWithData /></ConvexBoundary>
}
