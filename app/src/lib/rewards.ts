import type { AreaId, Place } from '../data/places'
import type { Checkin } from './checkin'
import { uaeDay } from './day'

// How points are earned. Four rules, short enough to fit on one card in the Darb.
// Points are still never stored: everything below is worked out from check-ins, rail bonuses and used rewards,
// each of which the security rules check when it is written.
export const EARN = {
  /** First check-in at a place. */
  newPlace: 50,
  /** Extra, the first time you check in anywhere in one of the 8 regions. So your very first stamp is worth 100 = a free coffee. */
  newRegion: 50,
  /** Coming back to a place you've visited, on another day. */
  returnVisit: 20,
  /** Arrived by Etihad Rail: the shop checks your ticket after you check in. Once a day. */
  rail: 100,
} as const

export type RewardKey = 'coffee' | 'craft' | 'dates' | 'stay'
/** Kept in step with the costs in firestore.rules. */
export const REWARD_COST: Record<RewardKey, number> = { coffee: 100, craft: 150, dates: 250, stay: 500 }
export const REWARD_KEYS = Object.keys(REWARD_COST) as RewardKey[]

/** Levels follow every point ever earned, so spending never drops a level. */
export const LEVELS = [
  { key: 'wanderer', from: 0 },
  { key: 'explorer', from: 300 },
  { key: 'ambassador', from: 800 },
] as const

export type RailBonus = { id: string; vendorId: string; day: number }
export type Spend = { cost: number; day: number }

type Part = 'newPlace' | 'newRegion' | 'returnVisit' | 'rail'
export type Earning = { points: number; parts: Part[] }

const DAY_MS = 24 * 60 * 60 * 1000
/** A UAE day number for a calendar date (month is 0-based). */
const dayOf = (y: number, m: number, d: number) => Math.floor(Date.UTC(y, m, d) / DAY_MS)

/**
 * Seasons follow the weather. Most visitors come to Liwa in the cool months, so winter (October to April) is one season
 * and summer (May to September) is another. Points can be spent until one month after the season they were earned in ends:
 * winter points until 31 May, summer points until 31 October.
 */
export function seasonOf(day: number) {
  const date = new Date(day * DAY_MS)
  const y = date.getUTCFullYear()
  const m = date.getUTCMonth()
  if (m >= 9) return { key: `winter-${y}`, lastDay: dayOf(y + 1, 4, 31) }
  if (m <= 3) return { key: `winter-${y - 1}`, lastDay: dayOf(y, 4, 31) }
  return { key: `summer-${y}`, lastDay: dayOf(y, 9, 31) }
}

/** Turns a UAE day number back into a Date at noon UAE time, for showing it to people. */
export const dateOfDay = (day: number) => new Date(day * DAY_MS + 8 * 60 * 60 * 1000)

/**
 * Adds up a visitor's points. Returns:
 *  - lifetime: every point ever earned (drives the level)
 *  - balance: points that can still be spent on rewards
 *  - expiring: the points that will run out first and their last day, if any
 *  - byCheckin / byRail: what each check-in or rail bonus earned, for "+100 points" moments
 */
export function ledger({ checkins, places, rail = [], spends = [], today = uaeDay() }: {
  checkins: Checkin[]; places: Place[]; rail?: RailBonus[]; spends?: Spend[]; today?: number
}) {
  const areaOf = new Map<string, AreaId>(places.map((p) => [p.id, p.area]))
  const placesSeen = new Set<string>()
  const areasSeen = new Set<AreaId>()
  const byCheckin = new Map<string, Earning>()
  const byRail = new Map<string, Earning>()

  type Event = { day: number; order: number; earn?: number; spend?: number }
  const events: Event[] = []

  for (const c of [...checkins].sort((a, b) => a.day - b.day || a.id.localeCompare(b.id))) {
    const parts: Part[] = []
    if (placesSeen.has(c.vendorId)) parts.push('returnVisit')
    else parts.push('newPlace')
    placesSeen.add(c.vendorId)
    const area = areaOf.get(`v-${c.vendorId}`)
    if (area && !areasSeen.has(area)) {
      parts.push('newRegion')
      areasSeen.add(area)
    }
    const points = parts.reduce((sum, p) => sum + EARN[p], 0)
    byCheckin.set(c.id, { points, parts })
    events.push({ day: c.day, order: 0, earn: points })
  }
  for (const r of rail) {
    byRail.set(r.id, { points: EARN.rail, parts: ['rail'] })
    events.push({ day: r.day, order: 0, earn: EARN.rail })
  }
  // Spending comes after earning on the same day, so points earned at the counter can be used right away.
  for (const s of spends) events.push({ day: s.day, order: 1, spend: s.cost })
  events.sort((a, b) => a.day - b.day || a.order - b.order)

  // One bucket per season. Rewards spend the oldest points first, so nothing is lost that could have been used.
  const buckets = new Map<string, { left: number; lastDay: number }>()
  let lifetime = 0
  let expired = 0
  const dropExpired = (day: number) => {
    for (const [key, b] of buckets) {
      if (b.lastDay < day) {
        expired += b.left
        buckets.delete(key)
      }
    }
  }
  for (const e of events) {
    dropExpired(e.day)
    if (e.earn) {
      lifetime += e.earn
      const s = seasonOf(e.day)
      const b = buckets.get(s.key) ?? { left: 0, lastDay: s.lastDay }
      b.left += e.earn
      buckets.set(s.key, b)
    } else if (e.spend) {
      let owed = e.spend
      for (const b of [...buckets.values()].sort((x, y) => x.lastDay - y.lastDay)) {
        const take = Math.min(owed, b.left)
        b.left -= take
        owed -= take
        if (!owed) break
      }
    }
  }
  dropExpired(today)

  const live = [...buckets.values()].filter((b) => b.left > 0).sort((a, b) => a.lastDay - b.lastDay)
  const balance = live.reduce((sum, b) => sum + b.left, 0)
  const expiring = live[0] ? { points: live[0].left, lastDay: live[0].lastDay, daysLeft: live[0].lastDay - today } : null

  return { lifetime, balance, expired, expiring, byCheckin, byRail, regions: areasSeen.size }
}

export function levelFor(lifetime: number) {
  const idx = LEVELS.reduce((acc, l, i) => (lifetime >= l.from ? i : acc), 0)
  const level = LEVELS[idx]
  const next = LEVELS[idx + 1]
  const pct = next ? ((lifetime - level.from) / (next.from - level.from)) * 100 : 100
  return { idx, level, next, pct }
}

/** The cheapest reward the visitor can't afford yet, so the Darb can say "30 points to free coffee". */
export function nextReward(balance: number) {
  const key = REWARD_KEYS.filter((k) => REWARD_COST[k] > balance).sort((a, b) => REWARD_COST[a] - REWARD_COST[b])[0]
  return key ? { key, need: REWARD_COST[key] - balance } : null
}
