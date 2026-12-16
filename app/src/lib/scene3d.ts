/*
 * The Al Dhafra 3D scenes, drawn with three.js.
 *
 * Everything is built from code at start-up (no model files to download): smooth dunes with a rippled sand
 * texture, date palms with leaflet fronds, a Liwa fort, ghaf trees, a walking camel caravan, falcons, the train,
 * and a majlis camp with a fire. Textures are painted on small canvases. Real-time shadows from a low sun give the
 * depth; the camera can be dragged (or tilted with the phone on Android) to look around.
 *
 * Only loaded through a dynamic import (Landscape3D.tsx), and only on devices that pass the checks there.
 * Budget: one lazily loaded chunk, no network requests after it, 30 fps on phones, and it drops shadows and
 * resolution, then stops animating, if the device struggles.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { getTheme, subscribeTheme, type Theme } from './theme'

/** hero: Home. card: the Darb pass. rail: Getting here, with a train. majlis: the Majlis, a camp with a fire. */
export type SceneVariant = 'hero' | 'card' | 'rail' | 'majlis'

type V2 = [number, number]

const OASIS: V2 = [9, -34]
const FORT: V2 = [-14, -48]
const TENT: V2 = [3, -20]
const RAIL_Z = -20

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}

/* ---------- Palettes ---------- */

const PAL = {
  light: {
    skyTop: '#3d7fb8', skyMid: '#8fbad3', horizon: '#f3c690', sun: '#fff1cf', sunGlow: '#ffb35c',
    sand: '#f4cf98', sandLo: '#d39a5e', grass: '#5d8f4f', leaf: '#3f7f3a', leafDk: '#2a5a2b', trunk: '#8a6038',
    plaster: '#e3c08e', camel: '#c3915b', cloth: '#b23a22', tent: '#3a2c24', stone: '#9b8466',
    hemiSky: '#cfe3ee', hemiGround: '#c48a50', hemi: 1.15, sunLight: '#ffd9a6', sunI: 3.2, exposure: 1.12,
    fog: '#f0cc9a', night: false, ghaf: '#6a9a4c',
  },
  dark: {
    skyTop: '#03060f', skyMid: '#0d1a33', horizon: '#2d3550', sun: '#f4f1e6', sunGlow: '#8fb0ff',
    sand: '#a8987a', sandLo: '#6b604e', grass: '#3d5c3a', leaf: '#2d5a33', leafDk: '#1b3a22', trunk: '#4a3524',
    plaster: '#8f8068', camel: '#7d6346', cloth: '#7a2b1c', tent: '#1d1714', stone: '#5a4f42',
    hemiSky: '#6f88c4', hemiGround: '#3a332a', hemi: 1.1, sunLight: '#b4c8ff', sunI: 2.2, exposure: 1.25,
    fog: '#2a3148', night: true, ghaf: '#3c6040',
  },
} as const
type Pal = (typeof PAL)[Theme]

/* ---------- Ground ---------- */

let extraFlats: [number, number, number][] = []
let railZ: number | null = null

/** Dune height: long diagonal ridges, a tall Moreeb-style dune at the back, flat ground at the oasis, fort and camp. */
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

/* ---------- Painted textures ---------- */

function canvasTex(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void, repeat: V2 = [1, 1], color = true) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(...repeat)
  t.anisotropy = 4
  if (color) t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Wind ripples in the sand, as a normal map. */
function rippleNormal() {
  const N = 256
  return canvasTex(N, N, (g) => {
    const img = g.createImageData(N, N)
    const hgt = (x: number, y: number) => {
      const u = (x / N) * Math.PI * 2, v = (y / N) * Math.PI * 2
      return Math.sin(u * 9 + Math.sin(v * 2) * 1.6 + Math.sin(v * 5 + u) * 0.4) + 0.25 * Math.sin(u * 23 + v * 7)
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = hgt(x + 1, y) - hgt(x - 1, y), dy = hgt(x, y + 1) - hgt(x, y - 1)
      const nx = -dx * 0.9, ny = -dy * 0.9, nz = 1, l = Math.hypot(nx, ny, nz)
      const i = (y * N + x) * 4
      img.data[i] = (nx / l * 0.5 + 0.5) * 255
      img.data[i + 1] = (ny / l * 0.5 + 0.5) * 255
      img.data[i + 2] = (nz / l * 0.5 + 0.5) * 255
      img.data[i + 3] = 255
    }
    g.putImageData(img, 0, 0)
  }, [70, 60], false)
}

/** Lime plaster for the fort: warm base with blotches and a few cracks. */
function plasterTex(base: string) {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = base
    g.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 260; i++) {
      const a = hash(i, 1) * 0.08
      g.fillStyle = hash(i, 2) > 0.5 ? `rgba(255,240,210,${a})` : `rgba(90,60,30,${a})`
      g.beginPath()
      g.arc(hash(i, 3) * 256, hash(i, 4) * 256, 4 + hash(i, 5) * 26, 0, 7)
      g.fill()
    }
    g.strokeStyle = 'rgba(80,55,30,0.18)'
    for (let i = 0; i < 6; i++) {
      g.beginPath()
      let x = hash(i, 7) * 256, y = hash(i, 8) * 256
      g.moveTo(x, y)
      for (let k = 0; k < 6; k++) g.lineTo((x += (hash(i, k) - 0.5) * 30), (y += hash(k, i) * 14))
      g.stroke()
    }
  }, [2, 2])
}

/** Sadu weave: black and red bands with white and gold diamonds. */
function saduTex(repeat: V2 = [1, 1]) {
  return canvasTex(128, 64, (g) => {
    g.fillStyle = '#1d1916'
    g.fillRect(0, 0, 128, 64)
    g.fillStyle = '#b23a22'
    g.fillRect(0, 10, 128, 44)
    for (let i = 0; i < 4; i++) {
      const cx = 16 + i * 32
      g.fillStyle = '#f2e4c4'
      g.beginPath(); g.moveTo(cx, 14); g.lineTo(cx + 14, 32); g.lineTo(cx, 50); g.lineTo(cx - 14, 32); g.fill()
      g.fillStyle = '#1d1916'
      g.beginPath(); g.moveTo(cx, 22); g.lineTo(cx + 7, 32); g.lineTo(cx, 42); g.lineTo(cx - 7, 32); g.fill()
      g.fillStyle = '#d9a441'
      g.fillRect(cx + 14, 30, 4, 4)
    }
    g.fillStyle = '#f2e4c4'
    g.fillRect(0, 4, 128, 2)
    g.fillRect(0, 58, 128, 2)
  }, repeat)
}

/** Bark of a date palm: overlapping frond bases. */
function barkTex(base: string) {
  return canvasTex(64, 128, (g) => {
    g.fillStyle = base
    g.fillRect(0, 0, 64, 128)
    for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) {
      const x = c * 16 + (r % 2) * 8, y = r * 16
      g.fillStyle = 'rgba(30,18,8,0.35)'
      g.beginPath(); g.moveTo(x, y + 14); g.lineTo(x + 8, y + 2); g.lineTo(x + 16, y + 14); g.closePath(); g.fill()
      g.fillStyle = 'rgba(255,220,170,0.12)'
      g.fillRect(x + 3, y + 9, 10, 2)
    }
  }, [1, 6])
}

/** A palm frond: a midrib with many narrow leaflets, colour and alpha in one texture. */
function frondTex(leaf: string, dk: string) {
  return canvasTex(128, 256, (g) => {
    g.clearRect(0, 0, 128, 256)
    g.lineCap = 'round'
    for (let i = 0; i < 46; i++) {
      const y = 8 + i * 5.3, len = 58 * Math.sin(Math.PI * Math.min(1, (y / 256) * 1.05)) + 6
      for (const s of [-1, 1]) {
        g.strokeStyle = i % 3 ? leaf : dk
        g.lineWidth = 3.2
        g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + s * len * 0.5, y + 4, 64 + s * len, y + 16); g.stroke()
      }
    }
    g.strokeStyle = '#6b5a2a'
    g.lineWidth = 3
    g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 256); g.stroke()
  })
}

/** A soft round dot for dust, stars and the glow of the fire. */
function dotTex() {
  return canvasTex(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    r.addColorStop(0, 'rgba(255,255,255,1)')
    r.addColorStop(0.4, 'rgba(255,255,255,0.5)')
    r.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = r
    g.fillRect(0, 0, 64, 64)
  })
}

/* ---------- Pieces ---------- */

type Ctx = { p: Pal; scene: THREE.Scene; tick: ((t: number) => void)[]; time: { value: number }; mobile: boolean }

/** Bends vertices with the wind, more toward the tip (uv.y), so palms and grass move. */
function windy(mat: THREE.Material, time: { value: number }, amount = 0.35) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      float k = uv.y * uv.y * ${amount.toFixed(2)};
      transformed.x += sin(uTime * 1.4 + position.x * 0.3 + position.z * 0.2) * k;
      transformed.z += cos(uTime * 1.1 + position.z * 0.3) * k * 0.6;
      transformed.y += sin(uTime * 1.9 + position.x) * k * 0.3;`,
    )
  }
  return mat
}

function sky(c: Ctx, sunDir: THREE.Vector3) {
  const { p } = c
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color(p.skyTop) }, mid: { value: new THREE.Color(p.skyMid) }, hor: { value: new THREE.Color(p.horizon) },
      sun: { value: new THREE.Color(p.sun) }, glow: { value: new THREE.Color(p.sunGlow) }, dir: { value: sunDir.clone().normalize() },
    },
    vertexShader: 'varying vec3 vd;void main(){vd=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 top,mid,hor,sun,glow,dir;varying vec3 vd;
      void main(){vec3 d=normalize(vd);float y=d.y;
      vec3 c=mix(hor,mid,smoothstep(-.02,.22,y));c=mix(c,top,smoothstep(.22,.85,y));
      float a=max(dot(d,dir),0.);
      c+=glow*(pow(a,6.)*.35+pow(a,60.)*.5);
      c=mix(c,sun,smoothstep(.9982,.9988,a));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  })
  const dome = new THREE.Mesh(new THREE.SphereGeometry(600, 48, 24), mat)
  dome.frustumCulled = false
  dome.renderOrder = -1
  c.scene.add(dome)
  if (p.night) {
    const n = 500, pos = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const a = hash(i, 1) * Math.PI * 2, y = 0.08 + hash(i, 2) * 0.9, r = Math.sqrt(1 - y * y)
      pos.set([Math.cos(a) * r * 500, y * 500, Math.sin(a) * r * 500], i * 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, map: dotTex(), transparent: true, depthWrite: false, fog: false, sizeAttenuation: false, color: '#ffffff' }))
    c.scene.add(stars)
  }
}

function ground(c: Ctx) {
  const { p, mobile } = c
  const W = 260, D = 240
  const geo = new THREE.PlaneGeometry(W, D, mobile ? 120 : 180, mobile ? 100 : 150)
  geo.rotateX(-Math.PI / 2)
  geo.translate(0, 0, 30 - D / 2)
  const pos = geo.attributes.position as THREE.BufferAttribute
  const col = new Float32Array(pos.count * 3)
  const sand = new THREE.Color(p.sand), lo = new THREE.Color(p.sandLo), grass = new THREE.Color(p.grass), tmp = new THREE.Color()
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = height(x, z)
    pos.setY(i, y)
    tmp.copy(lo).lerp(sand, Math.min(1, Math.max(0, y / 9 + 0.5)))
    const g = Math.hypot(x - OASIS[0], z - OASIS[1])
    if (g < 7) tmp.lerp(grass, 1 - Math.max(0, (g - 3) / 4))
    col.set([tmp.r, tmp.g, tmp.b], i * 3)
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  geo.computeVertexNormals()
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, normalMap: rippleNormal(), normalScale: new THREE.Vector2(0.22, 0.22) })
  const m = new THREE.Mesh(geo, mat)
  m.receiveShadow = true
  c.scene.add(m)
}

/** Date palms, merged into two meshes (trunks, fronds) so a whole grove is two draw calls. */
function palms(c: Ctx, list: [number, number, number][]) {
  const { p } = c
  const trunks: THREE.BufferGeometry[] = [], fronds: THREE.BufferGeometry[] = []
  list.forEach(([x, z, s], idx) => {
    const seed = hash(idx, 9), y0 = height(x, z) - 0.3, H = 7.5 * s
    const lean = (seed - 0.5) * 1.6 * s
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, y0, z), new THREE.Vector3(x + lean * 0.2, y0 + H * 0.4, z),
      new THREE.Vector3(x + lean * 0.6, y0 + H * 0.75, z + lean * 0.1), new THREE.Vector3(x + lean, y0 + H, z + lean * 0.15),
    ])
    const tube = new THREE.TubeGeometry(curve, 10, 0.32 * s, 8)
    // Taper: thinner toward the crown.
    const tp = tube.attributes.position as THREE.BufferAttribute, tuv = tube.attributes.uv as THREE.BufferAttribute
    for (let i = 0; i < tp.count; i++) {
      const t = tuv.getX(i), pt = curve.getPoint(t), k = 1 - 0.35 * t
      tp.setXYZ(i, pt.x + (tp.getX(i) - pt.x) * k, tp.getY(i), pt.z + (tp.getZ(i) - pt.z) * k)
    }
    tube.computeVertexNormals()
    trunks.push(tube)
    const top = curve.getPoint(1)
    const LEAVES = 13
    for (let l = 0; l < LEAVES; l++) {
      const a = (l / LEAVES) * Math.PI * 2 + seed * 4
      const up = l % 3 === 0 ? 1.4 : 0.6
      const len = (4 + hash(l, idx) * 1.2) * s, W = 1.25 * s, SEG = 9
      const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), side = new THREE.Vector3(-dir.z, 0, dir.x)
      const verts: number[] = [], uvs: number[] = [], idxs: number[] = []
      for (let k = 0; k <= SEG; k++) {
        const t = k / SEG
        const cpt = top.clone().addScaledVector(dir, len * t)
        cpt.y += up * s * Math.sin(Math.PI * t * 0.8) - 2.6 * s * t * t
        const w = W * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.04)), 0.7)
        const fold = 0.25 * w
        for (const sgn of [-1, 1]) {
          const v = cpt.clone().addScaledVector(side, sgn * w)
          v.y -= fold
          verts.push(v.x, v.y, v.z)
          uvs.push(sgn < 0 ? 0 : 1, t)
        }
        if (k < SEG) { const b = k * 2; idxs.push(b, b + 1, b + 2, b + 1, b + 3, b + 2) }
      }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3))
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
      g.setIndex(idxs)
      g.computeVertexNormals()
      fronds.push(g)
    }
  })
  const trunkMesh = new THREE.Mesh(mergeGeometries(trunks), new THREE.MeshStandardMaterial({ map: barkTex(p.trunk), roughness: 1 }))
  const leafMap = frondTex(p.leaf, p.leafDk)
  const frondMat = windy(new THREE.MeshStandardMaterial({ map: leafMap, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75 }), c.time, 0.55)
  const frondMesh = new THREE.Mesh(mergeGeometries(fronds), frondMat)
  frondMesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafMap, alphaTest: 0.45 })
  for (const m of [trunkMesh, frondMesh]) { m.castShadow = true; m.receiveShadow = true; c.scene.add(m) }
}

/** A Liwa fort: round tapered tower with merlons, a wall with a door, and a square tower. */
function fort(c: Ctx) {
  const { p } = c
  const [cx, cz] = FORT, y0 = height(cx, cz) - 0.6
  const mat = new THREE.MeshStandardMaterial({ map: plasterTex(p.plaster), roughness: 0.95 })
  const winMat = p.night
    ? new THREE.MeshStandardMaterial({ color: '#2a1a0c', emissive: '#ffb04a', emissiveIntensity: 2.2 })
    : new THREE.MeshStandardMaterial({ color: '#3a2412', roughness: 1 })
  const g = new THREE.Group()
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.7, 8.5, 28, 3), mat)
  tower.position.set(cx, y0 + 4.25, cz)
  g.add(tower)
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.75, 0.4), mat)
    m.position.set(cx + Math.cos(a) * 2.05, y0 + 8.8, cz + Math.sin(a) * 2.05)
    m.rotation.y = -a
    g.add(m)
  }
  for (const [dy, a] of [[3.4, 1.2], [5.6, 1.5]]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 1), winMat)
    const r = 2.7 - 0.5 * (dy / 8.5) + 0.02
    w.position.set(cx + Math.cos(a) * r, y0 + dy, cz + Math.sin(a) * r)
    w.lookAt(cx + Math.cos(a) * 10, y0 + dy, cz + Math.sin(a) * 10)
    g.add(w)
  }
  const wall = new THREE.Mesh(new THREE.BoxGeometry(8, 4.2, 1.5), mat)
  wall.position.set(cx + 5.6, y0 + 2.1, cz)
  g.add(wall)
  for (let k = 0; k < 7; k++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.5), mat)
    m.position.set(cx + 2.3 + k * 1.1, y0 + 4.5, cz + 0.5)
    g.add(m)
  }
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.4), winMat)
  door.position.set(cx + 6, y0 + 1.2, cz + 0.76)
  g.add(door)
  const sq = new THREE.Mesh(new THREE.BoxGeometry(2.8, 6.2, 2.8), mat)
  sq.position.set(cx + 10, y0 + 3.1, cz)
  g.add(sq)
  g.traverse((o) => { o.castShadow = true; o.receiveShadow = true })
  c.scene.add(g)
}

/** Ghaf: a short twisting trunk and a soft, wide crown made of lumpy spheres. */
function ghaf(c: Ctx, x: number, z: number, s: number) {
  const { p } = c
  const y0 = height(x, z) - 0.2
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(x, y0, z), new THREE.Vector3(x + 0.4 * s, y0 + 1.6 * s, z), new THREE.Vector3(x - 0.2 * s, y0 + 3 * s, z + 0.3)])
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 6, 0.28 * s, 6), new THREE.MeshStandardMaterial({ color: p.trunk, roughness: 1 }))
  const parts: THREE.BufferGeometry[] = []
  const blobs: [number, number, number, number][] = [[0, 3.3, 0, 2.2], [1.6, 3, 0.4, 1.6], [-1.5, 3.1, -0.3, 1.7], [0.3, 3.9, -0.4, 1.5], [-0.6, 3.6, 1, 1.4]]
  blobs.forEach(([bx, by, bz, r], k) => {
    const g = new THREE.IcosahedronGeometry(r * s, 3)
    const ps = g.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < ps.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(ps, i)
      const n = 1 + 0.18 * Math.sin(v.x * 3 + k) * Math.sin(v.y * 4) * Math.sin(v.z * 3.5)
      v.multiplyScalar(n)
      v.y *= 0.6
      ps.setXYZ(i, v.x, v.y, v.z)
    }
    g.translate(x + bx * s, y0 + by * s, z + bz * s)
    parts.push(g)
  })
  const crownGeo = mergeGeometries(parts)
  crownGeo.computeVertexNormals()
  const crown = new THREE.Mesh(crownGeo, new THREE.MeshStandardMaterial({ color: p.ghaf, roughness: 0.9 }))
  for (const m of [trunk, crown]) { m.castShadow = true; m.receiveShadow = true; c.scene.add(m) }
}

/** Grass tufts, one instanced mesh. */
function tufts(c: Ctx, n: number, zNear: number, zFar: number, spread = 70) {
  const blades: THREE.BufferGeometry[] = []
  for (let k = 0; k < 5; k++) {
    const b = new THREE.PlaneGeometry(0.12, 1, 1, 3)
    b.translate(0, 0.5, 0)
    const ps = b.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < ps.count; i++) ps.setX(i, ps.getX(i) * (1 - ps.getY(i)) + ps.getY(i) ** 2 * 0.25)
    b.rotateY(k * 1.25)
    b.rotateZ((k - 2) * 0.18)
    blades.push(b)
  }
  const geo = mergeGeometries(blades)
  const mat = windy(new THREE.MeshStandardMaterial({ color: new THREE.Color(c.p.grass).lerp(new THREE.Color(c.p.sandLo), 0.25), side: THREE.DoubleSide, roughness: 1 }), c.time, 0.35)
  const mesh = new THREE.InstancedMesh(geo, mat, n)
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3()
  for (let i = 0; i < n; i++) {
    const x = (hash(i, 21) - 0.5) * spread, z = zNear - hash(i, 22) * (zNear - zFar), s = 0.6 + hash(i, 23) * 0.9
    q.setFromEuler(new THREE.Euler(0, hash(i, 24) * 6, 0))
    m4.compose(new THREE.Vector3(x, height(x, z) - 0.05, z), q, sc.set(s, s, s))
    mesh.setMatrixAt(i, m4)
  }
  mesh.castShadow = true
  mesh.receiveShadow = true
  c.scene.add(mesh)
}

/** A camel facing +x with jointed legs; returns a function that moves it along for a given time. */
function camel(c: Ctx, saddle: THREE.Texture) {
  const mat = new THREE.MeshStandardMaterial({ color: c.p.camel, roughness: 0.85 })
  const dk = new THREE.MeshStandardMaterial({ color: new THREE.Color(c.p.camel).multiplyScalar(0.75), roughness: 0.9 })
  const g = new THREE.Group()
  const sphere = (r: number, sx: number, sy: number, sz: number, x: number, y: number, m = mat) => {
    const o = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), m)
    o.scale.set(sx, sy, sz)
    o.position.set(x, y, 0)
    g.add(o)
    return o
  }
  sphere(1, 1.15, 0.55, 0.48, 0, 2.15)
  sphere(0.7, 0.85, 0.75, 0.6, -0.1, 2.6)
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.3, 6, 10), mat)
  neck.position.set(1.25, 2.75, 0)
  neck.rotation.z = -0.75
  g.add(neck)
  sphere(0.3, 1.5, 0.8, 0.75, 1.85, 3.3)
  sphere(0.18, 1.2, 0.8, 0.9, 2.2, 3.2, dk)
  const blanket = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.16, 1.05, 2, 0.06), new THREE.MeshStandardMaterial({ map: saddle, roughness: 0.9 }))
  blanket.position.set(-0.15, 2.85, 0)
  g.add(blanket)
  const legs: THREE.Group[] = []
  for (const [x, z, ph] of [[0.75, 0.25, 0], [0.75, -0.25, Math.PI], [-0.8, 0.25, Math.PI], [-0.8, -0.25, 0]] as [number, number, number][]) {
    const hip = new THREE.Group()
    hip.position.set(x, 2, z)
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 1, 4, 8), mat)
    upper.position.y = -0.6
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.8, 4, 8), dk)
    lower.position.y = -1.55
    hip.add(upper, lower)
    hip.userData.ph = ph
    g.add(hip)
    legs.push(hip)
  }
  g.traverse((o) => { o.castShadow = true })
  c.scene.add(g)
  return (x: number, z: number, t: number, walking: boolean) => {
    g.position.set(x, height(x, z) - 0.1, z)
    const k = walking ? 1 : 0
    g.position.y += Math.abs(Math.sin(t * 2.4)) * 0.08 * k
    for (const l of legs) l.rotation.z = Math.sin(t * 2.4 + l.userData.ph) * 0.38 * k
    neck.rotation.z = -0.75 + Math.sin(t * 2.4) * 0.05 * k
  }
}

function falcon(c: Ctx) {
  const mat = new THREE.MeshStandardMaterial({ color: c.p.night ? '#151515' : '#4a3426', side: THREE.DoubleSide, roughness: 1 })
  const g = new THREE.Group()
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.2, 6), mat)
  body.rotation.z = -Math.PI / 2
  g.add(body)
  const wingShape = new THREE.Shape([new THREE.Vector2(0.25, 0), new THREE.Vector2(-0.25, 0), new THREE.Vector2(-0.35, 1.5), new THREE.Vector2(0.1, 1.1)])
  const wg = new THREE.ShapeGeometry(wingShape)
  wg.rotateX(Math.PI / 2)
  const w1 = new THREE.Mesh(wg, mat), w2 = new THREE.Mesh(wg, mat)
  w2.scale.z = -1
  g.add(w1, w2)
  c.scene.add(g)
  return (pos: THREE.Vector3, heading: number, t: number) => {
    g.position.copy(pos)
    g.rotation.y = heading
    const f = Math.sin(t * 6) * 0.35
    w1.rotation.x = f
    w2.rotation.x = -f
  }
}

function dust(c: Ctx, n: number, box: [number, number, number, number, number, number], color: string, size: number) {
  const [x0, x1, y0, y1, z0, z1] = box
  const pos = new Float32Array(n * 3), seed = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    pos.set([x0 + hash(i, 31) * (x1 - x0), y0 + hash(i, 32) * (y1 - y0), z0 + hash(i, 33) * (z1 - z0)], i * 3)
    seed[i] = hash(i, 34) * 10
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos.slice(), 3))
  const mat = new THREE.PointsMaterial({ size, map: dotTex(), color, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })
  const pts = new THREE.Points(geo, mat)
  c.scene.add(pts)
  const attr = geo.attributes.position as THREE.BufferAttribute
  c.tick.push((t) => {
    for (let i = 0; i < n; i++) {
      const s = seed[i]
      let x = pos[i * 3] + ((t * 1.6 + s * 7) % (x1 - x0))
      if (x > x1) x -= x1 - x0
      attr.setXYZ(i, x, pos[i * 3 + 1] + Math.sin(t * 0.8 + s) * 0.6, pos[i * 3 + 2] + Math.cos(t * 0.6 + s) * 0.6)
    }
    attr.needsUpdate = true
  })
}

/** The rail line and an Etihad Rail style train that runs along it. */
function rail(c: Ctx) {
  const { p } = c
  const bed = new THREE.Mesh(new THREE.BoxGeometry(300, 1.3, 5), new THREE.MeshStandardMaterial({ map: plasterTex('#9d8a70'), roughness: 1 }))
  bed.position.set(0, -0.6, RAIL_Z)
  bed.receiveShadow = true
  c.scene.add(bed)
  const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.18, 2.8), new THREE.MeshStandardMaterial({ color: '#5a4a3c', roughness: 1 }), 140)
  const m4 = new THREE.Matrix4()
  for (let i = 0; i < 140; i++) sleepers.setMatrixAt(i, m4.makeTranslation(-112 + i * 1.6, 0.12, RAIL_Z))
  sleepers.receiveShadow = true
  c.scene.add(sleepers)
  const steel = new THREE.MeshStandardMaterial({ color: '#c9ccd0', metalness: 0.8, roughness: 0.35 })
  for (const dz of [-0.72, 0.72]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(300, 0.16, 0.1), steel)
    r.position.set(0, 0.3, RAIL_Z + dz)
    c.scene.add(r)
  }
  const side = canvasTex(256, 64, (g) => {
    g.fillStyle = '#eef1f3'; g.fillRect(0, 0, 256, 64)
    g.fillStyle = p.night ? '#ffd890' : '#24323b'; g.fillRect(10, 14, 236, 18)
    g.fillStyle = '#b23a22'; g.fillRect(0, 44, 256, 6)
    g.fillStyle = '#9aa3aa'; g.fillRect(0, 58, 256, 6)
  })
  const body = new THREE.MeshStandardMaterial({ color: '#ffffff', map: side, roughness: 0.35, metalness: 0.2, emissive: p.night ? '#ffcf80' : '#000000', emissiveMap: p.night ? side : null, emissiveIntensity: p.night ? 0.35 : 0 })
  const train = new THREE.Group()
  for (let k = 0; k < 5; k++) {
    const car = new THREE.Mesh(new RoundedBoxGeometry(7, 2.6, 3, 3, 0.45), body)
    car.position.set(-k * 7.4 - 3.5, 1.9, 0)
    train.add(car)
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshStandardMaterial({ color: '#eef1f3', roughness: 0.3, metalness: 0.2 }))
  nose.scale.set(2.6, 1.25, 1.48)
  nose.position.set(0, 1.85, 0)
  train.add(nose)
  const glass = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#1f2c34', roughness: 0.1, metalness: 0.6 }))
  glass.scale.set(1.6, 0.6, 1.2)
  glass.position.set(0.9, 2.25, 0)
  train.add(glass)
  train.traverse((o) => { o.castShadow = true })
  train.position.z = RAIL_Z
  c.scene.add(train)
  c.tick.push((t) => { train.position.x = ((t * 5 + 25) % 150) - 60 })
}

/** A majlis camp: a sagging goat-hair tent with a sadu back wall, rugs, cushions, and a fire that lights the sand. */
function majlis(c: Ctx) {
  const { p } = c
  const [cx, cz] = TENT, y0 = height(cx, cz) - 0.1
  const W = 12, D = 7
  const roof = new THREE.PlaneGeometry(W, D, 30, 14)
  roof.rotateX(-Math.PI / 2)
  const rp = roof.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < rp.count; i++) {
    const x = rp.getX(i), z = rp.getZ(i)
    const ridge = 3.4 - Math.abs(z) * 0.5
    const sag = 0.35 * Math.pow(Math.sin(((x + W / 2) / (W / 3)) * Math.PI), 2)
    rp.setY(i, ridge - sag)
  }
  roof.computeVertexNormals()
  roof.translate(cx, y0, cz)
  const woven = canvasTex(64, 64, (g) => {
    g.fillStyle = p.tent; g.fillRect(0, 0, 64, 64)
    for (let i = 0; i < 64; i += 4) { g.fillStyle = i % 8 ? 'rgba(255,240,220,0.05)' : 'rgba(0,0,0,0.25)'; g.fillRect(i, 0, 2, 64) }
  }, [6, 3])
  const roofMesh = new THREE.Mesh(roof, new THREE.MeshStandardMaterial({ map: woven, side: THREE.DoubleSide, roughness: 1 }))
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, 1.8), new THREE.MeshStandardMaterial({ map: saduTex([6, 1]), roughness: 1 }))
  back.position.set(cx, y0 + 0.9, cz - D / 2 + 0.1)
  const poleMat = new THREE.MeshStandardMaterial({ color: p.trunk, roughness: 1 })
  const g = new THREE.Group()
  g.add(roofMesh, back)
  for (const x of [-W / 2, -W / 6, W / 6, W / 2]) for (const z of [-D / 2 + 0.2, D / 2 - 0.2]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.9, 6), poleMat)
    pole.position.set(cx + x * 0.97, y0 + 0.95, cz + z)
    g.add(pole)
  }
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(W - 1.5, D - 1.5), new THREE.MeshStandardMaterial({ map: saduTex([4, 2]), roughness: 1 }))
  rug.rotation.x = -Math.PI / 2
  rug.position.set(cx, y0 + 0.04, cz)
  g.add(rug)
  const cushionMats = [new THREE.MeshStandardMaterial({ color: '#2f6a52', roughness: 0.9 }), new THREE.MeshStandardMaterial({ map: saduTex([1, 1]), roughness: 0.9 })]
  for (let k = 0; k < 6; k++) {
    const cu = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.6, 0.8, 2, 0.18), cushionMats[k % 2])
    cu.position.set(cx - W / 2 + 1.3 + k * 1.85, y0 + 0.3, cz - D / 2 + 0.7)
    g.add(cu)
  }
  g.traverse((o) => { o.castShadow = true; o.receiveShadow = true })
  c.scene.add(g)

  // Fire.
  const fx = cx + 1, fz = cz + D / 2 + 3, fy = height(fx, fz)
  const stoneMat = new THREE.MeshStandardMaterial({ color: p.stone, roughness: 1 })
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28), stoneMat)
    st.position.set(fx + Math.cos(a) * 0.9, fy + 0.1, fz + Math.sin(a) * 0.9)
    st.receiveShadow = true
    c.scene.add(st)
  }
  for (const a of [0.3, 1.9, 3.6]) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.4, 6), poleMat)
    log.position.set(fx, fy + 0.25, fz)
    log.rotation.set(0.5, a, Math.PI / 2 - 0.4)
    c.scene.add(log)
  }
  const flameTex = dotTex()
  const flames: THREE.Sprite[] = []
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, color: i % 2 ? '#ffb347' : '#ff7a1a', blending: THREE.AdditiveBlending, depthWrite: false }))
    s.position.set(fx + (hash(i, 1) - 0.5) * 0.4, fy + 0.7, fz + (hash(i, 2) - 0.5) * 0.4)
    c.scene.add(s)
    flames.push(s)
  }
  const light = new THREE.PointLight('#ff9a3c', p.night ? 40 : 14, 18, 1.6)
  light.position.set(fx, fy + 1.4, fz)
  c.scene.add(light)
  dust(c, 40, [fx - 0.5, fx + 0.5, fy + 0.5, fy + 5, fz - 0.5, fz + 0.5], '#ffb050', 0.18)
  c.tick.push((t) => {
    flames.forEach((s, i) => {
      const k = 1 + 0.25 * Math.sin(t * 13 + i * 2) + 0.15 * Math.sin(t * 23 + i)
      s.scale.set(0.9 * k, 1.8 * k, 1)
      s.position.y = fy + 0.8 + 0.1 * Math.sin(t * 9 + i)
    })
    light.intensity = (p.night ? 40 : 14) * (0.85 + 0.15 * Math.sin(t * 17) * Math.sin(t * 7))
  })
  // Two camels resting by the tent.
  return [[cx + W / 2 + 3, cz + 1, 0], [cx - W / 2 - 3.5, cz + 2.5, Math.PI]] as [number, number, number][]
}

/* ---------- Build a scene ---------- */

const CAMS: Record<SceneVariant, { eye: THREE.Vector3Tuple; target: THREE.Vector3Tuple; fov: number }> = {
  hero: { eye: [0, 4.6, 16], target: [1, 5, -40], fov: 50 },
  card: { eye: [8, 4.4, -2], target: [-2, 5, -50], fov: 50 },
  rail: { eye: [-4, 5.5, 6], target: [3, 3, -40], fov: 52 },
  majlis: { eye: [-4, 4.6, 6], target: [4, 1.6, -22], fov: 52 },
}

function build(scene: THREE.Scene, theme: Theme, variant: SceneVariant, mobile: boolean) {
  const p = PAL[theme]
  const c: Ctx = { p, scene, tick: [], time: { value: 0 }, mobile }
  extraFlats = variant === 'majlis' ? [[TENT[0], TENT[1], 160], [TENT[0] + 1, TENT[1] + 7, 60]] : []
  railZ = variant === 'rail' ? RAIL_Z : null
  scene.fog = new THREE.Fog(p.fog, 70, 260)

  // A low sun (or moon) off to one side, so the dunes throw long shadows toward the camera.
  const sunDir = new THREE.Vector3(0.32, 0.2, -1).normalize()
  sky(c, sunDir)
  scene.add(new THREE.HemisphereLight(p.hemiSky, p.hemiGround, p.hemi))
  const sun = new THREE.DirectionalLight(p.sunLight, p.sunI)
  sun.position.copy(sunDir).multiplyScalar(120)
  sun.castShadow = true
  sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048)
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 300 })
  sun.shadow.bias = -0.0005
  sun.shadow.normalBias = 0.04
  sun.target.position.set(0, 0, -30)
  scene.add(sun, sun.target)

  ground(c)
  fort(c)
  const grove: [number, number, number][] = [
    [OASIS[0], OASIS[1], 1.15], [OASIS[0] + 3.2, OASIS[1] - 2.4, 1], [OASIS[0] - 2.6, OASIS[1] - 3.2, 1.05], [OASIS[0] + 1.2, OASIS[1] + 3, 0.8],
    [OASIS[0] + 5.5, OASIS[1] + 1, 0.9], [OASIS[0] - 5, OASIS[1] + 2, 0.85], [FORT[0] - 4.5, FORT[1] + 1.5, 0.9], [FORT[0] + 13.5, FORT[1] - 1, 0.8],
    [-34, -70, 1], [34, -66, 1], [24, -40, 0.9],
  ]
  if (variant === 'majlis') grove.push([TENT[0] - 10, TENT[1] - 4, 0.95], [TENT[0] + 12, TENT[1] - 6, 1.05])
  palms(c, grove)
  if (variant !== 'majlis') ghaf(c, 13, -15, 1.05)
  ghaf(c, -22, -22, 0.9)
  tufts(c, mobile ? 90 : 160, 14, -30)
  if (variant === 'rail') rail(c)

  const saddle = saduTex()
  const resting = variant === 'majlis' ? majlis(c) : []
  for (const [x, z, rot] of resting) {
    const move = camel(c, saddle)
    move(x, z, 0, false)
    const o = scene.children[scene.children.length - 1]
    o.rotation.y = rot
    o.scale.y = 0.62 // folded legs: a lower, resting camel
  }
  if (variant === 'hero' || variant === 'card') {
    const z = variant === 'card' ? -30 : -8
    const walkers = [0, 1, 2].map(() => camel(c, saddle))
    c.tick.push((t) => walkers.forEach((w, k) => {
      const x = ((t * 1.3 + 50 - k * 4.4) % 120) - 60
      w(x, z + k * 0.7, t + k * 0.7, true)
    }))
  }
  if (variant !== 'rail') {
    const birds = [falcon(c), falcon(c)]
    c.tick.push((t) => birds.forEach((b, k) => {
      const a = t * (0.2 + k * 0.05) + k * 2.5, r = 16 + k * 5
      b(new THREE.Vector3(OASIS[0] - 6 + Math.cos(a) * r, 22 + k * 4, OASIS[1] - 20 + Math.sin(a) * r * 0.6), -a - Math.PI / 2, t + k)
    }))
  }
  if (variant !== 'rail') dust(c, mobile ? 120 : 220, [-30, 30, 0.5, 9, -40, 10], p.night ? '#b8c8ff' : '#fff0d0', 0.09)
  return c
}

/* ---------- Mount ---------- */

/**
 * Mounts a scene in `host` and starts drawing. Calls onReady after the first frame, and onFail if WebGL is
 * missing or the context is lost. Returns a cleanup function that stops everything and frees the GPU memory.
 * still: reduced motion. One frame, the caravan and train standing still, and no camera drift.
 */
export function mountScene(host: HTMLElement, { variant = 'hero', still = false, onReady, onFail }: { variant?: SceneVariant; still?: boolean; onReady: () => void; onFail: () => void }) {
  const coarse = matchMedia('(pointer: coarse)').matches
  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({ antialias: !coarse, powerPreference: 'high-performance', alpha: false })
  } catch {
    onFail()
    return () => {}
  }
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  const canvas = renderer.domElement
  host.appendChild(canvas)

  const scene = new THREE.Scene()
  let ctx = build(scene, getTheme(), variant, coarse)
  renderer.toneMappingExposure = ctx.p.exposure
  const base = CAMS[variant]
  const camera = new THREE.PerspectiveCamera(base.fov, 1, 0.3, 900)
  const target = new THREE.Vector3(...base.target)
  const offset = new THREE.Vector3(...base.eye).sub(target)
  const sph = new THREE.Spherical().setFromVector3(offset)

  const freeAll = () => {
    scene.traverse((o) => {
      const m = o as THREE.Mesh
      m.geometry?.dispose()
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
      for (const mat of mats) {
        for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose()
        mat.dispose()
      }
    })
    scene.clear()
  }

  // Look around: drag (mouse or a sideways swipe), or tilt the phone where the browser allows it without asking.
  const rtl = getComputedStyle(host).direction === 'rtl'
  let yaw = 0, pitch = 0, vyaw = 0, dragging = false, lastX = 0, lastY = 0, touched = false
  let tiltX = 0, tiltY = 0, sk = 0, scrollK = 0
  const LIM_YAW = 0.55, LIM_PITCH = 0.12
  const clamp = (v: number, a: number) => Math.max(-a, Math.min(a, v))
  const onDown = (e: PointerEvent) => {
    dragging = true
    lastX = e.clientX
    lastY = e.clientY
    if (!touched) { touched = true; host.dispatchEvent(new CustomEvent('scene-touched', { bubbles: true })) }
    kick()
  }
  const onMove = (e: PointerEvent) => {
    if (!dragging) return
    const dx = (e.clientX - lastX) * (rtl ? -1 : 1), dy = e.clientY - lastY
    lastX = e.clientX
    lastY = e.clientY
    vyaw = -dx * 0.004
    yaw = clamp(yaw + vyaw, LIM_YAW)
    if (e.pointerType === 'mouse') pitch = clamp(pitch + dy * 0.002, LIM_PITCH)
    kick()
  }
  const onUp = () => { dragging = false }
  canvas.addEventListener('pointerdown', onDown)
  window.addEventListener('pointermove', onMove, { passive: true })
  window.addEventListener('pointerup', onUp)
  window.addEventListener('pointercancel', onUp)
  const needsPrompt = typeof (DeviceOrientationEvent as unknown as { requestPermission?: unknown }).requestPermission === 'function'
  const onTilt = (e: DeviceOrientationEvent) => {
    if (e.beta === null || e.gamma === null) return
    tiltX = clamp(e.gamma / 30, 1) * 0.18
    tiltY = clamp((e.beta - 50) / 30, 1) * 0.05
  }
  if (!still && !needsPrompt) window.addEventListener('deviceorientation', onTilt)
  const onScroll = () => { scrollK = Math.min(1, scrollY / Math.max(1, innerHeight)) }
  if (variant === 'hero' && !still) window.addEventListener('scroll', onScroll, { passive: true })

  let w = 0, h = 0, dprCap = coarse ? 1.5 : 2
  const resize = () => {
    const r = host.getBoundingClientRect()
    w = Math.max(1, Math.round(r.width))
    h = Math.max(1, Math.round(r.height))
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, dprCap))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    // Narrow (portrait) frames get a wider vertical view so the fort and oasis stay in.
    camera.fov = Math.min(70, base.fov * Math.max(1, 1.25 / camera.aspect) ** 0.55)
    camera.updateProjectionMatrix()
  }

  let ready = false
  const draw = (time: number) => {
    const t = still ? 14 : time / 1000
    ctx.time.value = t
    for (const f of ctx.tick) f(t)
    if (!dragging) {
      // Ease back toward a slow idle drift, so the scene keeps showing its depth.
      vyaw *= 0.92
      yaw = clamp(yaw + vyaw, LIM_YAW)
    }
    sk += (scrollK - sk) * 0.08
    const idle = still ? 0 : Math.sin(t * 0.12) * 0.12
    const s = sph.clone()
    s.theta += yaw + idle + tiltX
    s.phi = Math.min(Math.PI / 2 - 0.02, s.phi - pitch - tiltY)
    s.radius *= 1 - sk * 0.35
    camera.position.copy(target).add(new THREE.Vector3().setFromSpherical(s))
    camera.lookAt(target.x, target.y + sk * 2, target.z)
    renderer.render(scene, camera)
    if (!ready) {
      ready = true
      onReady()
    }
  }

  // Draw only while on screen and the tab is visible; 30 fps on phones. If frames are slow, drop the shadow
  // updates and resolution, then stop animating.
  let visible = true, raf = 0, last = 0, dirty = true, slowStage = 0
  const gaps: number[] = []
  const frameGap = coarse ? 1000 / 30 : 1000 / 60
  const loop = (now: number) => {
    raf = 0
    if (!visible || document.hidden) return
    if (still && !dragging) {
      if (dirty) draw(now)
      dirty = false
      return
    }
    raf = requestAnimationFrame(loop)
    if (now - last < frameGap - 2) return
    if (last) {
      gaps.push(now - last)
      if (gaps.length === 40) {
        const med = [...gaps].sort((a, b) => a - b)[20]
        gaps.length = 0
        if (med > frameGap * 1.6 && slowStage < 2) {
          slowStage++
          if (slowStage === 1) { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; dprCap = 1; resize() }
          if (slowStage === 2) still = true
        }
      }
    }
    last = now
    draw(now)
  }
  const kick = () => {
    dirty = true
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
  const unsubTheme = subscribeTheme(() => {
    freeAll()
    ctx = build(scene, getTheme(), variant, coarse)
    renderer.toneMappingExposure = ctx.p.exposure
    renderer.shadowMap.needsUpdate = true
    kick()
  })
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
    canvas.removeEventListener('pointerdown', onDown)
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', onUp)
    window.removeEventListener('deviceorientation', onTilt)
    window.removeEventListener('scroll', onScroll)
    canvas.removeEventListener('webglcontextlost', onLost)
  }
  return () => {
    stop()
    freeAll()
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.remove()
  }
}
