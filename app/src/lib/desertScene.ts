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

// Same family of colours as --dune-*, --i-* and --sky in index.css.
const PALETTE = {
  light: {
    sand: '#e4b96f', sandLo: '#cf9d55', grass: '#4f9b6f', leaf: '#2f8a63', leafDk: '#174232', trunk: '#7a4f26',
    stone: '#e2c08a', stoneDk: '#b98d52', window: '#5e3a1a', sun: '#ffe7a3', glow: '#ffd678',
    fog: '#e6b968', amb: '#9fb39c', light: '#ffe2b0', glowA: 0.45, lit: false, stars: false,
  },
  dark: {
    sand: '#45563f', sandLo: '#36463a', grass: '#2f6a4d', leaf: '#23694b', leafDk: '#0f2c20', trunk: '#3b2a1c',
    stone: '#6b6248', stoneDk: '#4e4936', window: '#ffd27a', sun: '#eef2e6', glow: '#bedcff',
    fog: '#22301f', amb: '#4c6a68', light: '#c9dcff', glowA: 0.22, lit: true, stars: true,
  },
} as const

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
  h *= 1 - 0.8 * Math.max(flat(...OASIS, 60), flat(...FORT, 50))
  return h - 1.5
}

function terrain(m: Mesh, p: (typeof PALETTE)[Theme]) {
  const sand = rgb(p.sand), lo = rgb(p.sandLo), grass = rgb(p.grass)
  const COLS = 46, ROWS = 26
  const xs = Array.from({ length: COLS + 1 }, (_, i) => -72 + (144 * i) / COLS)
  // Rows are closer together near the camera, where detail shows.
  const zs = Array.from({ length: ROWS + 1 }, (_, i) => 10 - 110 * Math.pow(i / ROWS, 1.35))
  const pt = (x: number, z: number): V3 => [x, height(x, z), z]
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < COLS; i++) {
      const [x0, x1, z0, z1] = [xs[i], xs[i + 1], zs[j], zs[j + 1]]
      const a = pt(x0, z0), b = pt(x1, z0), c = pt(x1, z1), d = pt(x0, z1)
      for (const [k, t] of [[0, [a, b, c]], [1, [a, c, d]]] as [number, V3[]][]) {
        const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cz = (t[0][2] + t[1][2] + t[2][2]) / 3
        let col = mix(lo, sand, Math.min(1, Math.max(0, (t[0][1] + t[1][1] + t[2][1]) / 30 + 0.45)))
        col = shade(col, 0.96 + hash(i * 2 + k, j) * 0.08)
        const g = Math.hypot(cx - OASIS[0], cz - OASIS[1])
        if (g < 6.5) col = mix(grass, col, Math.max(0, (g - 3) / 3.5))
        m.tri(t[0], t[1], t[2], col)
      }
    }
  }
}

/** A date palm: a gently curved six-sided trunk and a crown of drooping leaves that sway. */
function palm(m: Mesh, p: (typeof PALETTE)[Theme], x: number, z: number, s: number, seed: number) {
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
function fort(m: Mesh, p: (typeof PALETTE)[Theme]) {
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
function sky(m: Mesh, p: (typeof PALETTE)[Theme]) {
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

function build(theme: Theme) {
  const p = PALETTE[theme]
  const solid = new Mesh()
  terrain(solid, p)
  fort(solid, p)
  const palms: [number, number, number][] = [
    [OASIS[0], OASIS[1], 1.15], [OASIS[0] + 3.2, OASIS[1] - 2.4, 1], [OASIS[0] - 2.6, OASIS[1] - 3.2, 1.05], [OASIS[0] + 1.2, OASIS[1] + 3, 0.8],
    [OASIS[0] + 5.5, OASIS[1] + 1, 0.9], [FORT[0] - 4.5, FORT[1] + 1.5, 0.9], [FORT[0] + 13.5, FORT[1] - 1, 0.8], [-34, -70, 1], [34, -66, 1],
  ]
  palms.forEach(([x, z, s], i) => palm(solid, p, x, z, s, hash(i, 9)))
  const glow = new Mesh()
  sky(glow, p)
  return { solid: new Float32Array(solid.d), glow: new Float32Array(glow.d), p }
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

const VS = `attribute vec3 p;attribute vec3 n;attribute vec4 c;attribute float s;
uniform mat4 m;uniform float t;uniform vec3 e;varying vec4 vc;varying vec3 vn;varying float vd;
void main(){vec3 q=p;q.x+=sin(t*1.3+p.x*.6+p.z*.3)*s;q.z+=cos(t*1.1+p.z*.5)*s*.6;q.y+=sin(t*1.7+p.x)*s*.3;
vc=c;vn=n;vd=distance(q,e);gl_Position=m*vec4(q,1.);}`
const FS = `precision mediump float;uniform vec3 L,A,C,F;uniform vec2 R;varying vec4 vc;varying vec3 vn;varying float vd;
void main(){vec3 k=vc.rgb;if(dot(vn,vn)>.01){float d=max(dot(normalize(vn),L),0.);d=mix(d,floor(d*4.+.5)/4.,.45);
k*=A+C*d;k=mix(k,F,smoothstep(R.x,R.y,vd)*.9);}gl_FragColor=vec4(k*vc.a,vc.a);}`

export type SceneVariant = 'hero' | 'card'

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
  const U = Object.fromEntries(['m', 't', 'e', 'L', 'A', 'C', 'F', 'R'].map((k) => [k, gl.getUniformLocation(prog, k)]))
  const attrs: [string, number, number][] = [['p', 3, 0], ['n', 3, 3], ['c', 4, 6], ['s', 1, 10]]
  const locs = attrs.map(([name]) => gl.getAttribLocation(prog, name))
  locs.forEach((l) => gl.enableVertexAttribArray(l))
  const solidBuf = gl.createBuffer(), glowBuf = gl.createBuffer()
  let counts = { solid: 0, glow: 0 }
  let pal: (typeof PALETTE)[Theme] = PALETTE.light

  const upload = () => {
    const g = build(getTheme())
    pal = g.p
    gl.bindBuffer(gl.ARRAY_BUFFER, solidBuf)
    gl.bufferData(gl.ARRAY_BUFFER, g.solid, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ARRAY_BUFFER, glowBuf)
    gl.bufferData(gl.ARRAY_BUFFER, g.glow, gl.STATIC_DRAW)
    counts = { solid: g.solid.length / STRIDE, glow: g.glow.length / STRIDE }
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
  const cam = variant === 'card'
    ? { eye: [8, 4.2, -4] as V3, target: [2, 8, -60] as V3, hfov: 56 }
    : { eye: [0, 4.6, 14] as V3, target: [2, 10, -60] as V3, hfov: 60 }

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
  const draw = (time: number) => {
    const t = still ? 0 : time / 1000
    px += (pointerX - px) * 0.05
    py += (pointerY - py) * 0.05
    const aspect = w / h
    const hf = (cam.hfov * Math.PI) / 180
    const fovy = Math.min(1.25, Math.max(0.62, 2 * Math.atan(Math.tan(hf / 2) / aspect)))
    const eye: V3 = [cam.eye[0] + Math.sin(t * 0.07) * 2.2 + px * 1.6, cam.eye[1] + Math.sin(t * 0.05) * 0.4 - py * 0.6, cam.eye[2]]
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
    bind(solidBuf)
    gl.drawArrays(gl.TRIANGLES, 0, counts.solid)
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
  // still: the visitor prefers reduced motion, so draw one frame and only redraw on resize or theme change.
  let visible = true, raf = 0, last = 0, frozen = still
  const slow: number[] = []
  const frameGap = coarse ? 1000 / 30 : 1000 / 60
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
    if (last && slow.length < 45) {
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
    canvas.removeEventListener('webglcontextlost', onLost)
  }
  return () => {
    stop()
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    canvas.remove()
  }
}
