import { useId, type ReactNode } from 'react'
import type { AreaId, CategoryId } from '../data/places'

/*
 * Hand-drawn illustrations in the style of the hero scene (Art.tsx > Landscape):
 * flat shapes, no outlines, soft layered dunes, a sun by day and a moon with stars at night.
 * Every colour is a CSS variable (see "Illustrations" in index.css) so light and dark themes both work.
 * All scenes share one 120 x 120 canvas with the ground around y = 96.
 */

/* ---------- Shared pieces ---------- */

/** Palm leaves fanning out from (0, 0), the same curve the hero palms use. */
function leaves(len: number, angles: number[]) {
  return angles
    .map((deg) => {
      const a = (deg * Math.PI) / 180
      const ex = Math.sin(a) * len
      const ey = -Math.cos(a) * len * 0.5 + Math.abs(Math.sin(a)) * len * 0.5
      const cx = Math.sin(a) * len * 0.55
      const cy = -Math.cos(a) * len * 0.9 - len * 0.16
      return `M0 0Q${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}Q${(cx + len * 0.08).toFixed(1)} ${(cy + len * 0.23).toFixed(1)} 0 0Z`
    })
    .join('')
}
const BACK_LEAVES = leaves(26, [-70, -35, 0, 35, 70])
const FRONT_LEAVES = leaves(30, [-88, -55, -20, 20, 55, 88])

/** A date palm whose trunk base sits at (x, y). */
function Palm({ x, y, s = 1, dates = false }: { x: number; y: number; s?: number; dates?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-4 0C-3-20-1-40 0-58h5C4-40 4-20 4 0Z" className="i-trunk" />
      <path d="M-2-10h5M-2-22h5M-1-34h5M-1-46h5" className="i-trunk-lines" />
      <g transform="translate(2.5 -58)">
        <path d={BACK_LEAVES} className="i-leaf-dk" />
        {dates && (
          <g className="i-dates">
            <circle cx="-7" cy="6" r="2.6" /><circle cx="-4" cy="9" r="2.6" /><circle cx="-9" cy="10" r="2.4" /><circle cx="-6" cy="13" r="2.2" />
            <circle cx="7" cy="6" r="2.6" /><circle cx="4" cy="9" r="2.6" /><circle cx="9" cy="10" r="2.4" /><circle cx="6" cy="13" r="2.2" />
          </g>
        )}
        <path d={FRONT_LEAVES} className="i-leaf" />
      </g>
    </g>
  )
}

const STARS: [number, number, number][] = [[14, 16, 1.1], [34, 28, 0.8], [52, 12, 1], [24, 44, 0.7], [104, 20, 0.9], [66, 30, 0.7], [110, 46, 0.8]]

type SceneOpts = { ground?: 'dunes' | 'sea' | 'none'; sun?: [number, number]; high?: boolean; x0?: number; x1?: number }

/** The backdrop every illustration sits in: sky, sun or moon, stars, far dune. Children are drawn on top, then the near dune. */
function Scene({ children, ground = 'dunes', sun = [86, 34], high = false, x0 = 0, x1 = 120, front }: SceneOpts & { children?: ReactNode; front?: ReactNode }) {
  const sky = useId()
  const glow = useId()
  return (
    <>
      <defs>
        <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="i-sky-a" />
          <stop offset="0.55" className="i-sky-b" />
          <stop offset="1" className="i-sky-c" />
        </linearGradient>
        <radialGradient id={glow}>
          <stop offset="0" className="i-glow-in" />
          <stop offset="1" className="i-glow-out" />
        </radialGradient>
      </defs>
      <rect x={x0} width={x1 - x0} height="120" fill={`url(#${sky})`} />
      {STARS.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} className="i-star" />)}
      <circle cx={sun[0]} cy={sun[1]} r="24" fill={`url(#${glow})`} />
      <circle cx={sun[0]} cy={sun[1]} r="10" className="i-sun" />
      {ground === 'dunes' && (
        high
          ? <path d="M0 92C18 70 34 44 56 40S92 70 120 80V120H0Z" className="i-far" />
          : <path d={`M${x0} 80L0 84C24 72 50 76 70 82S104 86 120 76L${x1} 70V120H${x0}Z`} className="i-far" />
      )}
      {ground === 'sea' && (
        <>
          <path d="M0 78H120V120H0Z" className="i-sea" />
          <path d="M8 86q5-3 10 0t10 0M46 92q5-3 10 0t10 0M84 84q5-3 10 0t10 0M70 104q5-3 10 0t10 0" className="i-wave" />
        </>
      )}
      {children}
      {front ?? (ground !== 'none' && <path d={`M${x0} 98L0 102C30 94 60 97 88 101S112 103 120 99L${x1} 96V120H${x0}Z`} className="i-near" />)}
    </>
  )
}

/* ---------- Subjects ---------- */

function Dallah({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M47 80C41 74 36 66 31 57L27 51l6 2c5 8 11 15 18 19Z" className="i-brass" />
      <path d="M63 66c11 0 13 14 5 22" className="i-handle" />
      <path d="M44 98c-5-10-1-21 6-26v-8c0-4 2-6 6-6s6 2 6 6v8c7 5 11 16 6 26Z" className="i-brass" />
      <path d="M56 58c4 0 6 2 6 6v8c7 5 11 16 6 26H56Z" className="i-brass-dk" />
      <path d="M49 63h14v4H49z" className="i-brass-dk" />
      <path d="M49 58c0-8 14-8 14 0Z" className="i-brass" />
      <path d="M54 51l2-8 2 8Z" className="i-brass-dk" />
      <circle cx="56" cy="42" r="2.2" className="i-brass" />
      <ellipse cx="50" cy="83" rx="2.6" ry="7" className="i-shine" />
      <path d="M42 98h28v3H42z" className="i-brass-dk" />
    </g>
  )
}

function Finjan({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-7-9h14l-2.5 9h-9Z" className="i-cream" />
      <path d="M-6.4-6.5h12.8l-.5 2h-11.8Z" className="i-clay" />
    </g>
  )
}

function Food() {
  return (
    <g>
      <Dallah x={-4} y={-2} />
      <Finjan x={84} y={98} />
      <g className="i-dates">
        <ellipse cx="96" cy="97" rx="3" ry="2" /><ellipse cx="101" cy="98" rx="3" ry="2" /><ellipse cx="98.5" cy="94.5" rx="3" ry="2" />
      </g>
    </g>
  )
}

/** Sadu loom: two stakes, a beam and a half-woven band with the triangle pattern. */
function Crafts() {
  const tri = Array.from({ length: 6 }, (_, i) => {
    const x = 35 + i * 8.4
    return `M${x} 71l4.2-10 4.2 10Z`
  }).join('')
  return (
    <g>
      <path d="M30 40v60M90 40v60" className="i-post" />
      <path d="M25 44h70M27 98h66" className="i-post" />
      <path d="M34 48h52v34H34z" className="i-clay" />
      <path d="M34 50h52v4H34zM34 76h52v4H34z" className="i-ink" />
      <path d={tri} className="i-cream" />
      <path d="M38 63h2M47 63h2M55 63h2M64 63h2M72 63h2M81 63h2" className="i-ink-line" />
      <path d="M37 82v16M43 82v16M49 82v16M55 82v16M61 82v16M67 82v16M73 82v16M79 82v16M84 82v16" className="i-warp" />
      <path d="M22 92l18-6" className="i-stick" />
    </g>
  )
}

function Heritage() {
  return (
    <g>
      <Palm x={26} y={100} s={0.55} />
      <path d="M46 100l4-56h20l4 56Z" className="i-stone" />
      <path d="M60 44h10l4 56H60Z" className="i-stone-dk" />
      <path d="M48 38h24v7H48z" className="i-stone" />
      <path d="M60 38h12v7H60z" className="i-stone-dk" />
      <path d="M48 38l3-6 3 6zM54 38l3-6 3 6zM60 38l3-6 3 6zM66 38l3-6 3 6z" className="i-stone" />
      <path d="M50 47h-4M74 47h-4M50 70h-4" className="i-beam" />
      <path d="M57 58h6v10h-6zM57 78h6v8h-6z" className="i-ink" />
      <path d="M55 100v-9a5 5 0 0 1 10 0v9Z" className="i-trunk-dk" />
    </g>
  )
}

function Nature() {
  return (
    <g>
      <Palm x={58} y={100} s={1.05} dates />
      <Palm x={92} y={100} s={0.6} />
    </g>
  )
}

/** Bedouin goat-hair tent with a sadu stripe, a warm doorway and a small fire. */
function Stay() {
  return (
    <g>
      <path d="M14 98l8-30c10-6 22-8 34-4 12-4 24-2 32 4l6 30Z" className="i-ink" />
      <path d="M17 86l3-10c12-4 24-5 36-2 12-3 24-2 34 2l2 10c-12-3-24-4-36-1-12-3-26-2-39 1Z" className="i-clay" />
      <path d="M24 84l3-6 3 6zM34 82l3-6 3 6zM44 81l3-6 3 6zM62 81l3-6 3 6zM72 82l3-6 3 6zM82 84l3-6 3 6z" className="i-cream" />
      <path d="M47 98l4-14h12l4 14Z" className="i-door" />
      <path d="M14 98L6 104M94 98l8 6M22 68L8 100" className="i-rope" />
      <g transform="translate(104 98)">
        <path d="M-6 2l12-4M-6-2l12 4" className="i-log" />
        <path d="M0-14c4 4 6 8 4 12a4 4 0 0 1-8 0c-1-3 1-5 2-7 0 2 1 3 2 3 0-3-1-5 0-8Z" className="i-fire" />
      </g>
    </g>
  )
}

/** A camel standing, facing the start side. */
function Camel({ x = 0, y = 0, s = 1, blanket = true }: { x?: number; y?: number; s?: number; blanket?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M48 82v17M53 82v17M78 82v17M83 82v17" className="i-leg" />
      <path d="M90 70c4 2 5 8 3 12" className="i-tail" />
      <path d="M42 78c-1-10 6-17 16-17 2-12 18-14 22-2 8 1 12 8 11 16-1 4-4 6-8 6H47c-3 0-5-1-5-3Z" className="i-camel" />
      <path d="M46 76C40 71 36 63 33 56l-7-2c-3-1-5 2-3 4l8 4c3 8 6 15 11 20Z" className="i-camel" />
      <circle cx="29" cy="56" r="1.1" className="i-ink" />
      {blanket && (
        <>
          <path d="M56 62c4-1 8-1 10 0 3-6 11-6 14-1l2 16H56Z" className="i-clay" />
          <path d="M56 70h26v3H56z" className="i-cream" />
          <circle cx="58" cy="80" r="1.6" className="i-brass" /><circle cx="65" cy="80" r="1.6" className="i-brass" /><circle cx="72" cy="80" r="1.6" className="i-brass" /><circle cx="79" cy="80" r="1.6" className="i-brass" />
        </>
      )}
    </g>
  )
}

function Events() {
  return (
    <g>
      <path d="M-2 22Q60 46 122 24" className="i-string" />
      <path d="M10 27l4 10 4-8ZM52 36l2 10 6-8ZM96 32l2 10 6-9Z" className="i-clay" />
      <path d="M30 33l3 10 5-8ZM74 36l2 10 6-9Z" className="i-brass" />
      <Camel x={0} y={0} />
    </g>
  )
}

const SUBJECTS: Record<CategoryId, () => ReactNode> = {
  food: Food,
  crafts: Crafts,
  heritage: Heritage,
  nature: Nature,
  stay: Stay,
  events: Events,
}

/* ---------- Public components ---------- */

function Svg({ children, className = '', label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      preserveAspectRatio="xMidYMax slice"
      className={`ill ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {children}
    </svg>
  )
}

/** A category drawn as a little scene: dallah for food, sadu loom for crafts, tower, palms, tent, festival camel. */
export function CategoryArt({ id, className = '' }: { id: CategoryId; className?: string }) {
  const Subject = SUBJECTS[id]
  return (
    <Svg className={`ill-cat ${className}`}>
      <Scene><Subject /></Scene>
    </Svg>
  )
}

/** A wide cover for a place card: the category scene with its sun moved a little per place so cards don't look identical. */
export function PlaceScene({ id, seed }: { id: CategoryId; seed: number }) {
  const Subject = SUBJECTS[id]
  const sun: [number, number] = seed < 0.5 ? [-10 + seed * 40, 40] : [96 + seed * 30, 40]
  return (
    <svg viewBox="-50 22 220 98" preserveAspectRatio="xMidYMax slice" className="ill ill-place" aria-hidden="true" focusable="false">
      <Scene x0={-60} x1={180} sun={sun}><Subject /></Scene>
    </svg>
  )
}

/* ---------- Region stamps ---------- */

function Flamingo({ x, s = 1 }: { x: number; s?: number }) {
  return (
    <g transform={`translate(${x} 96) scale(${s})`}>
      <path d="M0 0v-20M5 0l-3-12-2-8" className="i-flamingo-leg" />
      <path d="M-10-28c2-6 12-8 18-4 3 2 3 6 0 8-6 3-16 2-18-4Z" className="i-flamingo" />
      <path d="M6-30c4-6 2-12-2-16-3-3-2-8 2-8 3 0 4 2 5 4" className="i-flamingo-neck" />
      <path d="M11-50l3 3-3 1Z" className="i-ink" />
    </g>
  )
}

function Dhow({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M58 30v54" className="i-mast" />
      <path d="M58 32L90 78H40Z" className="i-cream" />
      <path d="M58 32L48 78H40Z" className="i-sail-dk" />
      <path d="M24 78h74l-6 6-8 8H42l-10-6Z" className="i-trunk" />
      <path d="M30 82h64" className="i-hull-line" />
    </g>
  )
}

const REGIONS: Record<AreaId, () => ReactNode> = {
  liwa: () => (
    <Scene high sun={[92, 28]}>
      <Palm x={30} y={100} s={0.7} />
      <Palm x={42} y={102} s={0.5} />
    </Scene>
  ),
  'madinat-zayed': () => (
    <Scene>
      <Camel x={6} y={2} s={0.95} />
    </Scene>
  ),
  ghayathi: () => (
    <Scene>
      <path d="M50 92h26v4H50zM61 96v6" className="i-post-fill" />
      <path d="M58 54c10 0 16 12 14 26l-4 12h-9c-4-12-8-28-1-38Z" className="i-falcon" />
      <path d="M60 62c6 2 8 10 6 20h-5c-2-6-3-14-1-20Z" className="i-cream" />
      <circle cx="59" cy="50" r="7.5" className="i-falcon" />
      <path d="M52 50a7.5 7.5 0 0 1 14-3l-3 3Z" className="i-clay" />
      <path d="M58 42c0-4 3-6 5-6" className="i-plume" />
      <path d="M52 51l-4 2 3 2Z" className="i-brass" />
    </Scene>
  ),
  mirfa: () => (
    <Scene ground="sea" front={<></>}>
      <Dhow x={-2} y={4} />
    </Scene>
  ),
  ruwais: () => (
    <Scene ground="sea" front={<path d="M0 104c30-6 70-6 120 0v16H0Z" className="i-near" />}>
      <Flamingo x={44} />
      <Flamingo x={74} s={0.8} />
    </Scene>
  ),
  'jebel-dhanna': () => (
    <Scene ground="sea" sun={[30, 30]}>
      <path d="M40 92l22-46 10 12 10-18 30 52Z" className="i-stone-dk" />
      <path d="M62 46l10 12 10-18-6 22-8-6-6 8Z" className="i-stone" />
    </Scene>
  ),
  delma: () => (
    <Scene ground="sea" front={<></>}>
      <path d="M30 82c8-10 44-10 56 0Z" className="i-near" />
      <Palm x={58} y={80} s={0.55} />
      <g transform="translate(60 104)">
        <path d="M-14 0a14 8 0 0 0 28 0Z" className="i-shell" />
        <path d="M-14 0c2-10 26-12 28 0Z" className="i-shell-dk" />
        <circle cx="0" cy="-2" r="4" className="i-pearl" />
      </g>
    </Scene>
  ),
  sila: () => (
    <Scene>
      <path d="M58 100c1-10 0-18-4-24M60 82c4-4 8-6 12-6M57 88c-4-3-8-4-12-3" className="i-branch" />
      <ellipse cx="44" cy="70" rx="14" ry="9" className="i-leaf-dk" />
      <ellipse cx="74" cy="68" rx="16" ry="10" className="i-leaf-dk" />
      <ellipse cx="58" cy="60" rx="20" ry="12" className="i-leaf" />
      <ellipse cx="62" cy="56" rx="8" ry="4" className="i-leaf-lt" />
    </Scene>
  ),
}

/** A region stamp for the Darb: a scalloped seal with the region's scene inside. Locked stamps are faded. */
export function RegionStamp({ area, earned }: { area: AreaId; earned: boolean }) {
  const clip = useId()
  const Region = REGIONS[area]
  const bumps = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2
    return <circle key={i} cx={60 + Math.cos(a) * 54} cy={60 + Math.sin(a) * 54} r="4.6" />
  })
  return (
    <svg viewBox="0 0 120 120" className={`ill ill-stamp${earned ? ' earned' : ''}`} aria-hidden="true" focusable="false">
      <clipPath id={clip}><circle cx="60" cy="60" r="46" /></clipPath>
      <g className="i-seal">
        {bumps}
        <circle cx="60" cy="60" r="54" />
      </g>
      <circle cx="60" cy="60" r="49.5" className="i-seal-ring" />
      <g clipPath={`url(#${clip})`}><Region /></g>
    </svg>
  )
}

/* ---------- Darb levels ---------- */

/** A traveller in a kandura and ghutra, walking stick in hand. */
function Traveller({ x, y = 0, s = 1, tone = 'cream' }: { x: number; y?: number; s?: number; tone?: 'cream' | 'clay' | 'brass' }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-8 100l2-28c0-6 3-9 6-9s6 3 6 9l2 28Z" className={`i-${tone}`} />
      <path d="M-6 66c-2 8-2 18 0 28l-1-26Z" className="i-shade" />
      <path d="M-8 58c0-7 3-11 8-11s8 4 8 11l1 10-4-2H-5l-4 2Z" className="i-cream" />
      <circle cx="0" cy="57" r="4.6" className="i-skin" />
      <path d="M-6 55c0-5 3-7 6-7s6 2 6 7c-4-2-8-2-12 0Z" className="i-cream" />
      <path d="M-5.5 51.5h11" className="i-agal" />
    </g>
  )
}

const LEVEL_ART = {
  // Guest: one traveller arriving at the oasis.
  wanderer: () => (
    <Scene>
      <Palm x={88} y={100} s={0.75} />
      <path d="M42 100l-14-48" className="i-stick" />
      <Traveller x={50} />
    </Scene>
  ),
  // Friend: coffee poured for you.
  explorer: () => (
    <Scene>
      <path d="M20 100c10-4 70-4 80 0Z" className="i-clay" />
      <Dallah x={-10} y={-4} s={1} />
      <Finjan x={72} y={98} />
      <Finjan x={88} y={98} />
    </Scene>
  ),
  // Family: around the fire at the tent.
  ambassador: () => (
    <Scene>
      <path d="M48 98l6-24c8-4 22-5 32-2 6-2 14-1 20 2l8 24Z" className="i-ink" />
      <path d="M50 90l2-8c14-4 40-4 58 0l2 8c-20-3-40-3-62 0Z" className="i-clay" />
      <Traveller x={22} y={8} s={0.9} tone="cream" />
      <Traveller x={38} y={22} s={0.72} tone="clay" />
      <g transform="translate(64 100)">
        <path d="M-6 2l12-4M-6-2l12 4" className="i-log" />
        <path d="M0-14c4 4 6 8 4 12a4 4 0 0 1-8 0c-1-3 1-5 2-7 0 2 1 3 2 3 0-3-1-5 0-8Z" className="i-fire" />
      </g>
    </Scene>
  ),
} as const

export type LevelKey = keyof typeof LEVEL_ART

export function LevelArt({ level, className = '' }: { level: LevelKey; className?: string }) {
  const Art = LEVEL_ART[level]
  return <Svg className={`ill-level ${className}`}><Art /></Svg>
}

/* ---------- Empty states ---------- */

const EMPTY = {
  // Nothing found: a fennec fox peeks over the dune.
  search: () => (
    <Scene front={<path d="M0 96C26 84 50 86 70 92S106 98 120 90V120H0Z" className="i-near" />}>
      <g transform="translate(0 -8)">
      <path d="M48 84L40 58l16 18ZM72 84l8-26-16 18Z" className="i-fox" />
      <path d="M47 78l-4-14 8 10ZM73 78l4-14-8 10Z" className="i-fox-ear" />
      <ellipse cx="60" cy="88" rx="15" ry="12" className="i-fox" />
      <ellipse cx="60" cy="94" rx="8" ry="6" className="i-cream" />
      <circle cx="54" cy="86" r="1.8" className="i-ink" /><circle cx="66" cy="86" r="1.8" className="i-ink" />
      <circle cx="60" cy="92" r="1.8" className="i-ink" />
      </g>
    </Scene>
  ),
  // No visits yet: footprints lead toward a palm.
  footprints: () => (
    <Scene>
      <Palm x={92} y={100} s={0.8} />
      <g className="i-steps">
        <ellipse cx="18" cy="114" rx="2.4" ry="4" transform="rotate(-60 18 114)" />
        <ellipse cx="30" cy="108" rx="2.4" ry="4" transform="rotate(-60 30 108)" />
        <ellipse cx="42" cy="111" rx="2.2" ry="3.6" transform="rotate(-62 42 111)" />
        <ellipse cx="54" cy="105" rx="2.2" ry="3.6" transform="rotate(-62 54 105)" />
        <ellipse cx="66" cy="108" rx="2" ry="3.2" transform="rotate(-64 66 108)" />
      </g>
    </Scene>
  ),
  // Sign in for the Darb: the booklet with its rosette.
  darb: () => (
    <Scene>
      <g transform="rotate(-8 60 70)">
        <path d="M38 46h46v52H38z" className="i-page" />
        <path d="M36 44h44a4 4 0 0 1 4 4v48H40a4 4 0 0 1-4-4Z" className="i-book" />
        <g transform="translate(60 66)">
          <rect x="-11" y="-11" width="22" height="22" rx="3" className="i-brass" />
          <rect x="-11" y="-11" width="22" height="22" rx="3" transform="rotate(45)" className="i-brass" />
          <circle r="6" className="i-book" />
        </g>
        <path d="M48 88h24" className="i-gold-line" />
      </g>
    </Scene>
  ),
  // Quiet Majlis: cushions and coffee, waiting for the first guest.
  majlis: () => (
    <Scene front={<></>}>
      <path d="M0 92h120v28H0z" className="i-near" />
      <path d="M6 108l8-14h92l8 14Z" className="i-clay" />
      <path d="M14 106l5-9h82l5 9Z" className="i-rug" />
      <rect x="10" y="72" width="100" height="20" rx="8" className="i-cushion" />
      <path d="M14 80h92" className="i-cushion-line" />
      <rect x="6" y="78" width="16" height="18" rx="7" className="i-clay" />
      <rect x="98" y="78" width="16" height="18" rx="7" className="i-clay" />
      <Dallah x={22} y={36} s={0.66} />
      <Finjan x={78} y={101} />
      <Finjan x={91} y={101} />
    </Scene>
  ),
  // All clear: a camel asleep under the moon.
  done: () => (
    <Scene sun={[30, 28]}>
      <ellipse cx="44" cy="99" rx="7" ry="3" className="i-camel-dk" />
      <ellipse cx="82" cy="99" rx="7" ry="3" className="i-camel-dk" />
      <path d="M30 100c0-16 10-24 22-24 4-12 22-12 26 0 12 2 20 10 20 24Z" className="i-camel" />
      <path d="M36 94c-6-8-14-12-20-10-4 1-4 6 0 7l6 1c4 2 8 6 12 8Z" className="i-camel" />
      <path d="M17 87q2.5 2 5 0" className="i-ink-line" />
      <path d="M56 78c4-2 9-1 12 0 3-5 10-5 12 0l2 14H56Z" className="i-clay" />
      <path d="M56 86h26v3H56z" className="i-cream" />
      <path d="M18 66h5l-5 5h5M26 56h4l-4 4h4" className="i-zz" />
    </Scene>
  ),
  // A shop stall; with a code sign for check-ins.
  stall: () => <Stall />,
  scan: () => <Stall qr />,
  // Staff only: a carved wooden door in a mud wall.
  door: () => (
    <Scene ground="none">
      <path d="M0 40h120v80H0z" className="i-stone" />
      <path d="M0 40h120v6H0z" className="i-stone-dk" />
      <path d="M40 112V70a20 20 0 0 1 40 0v42Z" className="i-trunk" />
      <path d="M60 52v60" className="i-door-line" />
      <g className="i-brass">
        {[66, 78, 90, 102].flatMap((y) => [46, 54, 66, 74].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" />))}
      </g>
      <circle cx="64" cy="86" r="3" className="i-knock" />
      <path d="M0 112h120v8H0z" className="i-near" />
    </Scene>
  ),
} as const

function Stall({ qr = false }: { qr?: boolean }) {
  const pix = qr
    ? [[0, 0], [1, 0], [3, 0], [0, 1], [2, 1], [3, 1], [1, 2], [3, 2], [0, 3], [2, 3]].map(([c, r]) => <rect key={`${c}-${r}`} x={c * 3.5} y={r * 3.5} width="3.5" height="3.5" />)
    : null
  return (
    <Scene>
      <path d="M28 54v46M92 54v46" className="i-post" />
      <path d="M24 46h72l-2 10H26Z" className="i-cream" />
      <path d="M24 46h12l-1 10h-9zM48 46h12v10H48zM72 46h12l1 10H74z" className="i-clay" />
      <path d="M26 56a6 6 0 0 0 12 0 6 6 0 0 0 11 0 6 6 0 0 0 11 0 6 6 0 0 0 11 0 6 6 0 0 0 11 0 6 6 0 0 0 12 0Z" className="i-clay" />
      <path d="M30 80h60v20H30z" className="i-trunk" />
      <path d="M30 80h60v4H30z" className="i-trunk-dk" />
      <circle cx="40" cy="75" r="5" className="i-brass" />
      <path d="M50 80c0-8 12-8 12 0Z" className="i-basket" />
      <g className="i-dates"><circle cx="53" cy="75" r="1.8" /><circle cx="57" cy="74" r="1.8" /><circle cx="59" cy="76" r="1.8" /></g>
      <path d="M70 80v-9h10v9Z" className="i-jar" />
      {qr && (
        <g>
          <path d="M66 62v4M80 62v4" className="i-rope" />
          <path d="M62 66h22v18H62z" className="i-cream" transform="translate(0 -2)" />
          <g transform="translate(66 66)" className="i-ink">{pix}</g>
        </g>
      )}
    </Scene>
  )
}

export type EmptyKind = keyof typeof EMPTY

/** Illustration for an empty or waiting state. Replaces the icon-in-a-circle. */
export function EmptyArt({ kind, className = '' }: { kind: EmptyKind; className?: string }) {
  const Art = EMPTY[kind]
  return <Svg className={`ill-empty ${className}`}><Art /></Svg>
}
