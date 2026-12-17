import { useEffect, useRef, useState } from 'react'
import { Landscape } from './Art'
import type { SceneVariant } from '../lib/desertScene'

type Idle = { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void }
type Nav = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }

/**
 * Whether this device should get the 3D scene. Everyone else keeps the flat illustration, which is also
 * what shows while the 3D code loads, so nothing ever waits on it. Reduced motion still gets 3D, with a still camera and only the small figures moving.
 */
function can3D() {
  if (typeof window === 'undefined' || !('WebGLRenderingContext' in window)) return false
  const nav = navigator as Nav
  if (nav.connection?.saveData) return false
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return false
  if (nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency < 4) return false
  return true
}

/**
 * The hero landscape, upgraded to a low-poly 3D scene on capable devices.
 * The flat SVG paints first; the 3D code (a few kB, no library) loads when the browser is idle, then fades in.
 */
/**
 * near: lay the nearest flat dune over the scene so it melts into the page (for scenes behind text).
 * framed: the scene sits in its own box in the layout (pages style `.scene-box.framed`), so no text or buttons cover it.
 */
export default function Landscape3D({ variant = 'hero', near = true, framed = false }: { variant?: SceneVariant; near?: boolean; framed?: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState(false)

  useEffect(() => {
    if (!can3D()) return
    let cancelled = false
    let cleanup: (() => void) | undefined
    const start = () => {
      import('../lib/desertScene')
        .then(({ mountDesert }) => {
          if (cancelled || !host.current) return
          const still = matchMedia('(prefers-reduced-motion: reduce)').matches
          cleanup = mountDesert(host.current, { variant, still, onReady: () => setOn(true), onFail: () => setOn(false) })
        })
        .catch(() => {}) // Offline or blocked: the flat scene stays.
    }
    const w = window as Window & Idle
    const id = w.requestIdleCallback ? w.requestIdleCallback(start, { timeout: 2500 }) : window.setTimeout(start, 1200)
    return () => {
      cancelled = true
      if (w.cancelIdleCallback) w.cancelIdleCallback(id)
      else clearTimeout(id)
      cleanup?.()
    }
  }, [variant])

  return (
    <div className={`scene-box${framed ? ' framed' : ''}`}>
      <Landscape className={on ? 'is-3d' : ''} />
      <div ref={host} className={`scene3d${on ? ' on' : ''}`} aria-hidden="true" />
      {on && near && <Landscape nearOnly className="scene3d-near" />}
    </div>
  )
}
