import { useEffect, useRef } from 'react'

/**
 * Tilts an element in 3D toward the mouse, or with the phone where the browser allows it without a prompt
 * (Android). Writes --rx, --ry (degrees) and --gx, --gy (0 to 100, for a moving shine) on the element; CSS does the rest.
 * Does nothing when the visitor prefers reduced motion.
 */
export function useTilt<T extends HTMLElement>(max = 8) {
  const ref = useRef<T>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    const set = (x: number, y: number) => {
      // x and y run from -1 to 1.
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        el.style.setProperty('--rx', `${(-y * max).toFixed(2)}deg`)
        el.style.setProperty('--ry', `${(x * max).toFixed(2)}deg`)
        el.style.setProperty('--gx', `${(50 + x * 50).toFixed(1)}`)
        el.style.setProperty('--gy', `${(50 + y * 50).toFixed(1)}`)
      })
    }
    const clamp = (v: number) => Math.max(-1, Math.min(1, v))
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const r = el.getBoundingClientRect()
      set(clamp(((e.clientX - r.left) / r.width) * 2 - 1), clamp(((e.clientY - r.top) / r.height) * 2 - 1))
    }
    const onLeave = () => set(0, 0)
    // iOS asks for permission before sharing motion; we don't prompt just for a shine, so only listen where it is free.
    const needsPrompt = typeof (DeviceOrientationEvent as unknown as { requestPermission?: unknown }).requestPermission === 'function'
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null) return
      set(clamp(e.gamma / 25), clamp((e.beta - 45) / 25))
    }
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    if (!needsPrompt) window.addEventListener('deviceorientation', onTilt)
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('deviceorientation', onTilt)
    }
  }, [max])

  return ref
}
