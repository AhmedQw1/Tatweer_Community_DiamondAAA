// Trip planner: turns "where from, where to, when, how many, car or not" into ranked ways to get there.
// Pure functions only, so the page stays simple and this can be tested on its own.
import {
  BUS, CAR_L_PER_100KM, DESTINATIONS, FARES, FESTIVAL, FESTIVAL_RAIL, FUEL_AED_PER_L, LINE_MIN, ORIGINS,
  ROAD_FACTOR, ROAD_KMH, STATIONS, TAXI, TIMETABLE,
  type Destination, type DestId, type Origin, type OriginId, type StationId,
} from '../data/travel'
import { distanceKm, type LatLng } from './geo'

export type TripKind = 'oneway' | 'day' | 'stay'
export type Mode = 'train' | 'drive' | 'bus' | 'taxi'
export type Season = 'best' | 'warm' | 'hot'

export interface TripInput {
  origin: OriginId
  dest: DestId
  date: string
  people: number
  car: boolean
  kind: TripKind
}

export type Step =
  | { t: 'access'; how: 'metro' | 'taxi' | 'drive'; min: number; station: StationId }
  | { t: 'train'; from: StationId; to: StationId; dep?: string; arr?: string; min: number; fare: number }
  | { t: 'lastMile'; dest: DestId; min: number; aed: number }
  | { t: 'drive'; km: number; min: number }
  | { t: 'bus'; line: string; from: 'dubai' | 'abu-dhabi'; to: 'abu-dhabi' | 'madinat-zayed' | 'liwa'; min: number; aed: number }
  | { t: 'taxi'; km: number; min: number }

export interface Journey { dep: string; arr: string; legs: { from: StationId; to: StationId; dep: string; arr: string }[] }

export interface Option {
  mode: Mode
  /** Door to door, one way. */
  min: number
  /** Whole group, including the way back when the trip is not one way. */
  cost: number
  steps: Step[]
  /** false when times or prices are our estimate or come from a single source. */
  sure: boolean
  needsCar?: boolean
  blocked?: { reason: 'notOpen' | 'sameStation' | 'noLine'; opens?: string }
  tags: ('fastest' | 'cheapest' | 'recommended')[]
  why?: 'train' | 'drive' | 'bus' | 'taxi'
}

export interface DayTrip { out: Journey; back: Journey; hours: number }

export interface Plan {
  origin: Origin
  dest: Destination
  options: Option[]
  season: Season
  festival: boolean
  railPeriod: 'festival' | 'regular'
  outbound: Journey[]
  inbound: Journey[]
  dayTrip: DayTrip | null
  /** Times on the first leg (Fujairah or Al Dhaid to Abu Dhabi) are not known to us. */
  feederTimesUnknown: boolean
}

// ---------- Small helpers ----------

export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}
export const toHHMM = (min: number) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

export function fareBetween(a: StationId, b: StationId) {
  const f = FARES.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a))
  return f ? { comfort: f.comfort, premium: f.premium, min: f.min } : null
}

export function seasonOf(date: string): Season {
  const m = Number(date.slice(5, 7))
  if (m >= 11 || m <= 3) return 'best'
  if (m === 4 || m === 10) return 'warm'
  return 'hot'
}

export const inFestival = (date: string) => date >= FESTIVAL.from && date <= FESTIVAL.to

export function railPeriod(date: string): 'festival' | 'regular' {
  return date >= FESTIVAL_RAIL.from && date <= FESTIVAL_RAIL.to ? 'festival' : 'regular'
}

export function stationOpen(id: StationId, date: string) {
  return date >= STATIONS[id].opens
}

/** The closest starting point to a GPS fix. Anyone within ~90 km of Madinat Zayed or Liwa is "already in Al Dhafra". */
export function nearestOrigin(at: LatLng): OriginId {
  const local = ['madinat-zayed', 'liwa', 'mirfa', 'dhannah', 'sila'] as const
  if (local.some((s) => distanceKm(at, [STATIONS[s].lat, STATIONS[s].lng]) < 90)) return 'al-dhafra'
  let best = ORIGINS[0]
  let bestKm = Infinity
  for (const o of ORIGINS) {
    if (o.id === 'al-dhafra' || o.id.endsWith('airport')) continue
    const km = distanceKm(at, [o.lat, o.lng])
    if (km < bestKm) { best = o; bestKm = km }
  }
  return best.id
}

export function roadKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  return Math.round(distanceKm([a.lat, a.lng], [b.lat, b.lng]) * ROAD_FACTOR)
}

// ---------- Train journeys ----------

// The Liwa line: Abu Dhabi > Madinat Zayed > Liwa, and back the other way.
const LINE: StationId[] = ['abu-dhabi', 'madinat-zayed', 'liwa']
const OUT_OFFSET: Partial<Record<StationId, number>> = { 'abu-dhabi': 0, ...LINE_MIN }
const BACK_OFFSET: Partial<Record<StationId, number>> = { liwa: 0, 'madinat-zayed': LINE_MIN.liwa - LINE_MIN['madinat-zayed'], 'abu-dhabi': LINE_MIN.liwa }
const CHANGE_MIN = 15

function lineTimes(date: string) {
  const p = railPeriod(date)
  const tt = p === 'festival' ? TIMETABLE.festival : TIMETABLE.regular
  return { period: p, out: tt['abu-dhabi>liwa'].map(toMin), back: tt['liwa>abu-dhabi'].map(toMin) }
}

/** Every train journey from the first station to the destination station on a given day. */
function outboundJourneys(first: StationId, board: StationId, alight: StationId, date: string): Journey[] {
  const { out } = lineTimes(date)
  const res: Journey[] = []
  for (const d of out) {
    const dep = d + (OUT_OFFSET[board] ?? 0)
    const arr = d + (OUT_OFFSET[alight] ?? 0)
    const line = { from: board, to: alight, dep: toHHMM(dep), arr: toHHMM(arr) }
    if (first === board) {
      res.push({ dep: line.dep, arr: line.arr, legs: [line] })
    } else if (first === 'dubai') {
      const feeder = TIMETABLE['dubai>abu-dhabi'].map(toMin).filter((x) => x + 64 + CHANGE_MIN <= dep).pop()
      if (feeder === undefined) continue
      res.push({ dep: toHHMM(feeder), arr: line.arr, legs: [{ from: 'dubai', to: 'abu-dhabi', dep: toHHMM(feeder), arr: toHHMM(feeder + 64) }, line] })
    } else {
      // Fujairah and Al Dhaid: we don't know their times, so only the Liwa line is shown.
      res.push({ dep: '', arr: line.arr, legs: [line] })
    }
  }
  return res
}

function inboundJourneys(first: StationId, board: StationId, alight: StationId, date: string): Journey[] {
  const { back } = lineTimes(date)
  const res: Journey[] = []
  for (const r of back) {
    const dep = r + (BACK_OFFSET[alight] ?? 0)
    const arr = r + (BACK_OFFSET[board] ?? 0)
    const line = { from: alight, to: board, dep: toHHMM(dep), arr: toHHMM(arr) }
    if (first === board) {
      res.push({ dep: line.dep, arr: line.arr, legs: [line] })
    } else if (first === 'dubai') {
      const next = TIMETABLE['abu-dhabi>dubai'].map(toMin).find((y) => y >= arr + CHANGE_MIN)
      // No evening train from Abu Dhabi to Dubai after the Liwa trains arrive: the journey ends in Abu Dhabi.
      if (next === undefined) continue
      res.push({ dep: line.dep, arr: toHHMM(next + 64), legs: [line, { from: 'abu-dhabi', to: 'dubai', dep: toHHMM(next), arr: toHHMM(next + 64) }] })
    } else {
      res.push({ dep: line.dep, arr: '', legs: [line] })
    }
  }
  return res
}

/** The day trip that gives the longest time at the destination, if there is one. */
function bestDayTrip(out: Journey[], back: Journey[], lastMileMin: number): DayTrip | null {
  let best: DayTrip | null = null
  // Prefer a train back before midnight: taxis to the station are hard to find late at night.
  const evening = back.filter((b) => b.legs[0].dep >= '04:00')
  const late = back.filter((b) => b.legs[0].dep < '04:00')
  for (const list of [evening, late]) {
    for (const o of out) {
      const arrive = toMin(o.arr)
      for (const b of list) {
        const leave = toMin(b.legs[0].dep) + (b.legs[0].dep < '04:00' ? 1440 : 0)
        const hours = (leave - arrive - 2 * lastMileMin) / 60
        if (hours >= 1 && (!best || hours > best.hours)) best = { out: o, back: b, hours: Math.round(hours * 10) / 10 }
      }
    }
    if (((best as DayTrip | null)?.hours ?? 0) >= 3) return best
  }
  return best
}

// ---------- The plan ----------

export function plan(input: TripInput): Plan {
  const origin = ORIGINS.find((o) => o.id === input.origin) ?? ORIGINS[0]
  const dest = DESTINATIONS.find((d) => d.id === input.dest) ?? DESTINATIONS[0]
  const ways = input.kind === 'oneway' ? 1 : 2
  const people = Math.max(1, input.people)
  const cars = Math.ceil(people / 5)
  const taxis = Math.ceil(people / 4)
  const lastMile = dest.lastMile ?? { min: 0, aed: 0, sure: true }
  const options: Option[] = []

  // ----- Train -----
  const access = origin.access
  const destStation = dest.station
  let outbound: Journey[] = []
  let inbound: Journey[] = []
  let dayTrip: DayTrip | null = null
  let feederTimesUnknown = false
  const period = railPeriod(input.date)

  if (!access) {
    options.push({ mode: 'train', min: 0, cost: 0, steps: [], sure: true, tags: [], blocked: { reason: 'sameStation' } })
  } else if (!LINE.includes(destStation)) {
    options.push({ mode: 'train', min: 0, cost: 0, steps: [], sure: false, tags: [], blocked: { reason: 'notOpen', opens: STATIONS[destStation].opens } })
  } else if (access.station === destStation) {
    options.push({ mode: 'train', min: 0, cost: 0, steps: [], sure: true, tags: [], blocked: { reason: 'sameStation' } })
  } else {
    const first = access.station
    const board: StationId = LINE.includes(first) ? first : 'abu-dhabi'
    feederTimesUnknown = first === 'fujairah' || first === 'al-dhaid'
    outbound = outboundJourneys(first, board, destStation, input.date)
    inbound = inboundJourneys(first, board, destStation, input.date)
    dayTrip = bestDayTrip(outbound, inbound, lastMile.min)

    const feederFare = first === board ? null : fareBetween(first, board)
    const lineFare = fareBetween(board, destStation)
    const farePP = (feederFare?.comfort ?? 0) + (lineFare?.comfort ?? 0)

    const steps: Step[] = [{ t: 'access', how: access.how, min: access.min, station: first }]
    const j = outbound[0]
    if (feederFare && first !== board) {
      const leg = j?.legs.find((l) => l.from === first)
      steps.push({ t: 'train', from: first, to: board, dep: leg?.dep, arr: leg?.arr, min: feederFare.min, fare: feederFare.comfort })
    }
    const lineLeg = j?.legs.find((l) => l.to === destStation)
    steps.push({ t: 'train', from: board, to: destStation, dep: lineLeg?.dep, arr: lineLeg?.arr, min: (OUT_OFFSET[destStation] ?? 0) - (OUT_OFFSET[board] ?? 0), fare: lineFare?.comfort ?? 0 })
    if (lastMile.min) steps.push({ t: 'lastMile', dest: dest.id, min: lastMile.min, aed: lastMile.aed })

    // Door to door: when we know the times, use the real first departure; otherwise add a typical 45-minute wait.
    const ride = j && j.dep ? toMin(j.arr) - toMin(j.dep) : (feederFare?.min ?? 0) + 45 + ((OUT_OFFSET[destStation] ?? 0) - (OUT_OFFSET[board] ?? 0))
    const accessCost = access.how === 'drive' ? 0 : access.aed * (access.how === 'taxi' ? taxis : people)
    const cost = (farePP * people + accessCost + lastMile.aed * taxis) * ways

    options.push({
      mode: 'train',
      min: access.min + 30 + ride + lastMile.min,
      cost,
      steps,
      sure: !feederTimesUnknown && period === 'festival',
      tags: [],
    })
  }

  // ----- Drive -----
  const km = roadKm(origin, dest)
  const driveMin = Math.round((km / ROAD_KMH) * 60) + 10
  const fuel = Math.round(((km * ways * CAR_L_PER_100KM) / 100) * FUEL_AED_PER_L) * cars
  if (km > 5) {
    options.push({ mode: 'drive', min: driveMin, cost: fuel, steps: [{ t: 'drive', km, min: driveMin }], sure: false, needsCar: !input.car, tags: [] })
  }

  // ----- Bus (X60 from Abu Dhabi, with the E101 from Dubai) -----
  const busDest = dest.station === 'liwa' || dest.station === 'madinat-zayed' ? dest.station : null
  const busFrom = ['abu-dhabi', 'auh-airport'].includes(origin.id) ? 'abu-dhabi' : ['dubai', 'dxb-airport', 'sharjah', 'ajman'].includes(origin.id) ? 'dubai' : null
  if (busDest && busFrom) {
    const x60 = busDest === 'liwa' ? BUS.x60.min : BUS.x60.mzMin
    const steps: Step[] = []
    if (busFrom === 'dubai') steps.push({ t: 'bus', line: BUS.e101.name, from: 'dubai', to: 'abu-dhabi', min: BUS.e101.min, aed: BUS.e101.fare })
    steps.push({ t: 'bus', line: BUS.x60.name, from: 'abu-dhabi', to: busDest, min: x60, aed: BUS.x60.fare })
    if (lastMile.min) steps.push({ t: 'lastMile', dest: dest.id, min: lastMile.min, aed: lastMile.aed })
    const farePP = BUS.x60.fare + (busFrom === 'dubai' ? BUS.e101.fare : 0)
    options.push({
      mode: 'bus',
      min: 30 + x60 + (busFrom === 'dubai' ? BUS.e101.min + 30 : 0) + lastMile.min,
      // Plus a short taxi to the bus station (about AED 20).
      cost: (farePP * people + (20 + lastMile.aed) * taxis) * ways,
      steps,
      sure: false,
      tags: [],
    })
  }

  // ----- Taxi all the way -----
  if (km > 5) {
    const fare = Math.round((TAXI.flag + TAXI.perKm * km) / 10) * 10
    options.push({ mode: 'taxi', min: driveMin, cost: fare * taxis * ways, steps: [{ t: 'taxi', km, min: driveMin }], sure: false, tags: [] })
  }

  rank(options, input, people, dayTrip)
  return { origin, dest, options, season: seasonOf(input.date), festival: inFestival(input.date), railPeriod: period, outbound, inbound, dayTrip, feederTimesUnknown }
}

/**
 * Tag the fastest and cheapest options and pick one to recommend.
 * The score is the cost per person plus the time (valued at AED 30 an hour), with penalties for
 * things that make a trip harder than the numbers say: long travel on a day trip, a day trip by
 * train with under three hours there, and a long ride with no toilet or a stranger at the wheel.
 */
function rank(options: Option[], input: TripInput, people: number, dayTrip: DayTrip | null) {
  const usable = options.filter((o) => !o.blocked && !o.needsCar)
  if (!usable.length) return
  const fastest = usable.reduce((a, b) => (b.min < a.min ? b : a))
  const cheapest = usable.reduce((a, b) => (b.cost < a.cost ? b : a))
  fastest.tags.push('fastest')
  cheapest.tags.push('cheapest')

  const score = (o: Option) => {
    let s = o.cost / people + (o.min / 60) * 30
    if (input.kind === 'day') {
      // Every hour of travel past five, there and back, makes a day trip much less fun.
      s += Math.max(0, (2 * o.min) / 60 - 5) * 40
      if (o.mode === 'train' && (!dayTrip || dayTrip.hours < 3)) s += 120
    }
    if (o.mode === 'bus' || o.mode === 'taxi') s += 60
    return s
  }
  const best = usable.reduce((a, b) => (score(b) < score(a) ? b : a))
  best.tags.unshift('recommended')
  best.why = best.mode

  // Recommended first, then the rest by score, then options that can't be used.
  options.sort((a, b) => {
    const rankOf = (o: Option) => (o === best ? -1e9 : o.blocked ? 1e9 : o.needsCar ? 1e8 : score(o))
    return rankOf(a) - rankOf(b)
  })
}
