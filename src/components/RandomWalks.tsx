import { memo, useState } from 'react'

const N_WALKS = 50
const N_STEPS = 140
const W = 640
const H = 420
const PAD_Y = 24
const END_X = W - 70 // leaves room for the winner's dot and label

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
  const toX = (i: number) => (i / N_STEPS) * END_X
  const toY = (v: number) => H / 2 - (v / extent) * (H / 2 - PAD_Y)

  const best = walks.reduce((b, w, i) => (w[N_STEPS] > walks[b][N_STEPS] ? i : b), 0)
  return {
    paths: walks.map(w =>
      w.map((v, i) => `${i ? 'L' : 'M'}${toX(i).toFixed(1)},${toY(v).toFixed(1)}`).join('')
    ),
    best,
    bestEndY: toY(walks[best][N_STEPS]),
  }
}

/**
 * Hero graphic: 50 random walks draw in together, then the best one lights up.
 * Re-simulated on every page load. Memoised because the landing page re-renders
 * every frame while its counter animates.
 */
function RandomWalks() {
  const [{ paths, best, bestEndY }] = useState(simulate)

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      fill="none"
      style={{ display: 'block', width: '100%', height: 'auto' }}
      aria-hidden
    >
      <style>{`
        @keyframes walksReveal {
          from { clip-path: inset(0 100% 0 0); }
          to   { clip-path: inset(0 0 0 0); }
        }
        @keyframes walksDraw { to { stroke-dashoffset: 0; } }
        @keyframes walksFade { from { opacity: 0; } to { opacity: 1; } }
        .walks-all { animation: walksReveal 2.2s cubic-bezier(0.45, 0, 0.4, 1) 0.2s both; }
        .walks-best {
          stroke-dasharray: 1;
          stroke-dashoffset: 1;
          animation: walksDraw 1.2s cubic-bezier(0.76, 0, 0.24, 1) 2.5s forwards;
        }
        .walks-end { animation: walksFade 0.5s ease 3.6s both; }
        @media (prefers-reduced-motion: reduce) {
          .walks-all, .walks-best, .walks-end { animation: none; }
          .walks-best { stroke-dashoffset: 0; }
        }
      `}</style>

      <g className="walks-all" stroke="rgba(255,255,255,0.2)" strokeWidth="1" strokeLinejoin="round">
        {paths.map((d, i) => <path key={i} d={d} />)}
      </g>

      <path
        className="walks-best"
        d={paths[best]}
        pathLength={1}
        stroke="#fff"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      <g className="walks-end" fill="#fff" fontSize="12">
        <circle cx={END_X} cy={bestEndY} r={4.5} />
        <text x={END_X + 12} y={bestEndY + 4} fontWeight="600">Best</text>
        <text x={END_X} y={H - 4} textAnchor="end" fillOpacity="0.75">
          {N_WALKS} simulated random walks
        </text>
      </g>
    </svg>
  )
}

export default memo(RandomWalks)
