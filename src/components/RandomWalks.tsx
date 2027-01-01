import { memo, useState } from 'react'

const N_WALKS = 50
const N_STEPS = 140
const W = 640
const H = 420
const PAD_Y = 24
const START_X = 16
const END_X = W - 24

/** Standard normal draw (Box–Muller). */
const gaussian = () =>
  Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random())

/** Simulate the walks from a shared origin and find the one that finishes highest. */
function simulate() {
  const walks = Array.from({ length: N_WALKS }, () => {
    const walk = [0]
    for (let i = 1; i <= N_STEPS; i++) walk.push(walk[i - 1] + gaussian())
    return walk
  })

  // Symmetric scale, so the origin always sits at mid-height
  const extent = Math.max(...walks.flat().map(Math.abs))
  const toX = (i: number) => START_X + (i / N_STEPS) * (END_X - START_X)
  const toY = (v: number) => H / 2 - (v / extent) * (H / 2 - PAD_Y)

  const best = walks.reduce((b, w, i) => (w[N_STEPS] > walks[b][N_STEPS] ? i : b), 0)
  const bandEdges = Array.from({ length: N_STEPS + 1 }, (_, i) => {
    const values = walks.map(walk => walk[i]).sort((a, b) => a - b)
    const x = toX(i).toFixed(1)
    return {
      upper: `${x},${toY(values[44]).toFixed(1)}`,
      lower: `${x},${toY(values[5]).toFixed(1)}`,
    }
  })
  const upper = bandEdges.map(edge => edge.upper)
  const lower = bandEdges.map(edge => edge.lower).reverse()
  return {
    paths: walks.map(w =>
      w.map((v, i) => `${i ? 'L' : 'M'}${toX(i).toFixed(1)},${toY(v).toFixed(1)}`).join('')
    ),
    best,
    bestEndY: toY(walks[best][N_STEPS]),
    envelope: `M${[...upper, ...lower].join('L')}Z`,
  }
}

/**
 * Hero graphic: 50 random walks draw in together, then the best one lights up.
 * Re-simulated on every page load. Memoised because the landing page re-renders
 * every frame while its counter animates.
 */
function RandomWalks() {
  const [{ paths, best, bestEndY, envelope }] = useState(simulate)

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      fill="none"
      style={{ display: 'block', width: '100%', height: 'auto' }}
      aria-hidden
    >
      <defs>
        <linearGradient id="walks-field">
          <stop stopColor="#b6ddea" stopOpacity=".10" />
          <stop offset=".65" stopColor="#cdebf6" stopOpacity=".2" />
          <stop offset="1" stopColor="#d9f2fb" stopOpacity=".36" />
        </linearGradient>
        <linearGradient id="walks-highlight">
          <stop stopColor="#a8ddf0" />
          <stop offset="1" stopColor="#f7fcff" />
        </linearGradient>
        <linearGradient id="walks-envelope">
          <stop stopColor="#76c9ed" stopOpacity="0" />
          <stop offset=".55" stopColor="#8fd7f3" stopOpacity=".12" />
          <stop offset="1" stopColor="#bcecff" stopOpacity=".24" />
        </linearGradient>
      </defs>
      <style>{`
        @keyframes walksReveal {
          from { clip-path: inset(0 100% 0 0); }
          to   { clip-path: inset(0 0 0 0); }
        }
        @keyframes walksDraw { to { stroke-dashoffset: 0; } }
        @keyframes walksFade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes walksPulse {
          from { opacity: .8; transform: scale(.6); }
          to { opacity: 0; transform: scale(3.2); }
        }
        .walks-all { animation: walksReveal 1.9s cubic-bezier(0.45, 0, 0.4, 1) 0.05s both; }
        .walks-best {
          stroke-dasharray: 1;
          stroke-dashoffset: 1;
          animation: walksDraw 1.75s cubic-bezier(0.62, 0, 0.23, 1) 0.36s forwards;
        }
        .walks-end { animation: walksFade 0.35s ease 2s both; }
        .walks-pulse {
          transform-box: fill-box;
          transform-origin: center;
          animation: walksPulse .8s cubic-bezier(.16,1,.3,1) 2.12s both;
        }
        @media (prefers-reduced-motion: reduce) {
          .walks-all, .walks-best, .walks-end { animation: none; }
          .walks-best { stroke-dashoffset: 0; }
          .walks-pulse { display: none; }
        }
      `}</style>

      <g stroke="#d9f2fb" strokeOpacity=".12" strokeWidth="1">
        {[92, 151, 210, 269, 328].map(y => <path key={y} d={`M${START_X},${y}H${END_X}`} />)}
        {[0, 1, 2, 3, 4].map(at => {
          const x = START_X + (END_X - START_X) * at / 4
          return <path key={at} d={`M${x},92V328`} strokeDasharray="3 6" />
        })}
      </g>
      <g stroke="#cdebf6" strokeOpacity=".15" strokeWidth="1">
        {paths.filter((_, index) => index % 6 === 0).map((path, index) => <path key={index} d={path} />)}
      </g>
      <g className="walks-all" stroke="url(#walks-field)" strokeWidth="1.1" strokeLinejoin="round">
        <path d={envelope} fill="url(#walks-envelope)" stroke="none" />
        {paths.map((d, i) => <path key={i} d={d} />)}
      </g>

      <path
        className="walks-best"
        d={paths[best]}
        pathLength={1}
        stroke="url(#walks-highlight)"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />

      <g className="walks-end" fill="#fff">
        <circle cx={END_X} cy={bestEndY} r={4.5} />
        <circle cx={END_X} cy={bestEndY} r={9} fill="none" stroke="#dcf4ff" strokeWidth="1.2" opacity=".48" />
        <circle className="walks-pulse" cx={END_X} cy={bestEndY} r={9}
          fill="none" stroke="#dcf4ff" strokeWidth="1.2" />
      </g>
    </svg>
  )
}

export default memo(RandomWalks)
