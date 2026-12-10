import { RegionStamp } from './Illustrations'
import { AREAS } from '../data/places'

/** The row of eight region stamps on the Home passport card. */
export default function StampRow({ earned, label }: { earned: ReadonlySet<string>; label: string }) {
  return (
    <ul className="pass-stamps" aria-label={label}>
      {AREAS.map((a) => (
        <li key={a}><RegionStamp area={a} earned={earned.has(a)} /></li>
      ))}
    </ul>
  )
}
