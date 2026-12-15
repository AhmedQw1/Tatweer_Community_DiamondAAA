import { useId } from 'react'
import type { CategoryId } from '../data/places'
import { PlaceScene } from './Illustrations'

// A palm crown: six curved leaves drawn from the origin (the top of the trunk).
const CROWN = [-85, -58, -30, 0, 30, 58, 85]
  .map((deg) => {
    const a = (deg * Math.PI) / 180
    const len = 30
    const ex = Math.sin(a) * len
    const ey = -Math.cos(a) * len * 0.5 + Math.abs(Math.sin(a)) * 15
    const cx = Math.sin(a) * len * 0.55
    const cy = -Math.cos(a) * len * 0.9 - 5
    return `M0 0Q${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}Q${(cx + 2.5).toFixed(1)} ${(cy + 7).toFixed(1)} 0 0Z`
  })
  .join('')

const STARS: [number, number, number][] = [
  [90, 40, 1.6], [180, 70, 1.2], [260, 30, 1.8], [330, 80, 1.2], [400, 24, 1.4], [520, 52, 1.8],
  [600, 28, 1.2], [680, 74, 1.6], [740, 36, 1.4], [150, 110, 1.2], [470, 96, 1.2], [640, 120, 1.4],
]

function Palm({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} className="palm">
      <path d="M0 0C3 22-3 46 1 70" className="palm-trunk" />
      <path d={CROWN} />
    </g>
  )
}

const NEAR_DUNE = 'M0 326C160 300 300 310 440 328S680 342 800 312V360H0Z'

/**
 * Hero scene: golden hour by day, a starry night in dark mode. Colours come from CSS variables.
 * `nearOnly` draws just the nearest dune, which Landscape3D lays over the 3D scene so it still melts into the page.
 */
export function Landscape({ className = '', nearOnly = false }: { className?: string; nearOnly?: boolean }) {
  const glow = useId()
  if (nearOnly) {
    return (
      <svg className={`landscape ${className}`} viewBox="0 0 800 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
        <path d={NEAR_DUNE} className="dune-near" />
      </svg>
    )
  }
  return (
    <svg className={`landscape ${className}`} viewBox="0 0 800 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={glow}>
          <stop offset="0" className="glow-in" />
          <stop offset="1" className="glow-out" />
        </radialGradient>
      </defs>
      {STARS.map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} className="star" style={{ animationDelay: `${(x % 7) * 0.4}s` }} />
      ))}
      <circle cx="470" cy="226" r="86" fill={`url(#${glow})`} />
      <circle cx="470" cy="226" r="30" className="sun" />
      <path d="M0 250C120 205 240 215 360 240S620 262 800 220V360H0Z" className="dune-far" />
      <Palm x={318} y={206} s={0.8} />
      <Palm x={338} y={214} s={0.6} />
      <path d="M0 292C140 250 260 262 400 288S650 300 800 262V360H0Z" className="dune-mid" />
      <Palm x={556} y={226} s={1} />
      <path d={NEAR_DUNE} className="dune-near" />
    </svg>
  )
}

const hash = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return (h >>> 0) / 4294967295
}

/**
 * Cover for a place: its photo when it has one, otherwise its category scene, a little different per place.
 * The scene stays underneath, so a slow or failed photo still shows something.
 */
export function PlaceArt({ id, category, src, className = '' }: { id: string; category: CategoryId; src?: string; className?: string }) {
  return (
    <div className={`art c-${category} ${className}`} aria-hidden="true">
      <PlaceScene id={category} seed={hash(id)} />
      {src && <img className="art-photo" src={src} alt="" loading="lazy" decoding="async" onError={(e) => e.currentTarget.remove()} />}
    </div>
  )
}

/** Passport stamp: an eight-point rosette, the classic Arabian star. */
export function Stamp({ n, earned }: { n: number; earned: boolean }) {
  return (
    <svg viewBox="0 0 96 96" className={`stamp${earned ? ' earned' : ''}`} aria-hidden="true" focusable="false">
      <g className="stamp-ring">
        <rect x="19" y="19" width="58" height="58" rx="9" />
        <rect x="19" y="19" width="58" height="58" rx="9" transform="rotate(45 48 48)" />
      </g>
      <circle cx="48" cy="48" r="20" className="stamp-core" />
      <text x="48" y="49" textAnchor="middle" dominantBaseline="central" className="stamp-n">{String(n).padStart(2, '0')}</text>
    </svg>
  )
}
