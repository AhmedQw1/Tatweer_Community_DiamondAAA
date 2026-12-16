import { useEffect, useRef, useState } from 'react'
import { Landscape } from './Art'
import type { SceneVariant } from '../lib/scene3d'

type Idle = { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void }
type Nav = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }

/**
 * Whether this device should get the 3D scene. Everyone else keeps the flat illustration, which is also
 * what shows while the 3D code loads, so nothing ever waits on it. Reduced motion still gets 3D, as a still frame.
 */
function can3D() {
  if (typeof window === 'undefined' || !('WebGL2RenderingContext' in window)) return false
  const nav = navigator as Nav
  if (nav.connection?.saveData) return false
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return false
  if (nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency < 4) return false
  return true
}

/**
 * The hero landscape, upgraded to a real-time 3D scene (three.js, see lib/scene3d.ts) on capable devices.
 * The flat SVG paints first; the 3D code loads as its own chunk when the browser is idle, then fades in.
 */
/**
 * near: lay the nearest flat dune over the scene so it melts into the page (for scenes behind text).
 * framed: the scene sits in its own box in the layout (pages style `.scene-box.framed`), so no text or buttons cover it.
 */
export default function Landscape3D({ variant = 'hero', near = true, framed = false }: { variant?: SceneVariant; near?: boolean; framed?: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState(false)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    if (!can3D()) return
    let cancelled = false
    let cleanup: (() => void) | undefined
    const start = () => {
      import('../lib/scene3d')
        .then(({ mountScene }) => {
          if (cancelled || !host.current) return
          const still = matchMedia('(prefers-reduced-motion: reduce)').matches
          const el = host.current
          const onTouch = () => setTouched(true)
          el.addEventListener('scene-touched', onTouch)
          const unmount = mountScene(el, { variant, still, onReady: () => setOn(true), onFail: () => setOn(false) })
          cleanup = () => { el.removeEventListener('scene-touched', onTouch); unmount() }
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
      {/* A small "drag to look around" cue, icon only, until the visitor first touches the scene. */}
      {on && framed && !touched && (
        <span className="scene-hint" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 12h20" /><path d="m6 8-4 4 4 4" /><path d="m18 8 4 4-4 4" />
          </svg>
        </span>
      )}
    </div>
  )
}
