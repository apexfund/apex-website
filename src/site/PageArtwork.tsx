import type { CSSProperties, ReactNode } from 'react'

const col = (opacity: number) => `rgba(229, 246, 255, ${Math.min(opacity * 1.7, 0.94)})`

function ArtPulse({ x, y, radius, delay }: { x: number; y: number; radius: number; delay: number }) {
  return <circle cx={x} cy={y} r={radius} fill="none" stroke="#dcf4ff" strokeWidth="1.5"
    className="art-pulse" style={{ '--pulse-delay': delay + 's' } as CSSProperties} />
}

function ArtTracer({ path, delay, duration, easing }: { path: string; delay: number; duration: number; easing: string }) {
  return (
    <g className="art-tracer" style={{ '--trace-delay': delay + 's', '--trace-duration': duration + 's' } as CSSProperties}>
      <circle r={10} fill="#92e2ff" fillOpacity=".22" />
      <circle r={4} fill="#f2fcff" />
      <animateMotion path={path} begin={delay + 's'} dur={duration + 's'} fill="freeze"
        calcMode="spline" keyTimes="0;1" keySplines={easing} />
    </g>
  )
}

export function PageIntro({ title, description, artwork }: {
  title: ReactNode
  description: string
  artwork: ReactNode
}) {
  return (
    <section className="page-intro">
      <div className="rail page-intro-inner">
        <div className="page-intro-copy">
          <h1 className="hero-slide">{title}</h1>
          <p className="hero-slide">{description}</p>
        </div>
        <div className="page-art" aria-hidden="true">{artwork}</div>
      </div>
    </section>
  )
}

export function MissionGraphic() {
  const cx = 240, cy = 240

  // Radii for each concentric diamond
  const radii = [48, 98, 148, 198, 238]

  // Diamond path centered at (cx, cy) with half-size r
  const diamond = (r: number) =>
    `M ${cx} ${cy - r} L ${cx + r} ${cy} L ${cx} ${cy + r} L ${cx - r} ${cy} Z`

  // Cardinal directions for radial lines & tick marks
  const cardinals: [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]]
  // Ordinal directions (diagonals) for faint cross-lines
  const ordinals: [number, number][] = [
    [0.707, -0.707], [0.707, 0.707], [-0.707, 0.707], [-0.707, -0.707],
  ]

  // Perimeter of a diamond = 4 sides × (r√2)
  const perim = (r: number) => Math.round(r * 5.657)

  return (
    <svg
      viewBox="0 0 480 480"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ width: '100%', height: '100%', maxHeight: 460 }}
      aria-hidden
    >
      <defs>
        <style>{`
          @keyframes missionDraw {
            to { stroke-dashoffset: 0; }
          }
          @keyframes missionFade {
            from { opacity: 0; }
            to   { opacity: 1; }
          }
          .mission-core {
            opacity: 0;
            animation: missionFade 0.25s ease 0s forwards;
          }
          .mission-radials {
            opacity: 0;
            animation: missionFade 0.6s ease 0.2s forwards;
          }
          .mission-ticks {
            opacity: 0;
            animation: missionFade 0.5s ease 0.95s forwards;
          }
          .mission-outer-dots {
            opacity: 0;
            animation: missionFade 0.4s ease 1.25s forwards;
          }
        `}</style>
      </defs>

      <path d={diamond(238)} stroke={col(0.14)} strokeWidth="1.2" />
      <path d={diamond(148)} stroke={col(0.09)} />

      {/* Center dot — appears first */}
      <circle cx={cx} cy={cy} r={5} fill={col(0.55)} className="mission-core" />

      {/* Inner filled diamond — appears with center */}
      <path d={diamond(18)} fill={col(0.45)} className="mission-core" />

      {/* Faint diagonal radial lines */}
      <g className="mission-radials">
        {ordinals.map(([dx, dy], i) => (
          <line key={`ord-${i}`}
            x1={cx} y1={cy}
            x2={cx + dx * 240} y2={cy + dy * 240}
            stroke={col(0.05)} strokeWidth="0.8"
          />
        ))}
      </g>

      {/* Cardinal radial lines */}
      <g className="mission-radials">
        {cardinals.map(([dx, dy], i) => (
          <line key={`card-${i}`}
            x1={cx} y1={cy}
            x2={cx + dx * 240} y2={cy + dy * 240}
            stroke={col(0.09)} strokeWidth="0.9"
          />
        ))}
      </g>

      {/* Concentric diamonds — draw innermost → outermost */}
      {[...radii].reverse().map((r, i) => {
        const idx = radii.length - 1 - i   // idx=0 for r=48 (inner), idx=4 for r=238 (outer)
        const opacity = 0.07 + idx * 0.09
        const strokeW = 0.9 + idx * 0.25
        const p = perim(r)
        const delay = idx * 0.18           // smaller r animates first
        return (
          <path key={r}
            d={diamond(r)}
            stroke={col(opacity)}
            strokeWidth={strokeW}
            fill="none"
            style={{
              strokeDasharray: p,
              strokeDashoffset: p,
              animation: `missionDraw 0.55s cubic-bezier(0.22, 1, 0.36, 1) ${delay}s forwards`,
            }}
          />
        )
      })}

      {/* Tick marks — fade in once rings are mostly drawn */}
      <g className="mission-ticks">
        {cardinals.map(([dx, dy], di) =>
          radii.slice(0, 4).map((r, ri) => {
            const px = cx + dx * r
            const py = cy + dy * r
            const tx = dy * 6, ty = dx * 6
            return (
              <line key={`tick-${di}-${ri}`}
                x1={px - tx} y1={py - ty}
                x2={px + tx} y2={py + ty}
                stroke={col(0.22)} strokeWidth="1.1"
              />
            )
          })
        )}
      </g>

      {/* Outer corner dots — last to appear */}
      <g className="mission-outer-dots">
        {cardinals.map(([dx, dy], i) => (
          <circle key={`dot-${i}`}
            cx={cx + dx * 238} cy={cy + dy * 238}
            r={3.5} fill={col(0.22)}
          />
        ))}
      </g>
      <ArtPulse x={cx} y={cy} radius={25} delay={1.1} />
      <ArtTracer path={diamond(238)} delay={.72} duration={.55} easing=".22 1 .36 1" />
    </svg>
  )
}

export function TeamGraphic() {

  // Nodes: [x, y, radius]
  const nodes: [number, number, number][] = [
    [240, 190, 18],   // centre hub
    [148,  98, 11],
    [335,  98, 11],
    [ 88, 220,  8],
    [392, 220,  8],
    [185, 310, 13],   // second hub
    [305, 310, 11],
    [115, 375,  7],
    [240, 405,  7],
    [368, 375,  7],
    [430, 148,  6],
    [ 55, 295,  6],
    [240,  42,  6],
    [165, 450,  6],
    [318, 450,  6],
  ]

  // Edges as pairs of node indices
  const edges: [number, number][] = [
    [0,1],[0,2],[0,3],[0,4],[0,5],[0,6],
    [1,2],[1,3],[1,12],
    [2,4],[2,10],
    [3,5],[3,11],
    [4,6],[4,10],
    [5,6],[5,7],[5,8],
    [6,8],[6,9],
    [7,8],[7,13],
    [8,9],[8,13],
    [9,14],[6,14],
    [11,7],
    [12,2],
  ]

  // BFS distances from node 0 (the central hub, r=18)
  // Level 0: [0]
  // Level 1: [1,2,3,4,5,6]   — directly connected to hub
  // Level 2: [7,8,9,10,11,12,14] — one hop further
  // Level 3: [13]             — furthest leaf
  const bfsDist: Record<number, number> = {
    0: 0,
    1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1,
    7: 2, 8: 2, 9: 2, 10: 2, 11: 2, 12: 2, 14: 2,
    13: 3,
  }
  // Map BFS distance → animation start time
  const distToDelay = [0, 0.3, 0.65, 1.0]
  const nodeDelay = (i: number) => distToDelay[bfsDist[i]] ?? 1.0
  // A connection starts at the nearer node and reaches the next layer as its nodes appear.
  const edgeDelay = (a: number, b: number) =>
    distToDelay[Math.min(bfsDist[a], bfsDist[b])] + 0.1

  return (
    <svg
      viewBox="0 0 480 480"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ width: '100%', height: '100%', maxHeight: 460 }}
      aria-hidden
    >
      <defs>
        <style>{`
          @keyframes teamDraw {
            to { stroke-dashoffset: 0; }
          }
          @keyframes teamNodeIn {
            from { opacity: 0; transform: scale(0); }
            to   { opacity: 1; transform: scale(1); }
          }
        `}</style>
      </defs>

      {/* Faint topology stays visible while connections draw out from the centre. */}
      {nodes.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2.5} fill={col(0.19)} />)}
      {edges.map(([a, b], i) => {
        const [from, to] = bfsDist[a] <= bfsDist[b] ? [a, b] : [b, a]
        const [ax, ay] = nodes[from]
        const [bx, by] = nodes[to]
        return (
          <line key={i}
            x1={ax} y1={ay} x2={bx} y2={by}
            pathLength={1} stroke={col(from === 0 ? 0.45 : 0.22)} strokeWidth="1.6"
            style={{
              strokeDasharray: 1,
              strokeDashoffset: 1,
              animation: `teamDraw 0.42s cubic-bezier(.2,.8,.3,1) ${edgeDelay(a, b)}s forwards`,
            }}
          />
        )
      })}

      {/* Nodes — scale in from their own centre, hub first then outward */}
      {nodes.map(([x, y, r], i) => (
        <g key={i} style={{
          opacity: 0,
          transformOrigin: `${x}px ${y}px`,
          animation: `teamNodeIn 0.45s cubic-bezier(0.22, 1, 0.36, 1) ${nodeDelay(i)}s forwards`,
        }}>
          <circle cx={x} cy={y} r={r}
            fill={col(0.09)} stroke={col(0.42)} strokeWidth="1.4" />
          {r >= 11 && (
            <circle cx={x} cy={y} r={r * 0.38} fill={col(0.35)} />
          )}
        </g>
      ))}
      <ArtPulse x={240} y={190} radius={22} delay={.3} />
      <ArtTracer path="M240,190L185,310" delay={.1} duration={.42} easing=".2 .8 .3 1" />
      <ArtTracer path="M185,310L115,375" delay={.4} duration={.42} easing=".2 .8 .3 1" />
    </svg>
  )
}

export function WorkGraphic() {

  // Horizontal grid lines
  const gridYs = [90, 175, 260, 345, 420]

  // [x, openY, closeY, highY, lowY] — lower Y = higher price
  const candles: [number, number, number, number, number][] = [
    [72,  395, 320, 305, 415],
    [124, 315, 255, 238, 330],
    [176, 260, 300, 295, 245],  // down candle
    [228, 295, 225, 210, 308],
    [280, 220, 160, 147, 234],
    [332, 155, 200, 196, 140],  // down candle
    [384, 205, 128, 115, 218],
    [430, 122,  72,  58, 136],
  ]

  // Trend line through close prices
  const trendPts = candles.map(([x, , closeY]) => [x, closeY])
  const trendPath = trendPts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x},${y}`).join(' ')
  const trendArea = trendPath + ' L430,432 H72 Z'

  // Arrow at end of trend line
  const [lx, ly] = trendPts[trendPts.length - 1]
  const [px, py] = trendPts[trendPts.length - 2]
  const angle = Math.atan2(py - ly, px - lx)
  const arrowL = [[lx + 14 * Math.cos(angle - 0.42), ly + 14 * Math.sin(angle - 0.42)],
                  [lx + 14 * Math.cos(angle + 0.42), ly + 14 * Math.sin(angle + 0.42)]]

  return (
    <svg
      viewBox="0 0 480 480"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ width: '100%', height: '100%', maxHeight: 460 }}
      aria-hidden
    >
      <defs>
        <linearGradient id="work-area" x2="0" y2="1">
          <stop stopColor="#94ddfa" stopOpacity=".32" />
          <stop offset="1" stopColor="#94ddfa" stopOpacity="0" />
        </linearGradient>
        <style>{`
          @keyframes workFade {
            from { opacity: 0; }
            to   { opacity: 1; }
          }
          @keyframes workDraw {
            to { stroke-dashoffset: 0; }
          }
          @keyframes workArea {
            from { clip-path: inset(0 100% 0 0); }
            to { clip-path: inset(0); }
          }
          .work-bg {
            animation: workFade 0.5s ease 0s forwards;
          }
          .work-finish {
            opacity: 0;
            animation: workFade 0.4s ease 1.6s forwards;
          }
        `}</style>
      </defs>

      {/* Grid lines + axes — appear first */}
      <g className="work-bg">
        {gridYs.map(y => (
          <line key={y} x1={44} y1={y} x2={455} y2={y}
            stroke={col(0.07)} strokeWidth="1" strokeDasharray="4 5" />
        ))}
        <line x1={50} y1={48} x2={50} y2={432} stroke={col(0.10)} strokeWidth="1" />
        <line x1={50} y1={432} x2={455} y2={432} stroke={col(0.10)} strokeWidth="1" />
      </g>
      <path d={trendArea} fill="url(#work-area)" style={{
        animation: 'workArea 1.2s cubic-bezier(.76,0,.24,1) .4s both',
      }} />

      {/* Candlesticks — stagger left → right */}
      {candles.map(([x, openY, closeY, highY, lowY], i) => {
        const isUp = closeY < openY
        const bodyTop = Math.min(openY, closeY)
        const bodyH = Math.max(Math.abs(openY - closeY), 4)
        return (
          <g key={x} style={{
            opacity: 0,
            animation: `workFade 0.35s ease ${0.1 + i * 0.13}s forwards`,
          }}>
            <line x1={x} y1={highY} x2={x} y2={lowY}
              stroke={col(0.28)} strokeWidth="1.5" />
            <rect
              x={x - 13} y={bodyTop}
              width={26} height={bodyH}
              fill={isUp ? col(0.18) : col(0.05)}
              stroke={col(isUp ? 0.38 : 0.20)}
              strokeWidth="1.2"
            />
          </g>
        )
      })}

      {/* Rising trend line — draws left → right */}
      <path
        d={trendPath}
        pathLength={1}
        stroke="#d8f3ff" strokeWidth="3.1"
        fill="none" strokeLinejoin="round" strokeLinecap="round"
        style={{
          strokeDasharray: 1,
          strokeDashoffset: 1,
          animation: 'workDraw 1.2s cubic-bezier(0.76, 0, 0.24, 1) 0.4s forwards',
        }}
      />

      {/* Arrow head + dots — appear after trend line settles */}
      <g className="work-finish">
        <polygon
          points={`${lx},${ly} ${arrowL[0][0]},${arrowL[0][1]} ${arrowL[1][0]},${arrowL[1][1]}`}
          fill={col(0.65)}
        />
        {trendPts.map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r={3} fill={col(0.50)} />
        ))}
      </g>
      <ArtPulse x={lx} y={ly} radius={9} delay={1.52} />
      <ArtTracer path={trendPath} delay={.4} duration={1.2} easing=".76 0 .24 1" />
    </svg>
  )
}

export function JoinGraphic() {

  // Staircase outline going bottom-left → top-right
  // 5 steps, each tread 70px wide, each riser 70px tall
  const stairOutline = [
    'M 40,455',
    'L 40,385 L 110,385',
    'L 110,315 L 180,315',
    'L 180,245 L 250,245',
    'L 250,175 L 320,175',
    'L 320,105 L 390,105',
  ].join(' ')

  // Filled silhouette (close the shape along the bottom)
  const stairFill = stairOutline + ' L 390,455 Z'

  // Diagonal guide from start-corner to end-corner
  const diag = 'M 40,455 L 390,105'

  // Inner corners of each step (the "nose" corner)
  const noses: [number, number][] = [
    [110, 385],
    [180, 315],
    [250, 245],
    [320, 175],
    [390, 105],
  ]

  // Faint horizontal extension lines at each tread level
  const extLines: [number, number][] = [
    [390, 385],
    [390, 315],
    [390, 245],
    [390, 175],
  ]

  // Outline is exactly 700px (5 steps × 2 segments × 70px).
  function noseDotDelay(index: number) {
    const progress = (index + 1) / noses.length
    // Locate the corner on the draw's cubic-bezier(.76, 0, .24, 1) easing curve.
    const parameter = 0.5 - Math.sin(Math.asin(1 - 2 * progress) / 3)
    const remaining = 1 - parameter
    const elapsed = 3 * remaining ** 2 * parameter * 0.76
      + 3 * remaining * parameter ** 2 * 0.24
      + parameter ** 3
    return 0.3 + elapsed * 1.5
  }

  return (
    <svg
      viewBox="0 0 480 480"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ width: '100%', height: '100%', maxHeight: 460 }}
      aria-hidden
    >
      <defs>
        <linearGradient id="join-area" x2="0" y2="1">
          <stop stopColor="#a2dcf3" stopOpacity=".32" />
          <stop offset="1" stopColor="#a2dcf3" stopOpacity=".025" />
        </linearGradient>
        <style>{`
          @keyframes joinFade {
            from { opacity: 0; }
            to   { opacity: 1; }
          }
          @keyframes joinDraw {
            to { stroke-dashoffset: 0; }
          }
          @keyframes joinFillReveal {
            from { clip-path: inset(0 100% 0 0); }
            to   { clip-path: inset(0 0%   0 0); }
          }
          .join-bg {
            opacity: 0;
            animation: joinFade 0.4s ease 0.1s forwards;
          }
          .join-start-dot {
            opacity: 0;
            animation: joinFade 0.3s ease 0s forwards;
          }
          .join-fill {
            animation: joinFillReveal 1.5s cubic-bezier(0.76, 0, 0.24, 1) 0.3s both;
          }
          .join-outline {
            stroke-dasharray: 700;
            stroke-dashoffset: 700;
            animation: joinDraw 1.5s cubic-bezier(0.76, 0, 0.24, 1) 0.3s forwards;
          }
        `}</style>
      </defs>

      {/* Background context — extension lines, diagonal, ground */}
      <g className="join-bg">
        {noses.slice(0, -1).map(([nx, ny], i) => (
          <line key={`ext-${i}`}
            x1={nx} y1={ny} x2={extLines[i][0]} y2={extLines[i][1]}
            stroke={col(0.06)} strokeWidth="0.9" strokeDasharray="4 5"
          />
        ))}
        <path d={diag} stroke={col(0.07)} strokeWidth="1" strokeDasharray="5 6" />
        <line x1={30} y1={455} x2={450} y2={455} stroke={col(0.12)} strokeWidth="1" />
      </g>
      <path d={stairOutline} stroke={col(.17)} strokeWidth="1.6" />

      {/* Start dot — appears first */}
      <circle cx={40} cy={455} r={3.5} fill={col(0.22)} className="join-start-dot" />

      {/* Staircase fill — reveals left → right in sync with the outline */}
      <path d={stairFill} fill="url(#join-area)" className="join-fill" />

      {/* Staircase outline — draws from bottom-left to top-right */}
      <path
        d={stairOutline}
        stroke="#d8f3ff" strokeWidth="2.6"
        fill="none" strokeLinejoin="miter" strokeLinecap="square"
        className="join-outline"
      />

      {/* Nose dots — pop in exactly when the stroke reaches each corner */}
      {noses.map(([x, y], i) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r={4.5} fill={col(0.42)}
          style={{
            opacity: 0,
            animation: `joinFade 0.25s ease ${noseDotDelay(i)}s forwards`,
          }}
        />
      ))}
      <ArtPulse x={390} y={105} radius={11} delay={1.72} />
      <ArtTracer path={stairOutline} delay={.3} duration={1.5} easing=".76 0 .24 1" />
    </svg>
  )
}
