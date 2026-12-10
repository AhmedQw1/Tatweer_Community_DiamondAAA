import { Stamp } from './Art'
import { AREAS } from '../data/places'

/** The row of eight region stamps on the Home passport card. */
export default function StampRow({ earned, label }: { earned: ReadonlySet<string>; label: string }) {
  return (
    <ul className="pass-stamps" aria-label={label}>
      {AREAS.map((a, i) => (
        <li key={a}><Stamp n={i + 1} earned={earned.has(a)} /></li>
      ))}
    </ul>
  )
}
