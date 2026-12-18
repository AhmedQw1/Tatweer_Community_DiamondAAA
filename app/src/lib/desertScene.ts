/*
 * A small low-poly 3D Al Dhafra scene: rolling dunes with a tall Moreeb-style dune behind, a date-palm oasis,
 * a round mud-brick fort tower, and the sun (or the moon and stars in dark mode).
 *
 * Written straight on WebGL 1 with no 3D library and no model files: every shape is built from code at start-up,
 * so this whole module is a few kB. It is only ever loaded through a dynamic import (see Landscape3D.tsx),
 * and only on devices that pass the checks there. Colours follow the hero palette in index.css.
 */
import { getTheme, subscribeTheme, type Theme } from './theme'

type V3 = [number, number, number]
type RGBA = [number, number, number, number]

const rgb = (h: string, a = 1): RGBA => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255, a]

// Same family of colours as --dune-*, --i-* and --sky in index.css (and the redesign in styles/redesign.css).
const PALETTE = {
  light: {
    sand: '#eab872', sandLo: '#d0935a', grass: '#4f9b6f', leaf: '#2f8a63', leafDk: '#174232', trunk: '#7a4f26',
    stone: '#e9c48c', stoneDk: '#bf8d52', window: '#5e3a1a', sun: '#fff1c4', glow: '#ffc874',
    fog: '#f1bd7c', amb: '#a9a69a', light: '#ffe0ae', glowA: 0.5, lit: false, stars: false,
    camel: '#c48a4e', cloth: '#b8452c', tent: '#3a2a22', rug: '#9e2f22', cushion: '#2f6a52',
    rail: '#6b5a4a', train: '#e9ecee', trainDk: '#b9c0c6', stripe: '#b8452c', glass: '#26343c',
    fire: '#ff9a2e', flame: '#ffe08a', bird: '#4a3426', dust: '#fff1cf',
  },
  dark: {
    sand: '#8c8068', sandLo: '#5a5246', grass: '#2f6a4d', leaf: '#23694b', leafDk: '#0f2c20', trunk: '#3b2a1c',
    stone: '#6f6550', stoneDk: '#4e4936', window: '#ffd27a', sun: '#f2f4ea', glow: '#bedcff',
    fog: '#383a42', amb: '#5f7286', light: '#d4e2ff', glowA: 0.3, lit: true, stars: true,
    camel: '#6e5538', cloth: '#7d3020', tent: '#1a1512', rug: '#6a2419', cushion: '#1f4a3a',
    rail: '#3a3530', train: '#8f979e', trainDk: '#6a7279', stripe: '#8a3a26', glass: '#ffd890',
    fire: '#ff8a1e', flame: '#ffe08a', bird: '#0c1410', dust: '#cfe0ff',
  },
} as const
type Pal = (typeof PALETTE)[Theme]

/* ---------- Geometry ---------- */

const STRIDE = 11 // position 3, normal 3, colour 4, sway 1

/** sway: how far each corner moves in the wind. flat: unlit (glows). up: two-sided, normal turned toward the sky. */
type TriOpts = { sway?: V3; flat?: boolean; up?: boolean }

class Mesh {
  d: number[] = []
  tri(a: V3, b: V3, c: V3, col: RGBA, opts: TriOpts = {}) {
    let n: V3 = [0, 0, 0]
    if (!opts.flat) {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
      const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
      n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
      const l = Math.hypot(...n) || 1
      n = [n[0] / l, n[1] / l, n[2] / l]
      // Leaves are seen from both sides, so they always face up toward the light.
      if (opts.up && n[1] < 0) n = [-n[0], -n[1], -n[2]]
    }
    const s = opts.sway ?? [0, 0, 0]
    ;[a, b, c].forEach((p, i) => this.d.push(...p, ...n, ...col, s[i]))
  }
  quad(a: V3, b: V3, c: V3, d: V3, col: RGBA, opts?: TriOpts) {
    this.tri(a, b, c, col, opts)
    this.tri(a, c, d, col, opts)
  }
}

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}
const mix = (a: RGBA, b: RGBA, t: number): RGBA => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, 1]
const shade = (c: RGBA, k: number): RGBA => [c[0] * k, c[1] * k, c[2] * k, c[3]]

const OASIS: [number, number] = [9, -34]
const FORT: [number, number] = [-14, -48]

/** Dune height at a point: long diagonal ridges, a tall dune at the back, and flat ground at the oasis and the fort. */
function height(x: number, z: number) {
  let h = 2.4 * Math.pow((Math.sin(x * 0.085 + z * 0.06) + 1) / 2, 1.6) * 2
  h += 1.3 * Math.sin(x * 0.2 - z * 0.12 + 1.7) + 0.5 * Math.sin(x * 0.47 + z * 0.31)
  h += 15 * Math.exp(-((x + 34) ** 2) / 380 - ((z + 105) ** 2) / 220)
  h += Math.max(0, -z - 30) * 0.06
  const flat = (cx: number, cz: number, r: number) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / r)
  let f = Math.max(flat(...OASIS, 60), flat(...FORT, 50))
  for (const [cx, cz, r] of extraFlats) f = Math.max(f, flat(cx, cz, r))
  if (railZ !== null) f = Math.max(f, Math.exp(-((z - railZ) ** 2) / 30))
  h *= 1 - 0.85 * f
  return h - 1.5
}

/** Per-scene ground shaping: extra flat spots (the majlis camp) and a flat bed for the rail line. Set by build(). */
let extraFlats: [number, number, number][] = []
let railZ: number | null = null
const TENT: [number, number] = [3, -20]
const RAIL_Z = -20

/** The ground: a smooth-shaded mesh, normals and colours per vertex so the dunes read as soft sand, not facets. */
function terrain(m: Mesh, p: Pal) {
  const sand = rgb(p.sand), lo = rgb(p.sandLo), grass = rgb(p.grass)
  const COLS = 64, ROWS = 34
  const xs = Array.from({ length: COLS + 1 }, (_, i) => -72 + (144 * i) / COLS)
  // Rows are closer together near the camera, where detail shows.
  const zs = Array.from({ length: ROWS + 1 }, (_, i) => 20 - 120 * Math.pow(i / ROWS, 1.35))
  const vert = (x: number, z: number) => {
    const y = height(x, z), e = 0.35
    const dx = (height(x + e, z) - height(x - e, z)) / (2 * e), dz = (height(x, z + e) - height(x, z - e)) / (2 * e)
    const l = Math.hypot(dx, 1, dz)
    let col = mix(lo, sand, Math.min(1, Math.max(0, y / 10 + 0.45)))
    const g = Math.hypot(x - OASIS[0], z - OASIS[1])
    if (g < 6.5) col = mix(grass, col, Math.max(0, (g - 3) / 3.5))
    return [x, y, z, -dx / l, 1 / l, -dz / l, ...col, 0]
  }
  const grid = zs.map((z) => xs.map((x) => vert(x, z)))
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < COLS; i++) {
      const a = grid[j][i], b = grid[j][i + 1], c = grid[j + 1][i + 1], d = grid[j + 1][i]
      m.d.push(...a, ...b, ...c, ...a, ...c, ...d)
    }
  }
}

/** A date palm: a gently curved six-sided trunk and a crown of drooping leaves that sway. */
function palm(m: Mesh, p: Pal, x: number, z: number, s: number, seed: number) {
  const trunk = rgb(p.trunk), leaf = rgb(p.leaf), leafDk = rgb(p.leafDk)
  const y0 = height(x, z) - 0.2
  const H = 7 * s, SEG = 4, SIDES = 6
  const lean = (seed - 0.5) * 1.2 * s
  const ring = (k: number) => {
    const t = k / SEG
    const r = (0.34 - 0.12 * t) * s
    const cx = x + lean * t * t, cy = y0 + H * t
    return Array.from({ length: SIDES }, (_, i): V3 => {
      const a = (i / SIDES) * Math.PI * 2
      return [cx + Math.cos(a) * r, cy, z + Math.sin(a) * r]
    })
  }
  for (let k = 0; k < SEG; k++) {
    const r0 = ring(k), r1 = ring(k + 1)
    const col = k % 2 ? trunk : shade(trunk, 0.86)
    for (let i = 0; i < SIDES; i++) {
      const n = (i + 1) % SIDES
      m.quad(r0[i], r0[n], r1[n], r1[i], col, { sway: [0, 0, 0] })
    }
  }
  const top: V3 = [x + lean, y0 + H, z]
  const LEAVES = 9
  for (let l = 0; l < LEAVES; l++) {
    const a = (l / LEAVES) * Math.PI * 2 + seed * 3
    const dir: V3 = [Math.cos(a), 0, Math.sin(a)]
    const side: V3 = [-dir[2], 0, dir[0]]
    const len = (3.4 + hash(l, seed) * 0.8) * s
    const lift = (0.9 + hash(seed, l) * 0.6) * s
    const pts: V3[] = [0, 0.33, 0.66, 1].map((t) => [
      top[0] + dir[0] * len * t, top[1] + lift * Math.sin(Math.PI * t * 0.75) - 2.4 * s * t * t, top[2] + dir[2] * len * t,
    ])
    const w = [0.05, 0.55, 0.42, 0].map((v) => v * s)
    const sw = [0, 0.1, 0.22, 0.34].map((v) => v * s)
    const col = l % 2 ? leaf : leafDk
    for (let k = 0; k < 3; k++) {
      const A = pts[k], B = pts[k + 1]
      const a0: V3 = [A[0] + side[0] * w[k], A[1], A[2] + side[2] * w[k]]
      const a1: V3 = [A[0] - side[0] * w[k], A[1], A[2] - side[2] * w[k]]
      const b0: V3 = [B[0] + side[0] * w[k + 1], B[1], B[2] + side[2] * w[k + 1]]
      const b1: V3 = [B[0] - side[0] * w[k + 1], B[1], B[2] - side[2] * w[k + 1]]
      m.tri(a0, b0, B, col, { up: true, sway: [sw[k], sw[k + 1], sw[k + 1]] })
      m.tri(a1, B, b1, shade(col, 0.9), { up: true, sway: [sw[k], sw[k + 1], sw[k + 1]] })
      m.tri(a0, A, B, col, { up: true, sway: [sw[k], sw[k], sw[k + 1]] })
      m.tri(a1, A, B, shade(col, 0.9), { up: true, sway: [sw[k], sw[k], sw[k + 1]] })
    }
  }
}

/** An axis-aligned box (no bottom face). */
function box(m: Mesh, [x, y, z]: V3, [w, h, d]: V3, col: RGBA, side = col) {
  const X = x + w, Y = y + h, Z = z + d
  m.quad([x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z], col)
  m.quad([x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z], col)
  m.quad([x, y, z], [x, Y, z], [X, Y, z], [X, y, z], side)
  m.quad([x, y, z], [x, y, Z], [x, Y, Z], [x, Y, z], side)
  m.quad([X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z], side)
}

/** A Liwa-style fort: a round tapered tower with crenellations, a wall, and a small square tower. */
function fort(m: Mesh, p: Pal) {
  const stone = rgb(p.stone), dk = rgb(p.stoneDk), win = rgb(p.window)
  const winOpt = { flat: p.lit } // windows glow at night
  const [cx, cz] = FORT
  const y0 = height(cx, cz) - 0.6
  const SIDES = 14, H = 8, R0 = 2.6, R1 = 2.2
  const at = (i: number, r: number, y: number): V3 => {
    const a = (i / SIDES) * Math.PI * 2
    return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]
  }
  for (let i = 0; i < SIDES; i++) {
    m.quad(at(i, R0, y0), at(i + 1, R0, y0), at(i + 1, R1, y0 + H), at(i, R1, y0 + H), i % 2 ? stone : shade(stone, 0.97))
    m.tri([cx, y0 + H, cz], at(i, R1, y0 + H), at(i + 1, R1, y0 + H), dk)
    if (i % 2 === 0) {
      // Merlons along the rim.
      const a = at(i, R1, y0 + H), b = at(i + 1, R1, y0 + H)
      const r2 = R1 - 0.45
      const c = at(i + 1, r2, y0 + H), d = at(i, r2, y0 + H)
      const up = (v: V3): V3 => [v[0], v[1] + 0.8, v[2]]
      m.quad(a, b, up(b), up(a), stone)
      m.quad(up(a), up(b), up(c), up(d), stone)
      m.quad(d, c, up(c), up(d), dk)
      m.quad(a, d, up(d), up(a), dk)
      m.quad(b, c, up(c), up(b), dk)
    }
  }
  // Two slit windows facing the camera, and a band of wooden beam ends.
  for (const [i, y] of [[3.3, 3.2], [3.9, 5.4]] as [number, number][]) {
    const a = at(i, R0 - (R0 - R1) * (y / H) + 0.03, y0 + y)
    m.quad([a[0] - 0.18, a[1], a[2]], [a[0] + 0.18, a[1], a[2]], [a[0] + 0.18, a[1] + 1, a[2]], [a[0] - 0.18, a[1] + 1, a[2]], win, winOpt)
  }
  // Wall running right of the tower, with a door, and a smaller square tower at its end.
  box(m, [cx + 1.6, y0, cz - 0.9], [7.5, 4, 1.6], stone, shade(stone, 0.92))
  for (let k = 0; k < 7; k++) box(m, [cx + 2.2 + k * 1.05, y0 + 4, cz + 0.2], [0.5, 0.6, 0.5], stone, dk)
  m.quad([cx + 5, y0, cz + 0.72], [cx + 6.4, y0, cz + 0.72], [cx + 6.4, y0 + 2.5, cz + 0.72], [cx + 5, y0 + 2.5, cz + 0.72], win, winOpt)
  box(m, [cx + 8.6, y0, cz - 1.4], [2.6, 6, 2.6], stone, shade(stone, 0.9))
  for (const [dx, dz] of [[0, 0], [1.9, 0], [0, 1.9], [1.9, 1.9]]) box(m, [cx + 8.6 + dx, y0 + 6, cz - 1.4 + dz], [0.7, 0.7, 0.7], stone, dk)
}

/** Sun or moon with a soft glow, plus stars at night. Drawn unlit and blended. */
function sky(m: Mesh, p: Pal) {
  const c: V3 = [22, 14, -160]
  const sun = rgb(p.sun), glow = rgb(p.glow, p.glowA), clear = rgb(p.glow, 0)
  const N = 28
  const ring = (r: number, i: number, dz = 0): V3 => [c[0] + Math.cos((i / N) * Math.PI * 2) * r, c[1] + Math.sin((i / N) * Math.PI * 2) * r, c[2] + dz]
  for (let i = 0; i < N; i++) {
    // Glow first, from the disc edge outward, then the disc on top.
    const a = ring(7.5, i), b = ring(7.5, i + 1), A = ring(30, i), B = ring(30, i + 1)
    pushGrad(m, [a, b, B, A], [glow, glow, clear, clear])
  }
  for (let i = 0; i < N; i++) m.tri([c[0], c[1], c[2] + 0.5], ring(8, i, 0.5), ring(8, i + 1, 0.5), sun, { flat: true })
  if (!p.stars) return
  for (let i = 0; i < 70; i++) {
    const x = (hash(i, 1) - 0.5) * 520, y = 25 + hash(i, 2) * 140, z = -220
    const r = 0.35 + hash(i, 3) * 0.55
    m.quad([x - r, y, z], [x, y - r, z], [x + r, y, z], [x, y + r, z], [1, 1, 1, 0.45 + hash(i, 4) * 0.5], { flat: true })
  }
}

/** A quad with a colour per corner (used for the glow). */
function pushGrad(m: Mesh, [a, b, c, d]: V3[], [ca, cb, cc, cd]: RGBA[]) {
  for (const [p, col] of [[a, ca], [b, cb], [c, cc], [a, ca], [c, cc], [d, cd]] as [V3, RGBA][]) m.d.push(...p, 0, 0, 0, ...col, 0)
}

/* ---------- Moving pieces: each is its own small mesh, drawn at offsets computed every frame ---------- */

/** A camel facing +x, feet at the origin, with a sadu saddle cloth. */
function camel(m: Mesh, p: Pal) {
  const c = rgb(p.camel), dk = shade(c, 0.82), cloth = rgb(p.cloth)
  // Legs: the hoof end of each leg swings in the shader (sway 10 or 11, see VS). Camels pace, so the two legs on
  // one side move together and the far side is half a stride behind.
  for (const [x, z] of [[-0.65, -0.28], [-0.65, 0.12], [0.55, -0.28], [0.55, 0.12]]) {
    const from = m.d.length
    box(m, [x, 0, z], [0.18, 1.7, 0.16], dk)
    for (let i = from; i < m.d.length; i += STRIDE) if (m.d[i + 1] < 0.01) m.d[i + 10] = z < 0 ? 10 : 11
  }
  box(m, [-0.95, 1.6, -0.42], [1.9, 0.9, 0.84], c, dk)
  // Hump, a four-sided pyramid.
  const apex: V3 = [-0.1, 3.25, 0]
  const b: V3[] = [[-0.6, 2.5, -0.36], [0.4, 2.5, -0.36], [0.4, 2.5, 0.36], [-0.6, 2.5, 0.36]]
  for (let i = 0; i < 4; i++) m.tri(b[i], b[(i + 1) % 4], apex, i % 2 ? dk : c)
  box(m, [-0.75, 2.45, -0.44], [1.3, 0.14, 0.88], cloth, shade(cloth, 0.8))
  // Neck as a leaning box, then the head.
  m.quad([0.8, 1.9, -0.17], [1.1, 1.9, -0.17], [1.55, 3.0, -0.14], [1.3, 3.0, -0.14], dk)
  m.quad([0.8, 1.9, 0.17], [1.3, 3.0, 0.14], [1.55, 3.0, 0.14], [1.1, 1.9, 0.17], dk)
  m.quad([1.1, 1.9, -0.17], [1.1, 1.9, 0.17], [1.55, 3.0, 0.14], [1.55, 3.0, -0.14], c)
  m.quad([0.8, 1.9, -0.17], [1.3, 3.0, -0.14], [1.3, 3.0, 0.14], [0.8, 1.9, 0.17], c)
  box(m, [1.2, 2.9, -0.15], [0.7, 0.36, 0.3], c, dk)
}

/** A falcon seen from below: two wings whose tips flap (negative sway means flap in the shader). */
function falcon(m: Mesh, p: Pal) {
  const c = rgb(p.bird)
  m.tri([0.7, 0, 0], [-0.6, 0, 0.12], [-0.6, 0, -0.12], c, { flat: true })
  m.tri([0.25, 0, 0.1], [-0.2, 0, 0.1], [-0.15, 0.15, 1.5], c, { flat: true, sway: [0, 0, -0.55] })
  m.tri([0.25, 0, -0.1], [-0.15, 0.15, -1.5], [-0.2, 0, -0.1], c, { flat: true, sway: [0, -0.55, 0] })
  m.tri([-0.6, 0, 0], [-1.1, 0, 0.35], [-1.1, 0, -0.35], c, { flat: true })
}

/** An Etihad Rail style passenger train facing +x: a sloped-nose power car and four coaches. Origin at the rails. */
function train(m: Mesh, p: Pal) {
  const body = rgb(p.train), dk = rgb(p.trainDk), stripe = rgb(p.stripe), glass = rgb(p.glass)
  const lit = { flat: p.lit }
  const W = 1.5, H = 2.5, y = 0.55
  for (let k = 0; k < 5; k++) {
    const x0 = -k * 7.4 - 7
    box(m, [x0, y, -W], [7, H, W * 2], body, dk)
    box(m, [x0 + 0.05, y + 0.35, W - 0.02], [6.9, 0.22, 0.05], stripe)
    m.quad([x0 + 0.4, y + 1.2, W + 0.04], [x0 + 6.6, y + 1.2, W + 0.04], [x0 + 6.6, y + 2, W + 0.04], [x0 + 0.4, y + 2, W + 0.04], glass, lit)
    box(m, [x0 + 0.6, 0, -1], [1.2, y, 2], dk)
    box(m, [x0 + 5.2, 0, -1], [1.2, y, 2], dk)
  }
  // Nose: top slopes down to the front.
  const n0 = 0, n1 = 3.2
  m.quad([n0, y + H, -W], [n1, y + 1, -W * 0.8], [n1, y + 1, W * 0.8], [n0, y + H, W], body)
  m.quad([n0, y, W], [n1, y, W * 0.8], [n1, y + 1, W * 0.8], [n0, y + H, W], dk)
  m.quad([n0, y, -W], [n0, y + H, -W], [n1, y + 1, -W * 0.8], [n1, y, -W * 0.8], dk)
  m.quad([n1, y, -W * 0.8], [n1, y + 1, -W * 0.8], [n1, y + 1, W * 0.8], [n1, y, W * 0.8], stripe)
  m.quad([n0 + 0.3, y + H - 0.25, W - 0.05], [n1 - 0.6, y + 1.25, W * 0.8], [n1 - 0.6, y + 1.05, W * 0.8 + 0.05], [n0 + 0.3, y + 1.4, W + 0.04], glass, lit)
  box(m, [n0, y + 0.35, W - 0.02], [2.6, 0.22, 0.05], stripe)
}

/** The rail line: a raised ballast bed, sleepers and two steel rails along x at RAIL_Z. */
function railway(m: Mesh, p: Pal) {
  const steel = rgb(p.trainDk), bed = rgb(p.stoneDk), wood = rgb(p.rail)
  box(m, [-150, -1.2, RAIL_Z - 2.4], [300, 1.25, 4.8], bed, shade(bed, 0.85))
  for (let x = -110; x < 110; x += 1.6) box(m, [x, 0.05, RAIL_Z - 1.4], [0.5, 0.18, 2.8], wood)
  for (const dz of [-0.75, 0.65]) box(m, [-150, 0.23, RAIL_Z + dz], [300, 0.18, 0.1], steel)
}

/** A Bedouin majlis: a low goat-hair tent with a sadu band, rugs and cushions, a fire in front, and resting camels. */
function majlis(solid: Mesh, glow: Mesh, p: Pal) {
  const [cx, cz] = TENT
  const y0 = height(cx, cz) - 0.1
  const tent = rgb(p.tent), tentLt = shade(tent, 1.35), cloth = rgb(p.cloth), rug = rgb(p.rug), cush = rgb(p.cushion)
  const W = 6, D = 3.2, R = 3.4, E = 1.6
  const at = (x: number, y: number, z: number): V3 => [cx + x, y0 + y, cz + z]
  // Roof: two slopes from the ridge, then the back wall to the ground.
  solid.quad(at(-W, E, D), at(W, E, D), at(W, R, 0), at(-W, R, 0), tentLt, { up: true })
  solid.quad(at(-W, R, 0), at(W, R, 0), at(W, E, -D), at(-W, E, -D), tent, { up: true })
  solid.quad(at(-W, 0, -D), at(W, 0, -D), at(W, E, -D), at(-W, E, -D), tent)
  solid.quad(at(-W, 0.9, -D + 0.05), at(W, 0.9, -D + 0.05), at(W, 1.3, -D + 0.05), at(-W, 1.3, -D + 0.05), cloth)
  for (const x of [-W, -W / 3, W / 3, W]) box(solid, at(x - 0.08, 0, D - 0.1), [0.16, E, 0.16], rgb(p.trunk))
  solid.quad(at(-W + 0.4, 0.04, D - 0.4), at(W - 0.4, 0.04, D - 0.4), at(W - 0.4, 0.04, -D + 0.3), at(-W + 0.4, 0.04, -D + 0.3), rug)
  for (let k = 0; k < 6; k++) box(solid, at(-W + 0.8 + k * 1.85, 0, -D + 0.25), [1.5, 0.55, 0.7], k % 2 ? cush : cloth)
  // Fire: stones, logs and flickering flames, with a warm glow on the ground.
  const fx = cx + 1, fz = cz + D + 3.2, fy = height(fx, fz)
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2
    box(solid, [fx + Math.cos(a) * 0.9 - 0.2, fy - 0.1, fz + Math.sin(a) * 0.9 - 0.2], [0.4, 0.3, 0.4], rgb(p.stoneDk))
  }
  const flame = rgb(p.flame), fire = rgb(p.fire)
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3, r = 0.35, hgt = 1.2 + hash(i, 4) * 0.8
    const b0: V3 = [fx + Math.cos(a) * r, fy, fz + Math.sin(a) * r]
    const b1: V3 = [fx + Math.cos(a + 1.3) * r, fy, fz + Math.sin(a + 1.3) * r]
    glow.tri(b0, b1, [fx, fy + hgt, fz], i % 2 ? flame : fire, { flat: true, sway: [0, 0, -0.35] })
  }
  const warm = rgb(p.fire, 0.42), clear = rgb(p.fire, 0)
  for (let i = 0; i < 20; i++) {
    const ring = (r: number, k: number, yy: number): V3 => [fx + Math.cos((k / 20) * Math.PI * 2) * r, fy + yy, fz + Math.sin((k / 20) * Math.PI * 2) * r]
    pushGrad(glow, [ring(0.2, i, 0.9), ring(0.2, i + 1, 0.9), ring(5, i + 1, 1.2), ring(5, i, 1.2)], [warm, warm, clear, clear])
  }
  // Two camels resting by the tent.
  for (const [x, z, s] of [[cx + W + 3, cz + 1, 1], [cx - W - 3.5, cz + 2.5, -1]] as [number, number, number][]) {
    const c = rgb(p.camel), dk = shade(c, 0.82), y = height(x, z)
    box(solid, [x - 1, y, z - 0.45], [2, 1, 0.9], c, dk)
    box(solid, [x - 0.5, y + 1, z - 0.35], [0.9, 0.6, 0.7], c, dk)
    box(solid, [x + s * 1 - 0.15, y + 0.5, z - 0.12], [0.3, 1.5, 0.24], dk)
    box(solid, [x + s * 1.2 - 0.35, y + 1.9, z - 0.15], [0.7, 0.32, 0.3], c, dk)
  }
}

/** A ghaf tree: the hardy desert tree, a short trunk under a wide, soft, layered crown. */
function ghaf(m: Mesh, p: Pal, x: number, z: number, s: number) {
  const y0 = height(x, z) - 0.2
  const trunk = rgb(p.trunk), leaf = rgb(p.leaf), leafLt = shade(rgb(p.leaf), 1.25)
  for (const [dx, dz, lean] of [[0, 0, 0.6], [0.3, 0.2, -0.5]]) {
    m.quad([x + dx - 0.18 * s, y0, z + dz], [x + dx + 0.18 * s, y0, z + dz], [x + dx + lean * s + 0.1 * s, y0 + 2.6 * s, z + dz], [x + dx + lean * s - 0.1 * s, y0 + 2.6 * s, z + dz], trunk)
  }
  // Crown: a few flattened eight-sided domes, sharing one sway so the whole canopy breathes together.
  const blobs: [number, number, number, number][] = [[0, 3, 0, 2.6], [1.4, 2.7, 0.6, 1.8], [-1.3, 2.8, -0.4, 1.9], [0.3, 3.5, -0.5, 1.7]]
  blobs.forEach(([bx, by, bz, r], k) => {
    const cx = x + bx * s, cy = y0 + by * s, cz = z + bz * s, R = r * s, N = 8
    const top: V3 = [cx, cy + R * 0.55, cz], bot: V3 = [cx, cy - R * 0.25, cz]
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2
      const p0: V3 = [cx + Math.cos(a0) * R, cy, cz + Math.sin(a0) * R * 0.8]
      const p1: V3 = [cx + Math.cos(a1) * R, cy, cz + Math.sin(a1) * R * 0.8]
      const sw: V3 = [0.12, 0.12, 0.08]
      m.tri(p0, top, p1, k % 2 ? leafLt : leaf, { sway: sw, up: true })
      m.tri(p0, p1, bot, shade(leaf, 0.7), { sway: sw })
    }
  })
}

/** Tufts of desert grass, three blades each, that sway in the wind. */
function tufts(m: Mesh, p: Pal, n: number, zNear: number, zFar: number) {
  const g = shade(rgb(p.grass), 1.1), dry = rgb(p.sandLo)
  for (let i = 0; i < n; i++) {
    const x = (hash(i, 21) - 0.5) * 50, z = zNear - hash(i, 22) * (zNear - zFar)
    const y = height(x, z) - 0.05, h = 0.5 + hash(i, 23) * 0.6
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + hash(i, k), dx = Math.cos(a) * 0.25, dz = Math.sin(a) * 0.25
      m.tri([x - 0.06, y, z], [x + 0.06, y, z], [x + dx, y + h, z + dz], mix(g, dry, hash(i, k + 5) * 0.6), { up: true, sway: [0, 0, 0.18] })
    }
  }
}

/** Fine sand drifting in the light near the camera. */
function dust(m: Mesh, p: Pal) {
  for (let i = 0; i < 60; i++) {
    const x = (hash(i, 11) - 0.5) * 60, y = 1 + hash(i, 12) * 9, z = 4 - hash(i, 13) * 40
    const r = 0.05 + hash(i, 14) * 0.08, a = 0.25 + hash(i, 15) * 0.4
    const s = 0.8 + hash(i, 16) * 1.6
    m.quad([x - r, y, z], [x, y - r, z], [x + r, y, z], [x, y + r, z], rgb(p.dust, a), { flat: true, sway: [s, s, s] })
  }
}

type Part = { data: Float32Array; at: (t: number) => V3[] }

function build(theme: Theme, variant: SceneVariant) {
  const p = PALETTE[theme]
  extraFlats = variant === 'majlis' ? [[TENT[0], TENT[1], 160], [TENT[0] + 1, TENT[1] + 6, 60]] : []
  railZ = variant === 'rail' ? RAIL_Z : null
  const solid = new Mesh()
  const glow = new Mesh()
  terrain(solid, p)
  const ground = solid.d.length / STRIDE
  fort(solid, p)
  const palms: [number, number, number][] = [
    [OASIS[0], OASIS[1], 1.15], [OASIS[0] + 3.2, OASIS[1] - 2.4, 1], [OASIS[0] - 2.6, OASIS[1] - 3.2, 1.05], [OASIS[0] + 1.2, OASIS[1] + 3, 0.8],
    [OASIS[0] + 5.5, OASIS[1] + 1, 0.9], [FORT[0] - 4.5, FORT[1] + 1.5, 0.9], [FORT[0] + 13.5, FORT[1] - 1, 0.8], [-34, -70, 1], [34, -66, 1],
  ]
  if (variant === 'majlis') palms.push([TENT[0] - 10, TENT[1] - 4, 0.95], [TENT[0] + 12, TENT[1] - 6, 1.05])
  palms.forEach(([x, z, s], i) => palm(solid, p, x, z, s, hash(i, 9)))
  if (variant === 'rail') railway(solid, p)
  if (variant === 'hero' || variant === 'card') {
    ghaf(solid, p, 12, -16, 1.05)
    ghaf(solid, p, -22, -20, 0.9)
    tufts(solid, p, 40, 6, -22)
  }
  if (variant === 'majlis') majlis(solid, glow, p)
  sky(glow, p)
  if (variant === 'majlis') dust(glow, p)

  const parts: Part[] = []
  // A slow caravan crossing the dunes, each camel bobbing as it walks.
  if (variant === 'hero' || variant === 'card') {
    const c = new Mesh()
    camel(c, p)
    const z = variant === 'card' ? -34 : -11
    parts.push({
      data: new Float32Array(c.d),
      at: (t) => [0, 1, 2].map((k) => {
        // Intro: the caravan stands still in view, then sets off, speeding up over the first two seconds.
        const walked = t < 2 ? (t * t) / 4 : t - 1
        const x = ((walked * 1.4 + 47 - k * 4.2) % 110) - 55
        // The body rises twice per stride, in step with the legs (which follow the camel's x, so hooves don't slide much).
        return [x, height(x, z) - 0.15 + Math.abs(Math.sin(x * LEG_K)) * 0.1, z + k * 0.6] as V3
      }),
    })
  }
  // Falcons circling high over the oasis.
  if (variant !== 'rail') {
    const f = new Mesh()
    falcon(f, p)
    parts.push({
      data: new Float32Array(f.d),
      at: (t) => [0, 1].map((k) => {
        const a = t * (0.22 + k * 0.05) + k * 2.5
        return [OASIS[0] - 6 + Math.cos(a) * (14 + k * 5), 24 + k * 4 + Math.sin(a * 2) * 1.2, OASIS[1] - 25 + Math.sin(a) * 9] as V3
      }),
    })
  }
  if (variant === 'rail') {
    const tr = new Mesh()
    train(tr, p)
    // Intro: the train starts just off the left edge and glides into view. The loop is short, so once its last coach
    // has left on the right it comes round again from the left a few seconds later, and it only jumps back while hidden.
    parts.push({ data: new Float32Array(tr.d), at: (t) => [[((t * 6) % 100) - 34, 0, RAIL_Z] as V3] })
  }
  return { solid: new Float32Array(solid.d), ground, glow: new Float32Array(glow.d), parts, p }
}

/* ---------- Matrices (column-major) ---------- */

function perspective(fovy: number, aspect: number, near: number, far: number) {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far)
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]
}
function lookAt(e: V3, t: V3): number[] {
  const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
  const norm = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l] }
  const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const z = norm(sub(e, t)), x = norm(cross([0, 1, 0], z)), y = cross(z, x)
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]
}
function mul(a: number[], b: number[]) {
  const o = new Array<number>(16)
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]
  }
  return o
}

/* ---------- Shaders ---------- */

/** Stride frequency of the walking camels, per unit of distance travelled. Shared by the leg shader and the body bob. */
const LEG_K = 2.4

// Sway: below 0, a wing or flame flapping; 10 or 11, a camel's hoof swinging (and lifting as it steps forward),
// paced by the camel's own x so legs and travel stay in step; anything else, the wind.
const VS = `attribute vec3 p;attribute vec3 n;attribute vec4 c;attribute float s;
uniform mat4 m;uniform float t;uniform vec3 e,o;varying vec4 vc;varying vec3 vn,vw;varying float vd;
void main(){vec3 q=p;if(s<0.){q.y+=sin(t*9.+p.x*3.+o.x)*-s;}else if(s>9.5){float a=o.x*${LEG_K.toFixed(2)}+(s-10.)*3.1416;q.x+=sin(a)*.38;q.y+=max(0.,cos(a))*.16;}else{q.x+=sin(t*1.3+p.x*.6+p.z*.3)*s;q.z+=cos(t*1.1+p.z*.5)*s*.6;q.y+=sin(t*1.7+p.x)*s*.3;}
q+=o;vc=c;vn=n;vw=q;vd=distance(q,e);gl_Position=m*vec4(q,1.);}`
// Soft "wrap" lighting (no hard terminator), wind ripples on the sand that fade with distance, and aerial haze.
const FS = `precision mediump float;uniform vec3 L,A,C,F;uniform vec2 R;uniform float G;varying vec4 vc;varying vec3 vn,vw;varying float vd;
void main(){vec3 k=vc.rgb;if(dot(vn,vn)>.01){vec3 N=normalize(vn);
if(G>.5){float r=sin(vw.x*2.1+vw.z*1.3+sin(vw.z*.4+vw.x*.15)*3.);N=normalize(N+vec3(.16*r,0.,.1*r)*(1.-smoothstep(8.,50.,vd)));}
float w=clamp(dot(N,L)*.55+.45,0.,1.);k*=A+C*w*w*1.5;
k=mix(k,F,smoothstep(R.x,R.y,vd)*.92);}gl_FragColor=vec4(k*vc.a,vc.a);}`

/** hero: Home. card: the Darb pass. rail: Getting here, with a train. majlis: the Majlis, a camp with a fire. */
export type SceneVariant = 'hero' | 'card' | 'rail' | 'majlis'

/**
 * Mounts the scene in `host` and starts drawing. Calls onReady after the first frame, and onFail if WebGL is
 * missing or the context is lost. Returns a cleanup function that stops everything and frees the GPU memory.
 */
export function mountDesert(host: HTMLElement, { variant = 'hero', still = false, onReady, onFail }: { variant?: SceneVariant; still?: boolean; onReady: () => void; onFail: () => void }) {
  const canvas = document.createElement('canvas')
  host.appendChild(canvas)
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power', depth: true })
  if (!gl) {
    canvas.remove()
    onFail()
    return () => {}
  }

  const compile = (type: number, src: string) => {
    const sh = gl.createShader(type)!
    gl.shaderSource(sh, src)
    gl.compileShader(sh)
    return sh
  }
  const prog = gl.createProgram()!
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS))
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS))
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    canvas.remove()
    onFail()
    return () => {}
  }
  gl.useProgram(prog)
  const U = Object.fromEntries(['m', 't', 'e', 'o', 'L', 'A', 'C', 'F', 'R', 'G'].map((k) => [k, gl.getUniformLocation(prog, k)]))
  const attrs: [string, number, number][] = [['p', 3, 0], ['n', 3, 3], ['c', 4, 6], ['s', 1, 10]]
  const locs = attrs.map(([name]) => gl.getAttribLocation(prog, name))
  locs.forEach((l) => gl.enableVertexAttribArray(l))
  const solidBuf = gl.createBuffer(), glowBuf = gl.createBuffer()
  let counts = { solid: 0, ground: 0, glow: 0 }
  let pal: Pal = PALETTE.light
  let parts: { buf: WebGLBuffer | null; n: number; at: Part['at'] }[] = []

  const upload = () => {
    const g = build(getTheme(), variant)
    pal = g.p
    parts.forEach((pt) => gl.deleteBuffer(pt.buf))
    parts = g.parts.map((pt) => {
      const buf = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, buf)
      gl.bufferData(gl.ARRAY_BUFFER, pt.data, gl.STATIC_DRAW)
      return { buf, n: pt.data.length / STRIDE, at: pt.at }
    })
    gl.bindBuffer(gl.ARRAY_BUFFER, solidBuf)
    gl.bufferData(gl.ARRAY_BUFFER, g.solid, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ARRAY_BUFFER, glowBuf)
    gl.bufferData(gl.ARRAY_BUFFER, g.glow, gl.STATIC_DRAW)
    counts = { solid: g.solid.length / STRIDE, ground: g.ground, glow: g.glow.length / STRIDE }
  }
  const bind = (buf: WebGLBuffer | null) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    attrs.forEach(([, size, off], i) => gl.vertexAttribPointer(locs[i], size, gl.FLOAT, false, STRIDE * 4, off * 4))
  }
  upload()
  gl.enable(gl.DEPTH_TEST)
  gl.clearColor(0, 0, 0, 0)

  // Keep the pixel count modest: phones have dense screens but small GPUs.
  const coarse = matchMedia('(pointer: coarse)').matches
  const maxDpr = coarse ? 1.5 : 2
  let w = 0, h = 0
  const resize = () => {
    const r = host.getBoundingClientRect()
    let dpr = Math.min(devicePixelRatio || 1, maxDpr)
    if (r.width * r.height * dpr * dpr > 1.6e6) dpr = Math.sqrt(1.6e6 / (r.width * r.height))
    w = Math.max(1, Math.round(r.width * dpr))
    h = Math.max(1, Math.round(r.height * dpr))
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    dirty = true
  }

  // Camera framing per place it is used. A narrow screen widens the vertical view so the fort and palms stay in.
  const CAMS: Record<SceneVariant, { eye: V3; target: V3; hfov: number }> = {
    hero: { eye: [0, 4.4, 14], target: [2, 9, -60], hfov: 58 },
    card: { eye: [8, 4.2, -4], target: [2, 8, -60], hfov: 56 },
    rail: { eye: [-4, 5, 4], target: [4, 7, -60], hfov: 64 },
    majlis: { eye: [-3, 4.2, 4], target: [4, 2.2, -24], hfov: 62 },
  }
  const cam = CAMS[variant]

  // Home: scrolling down glides the camera forward over the dunes, as if walking into the scene.
  let scrollK = 0, sk = 0
  const onScroll = () => { scrollK = Math.min(1, scrollY / Math.max(1, innerHeight)) }
  if (variant === 'hero' && !still) window.addEventListener('scroll', onScroll, { passive: true })

  let pointerX = 0, pointerY = 0, px = 0, py = 0
  const onPointer = (e: PointerEvent) => {
    if (still) return
    if (e.pointerType !== 'mouse') return
    pointerX = (e.clientX / innerWidth) * 2 - 1
    pointerY = (e.clientY / innerHeight) * 2 - 1
  }
  window.addEventListener('pointermove', onPointer, { passive: true })

  let dirty = true
  let ready = false
  // Time counts from this scene's first frame, so each visit opens with the intro (caravan setting off, train arriving).
  let start = -1
  const draw = (time: number) => {
    if (start < 0) start = time
    const secs = (time - start) / 1000
    const t = still ? 0 : secs
    px += (pointerX - px) * 0.05
    py += (pointerY - py) * 0.05
    sk += (scrollK - sk) * 0.08
    const aspect = w / h
    const hf = (cam.hfov * Math.PI) / 180
    const fovy = Math.min(1.25, Math.max(0.62, 2 * Math.atan(Math.tan(hf / 2) / aspect)))
    const eye: V3 = [cam.eye[0] + Math.sin(t * 0.07) * 2.2 + px * 1.6, cam.eye[1] + Math.sin(t * 0.05) * 0.4 - py * 0.6 + sk * 2.5, cam.eye[2] - sk * 12]
    const mvp = mul(perspective(fovy, aspect, 0.5, 400), lookAt(eye, cam.target))
    gl.viewport(0, 0, w, h)
    // The glow pass leaves depth writes off, and clear() honours that mask, so turn them back on first.
    gl.depthMask(true)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.uniformMatrix4fv(U.m, false, mvp)
    gl.uniform1f(U.t, t)
    gl.uniform3fv(U.e, eye)
    const l = [-0.45, 0.78, 0.45], ll = Math.hypot(...l)
    gl.uniform3f(U.L, l[0] / ll, l[1] / ll, l[2] / ll)
    gl.uniform3fv(U.A, rgb(pal.amb).slice(0, 3))
    gl.uniform3fv(U.C, rgb(pal.light).slice(0, 3).map((v) => v * 0.42))
    gl.uniform3fv(U.F, rgb(pal.fog).slice(0, 3))
    gl.uniform2f(U.R, 30, 150)
    gl.disable(gl.BLEND)
    gl.depthMask(true)
    gl.uniform3f(U.o, 0, 0, 0)
    bind(solidBuf)
    gl.uniform1f(U.G, 1)
    gl.drawArrays(gl.TRIANGLES, 0, counts.ground)
    gl.uniform1f(U.G, 0)
    gl.drawArrays(gl.TRIANGLES, counts.ground, counts.solid - counts.ground)
    // Reduced motion keeps the camera put but lets the caravan, falcons and train move on a little slower, so the scene
    // never looks frozen. It plays the same intro from the start (caravan setting off, train arriving from the left).
    const tp = still ? secs * 0.8 : t
    for (const pt of parts) {
      bind(pt.buf)
      for (const o of pt.at(tp)) {
        gl.uniform3fv(U.o, o)
        gl.drawArrays(gl.TRIANGLES, 0, pt.n)
      }
    }
    gl.uniform3f(U.o, 0, 0, 0)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.depthMask(false)
    bind(glowBuf)
    gl.drawArrays(gl.TRIANGLES, 0, counts.glow)
    if (!ready) {
      ready = true
      onReady()
    }
  }

  // Draw only while on screen and the tab is visible; 30 fps on phones, and stop animating if the device struggles.
  // still: the visitor prefers reduced motion, so the camera holds still (see draw) and only the small figures move, at 30 fps.
  // frozen: the device struggled, so draw one frame and only redraw on resize or theme change.
  let visible = true, raf = 0, last = 0, frozen = false, warmUntil = 0
  const slow: number[] = []
  const frameGap = coarse || still ? 1000 / 30 : 1000 / 60
  const loop = (now: number) => {
    raf = 0
    if (!visible || document.hidden) return
    if (frozen) {
      if (dirty) draw(now)
      dirty = false
      return
    }
    raf = requestAnimationFrame(loop)
    if (now - last < frameGap - 2) return
    // Skip the first second: page load and lazy chunks make early frames slow on any device.
    if (!warmUntil) warmUntil = now + 1000
    if (last && now > warmUntil && slow.length < 45) {
      slow.push(now - last)
      if (slow.length === 45) {
        const sorted = [...slow].sort((a, b) => a - b)
        if (sorted[22] > 55) frozen = true
      }
    }
    last = now
    draw(now)
    dirty = false
  }
  const kick = () => {
    if (!raf && visible && !document.hidden) {
      last = 0
      raf = requestAnimationFrame(loop)
    }
  }

  const ro = new ResizeObserver(() => { resize(); kick() })
  ro.observe(host)
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; kick() })
  io.observe(host)
  const onVis = () => kick()
  document.addEventListener('visibilitychange', onVis)
  const unsubTheme = subscribeTheme(() => { upload(); dirty = true; kick() })
  const onLost = (e: Event) => {
    e.preventDefault()
    stop()
    onFail()
  }
  canvas.addEventListener('webglcontextlost', onLost)
  resize()
  kick()

  function stop() {
    cancelAnimationFrame(raf)
    raf = 0
    visible = false
    ro.disconnect()
    io.disconnect()
    unsubTheme()
    document.removeEventListener('visibilitychange', onVis)
    window.removeEventListener('pointermove', onPointer)
    window.removeEventListener('scroll', onScroll)
    canvas.removeEventListener('webglcontextlost', onLost)
  }
  return () => {
    stop()
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    canvas.remove()
  }
}
