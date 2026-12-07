import { useId } from 'react'

export default function Logo({ size = 36 }: { size?: number }) {
  const clip = useId()
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true" focusable="false">
      <clipPath id={clip}><rect width="512" height="512" rx="112" /></clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect width="512" height="512" fill="#1f6b4d" />
        <circle cx="256" cy="196" r="76" fill="#f0b54a" />
        <path d="M0 360C90 300 170 312 250 342S420 384 512 322V512H0Z" fill="#e9c27a" />
        <path d="M0 424C100 372 200 394 300 424S450 446 512 404V512H0Z" fill="#f6e3b4" />
      </g>
    </svg>
  )
}
