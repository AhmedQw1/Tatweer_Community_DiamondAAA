const locale = (lang: string) => (lang === 'ar' ? 'ar-AE' : 'en-GB')

export const fmtKm = (km: number, lang: string) =>
  km.toLocaleString(locale(lang), { maximumFractionDigits: km < 10 ? 1 : 0 })

export const fmtDay = (iso: string, lang: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString(locale(lang), { day: 'numeric' })

export const fmtMonth = (iso: string, lang: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString(locale(lang), { month: 'short' })

export const fmtDate = (iso: string, lang: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString(locale(lang), { weekday: 'short', day: 'numeric', month: 'short' })

/** An event's date, or its first and last day when it runs over several days. */
export const fmtDates = (p: { date?: string; endDate?: string }, lang: string) => {
  if (!p.date) return ''
  if (!p.endDate || p.endDate === p.date) return fmtDate(p.date, lang)
  const short = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(locale(lang), { day: 'numeric', month: 'short' })
  return `${short(p.date)} – ${short(p.endDate)}`
}
