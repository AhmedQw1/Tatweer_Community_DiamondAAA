const locale = (lang: string) => (lang === 'ar' ? 'ar-AE' : 'en-GB')

export const fmtKm = (km: number, lang: string) =>
  km.toLocaleString(locale(lang), { maximumFractionDigits: km < 10 ? 1 : 0 })

export const fmtDay = (iso: string, lang: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString(locale(lang), { day: 'numeric' })

export const fmtMonth = (iso: string, lang: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString(locale(lang), { month: 'short' })

export const fmtDate = (iso: string, lang: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString(locale(lang), { weekday: 'short', day: 'numeric', month: 'short' })
