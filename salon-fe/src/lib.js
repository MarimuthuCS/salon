// Small helpers for dates, money, time slots and WhatsApp links.

export const pad = (n) => String(n).padStart(2, '0')
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const todayStr = () => ymd(new Date())

export function addDays(date, n) {
  const d = new Date(date + 'T00:00')
  d.setDate(d.getDate() + n)
  return ymd(d)
}

export function daysBetween(a, b) {
  return Math.round((new Date(b + 'T00:00') - new Date(a + 'T00:00')) / 86400000)
}

export const toMin = (t) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}
export const toHM = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
export const nowMin = () => {
  const d = new Date()
  return d.getHours() * 60 + d.getMinutes()
}

export function fmtTime(t) {
  const m = toMin(t)
  const h = Math.floor(m / 60)
  const h12 = h % 12 || 12
  return `${h12}:${pad(m % 60)} ${h < 12 ? 'AM' : 'PM'}`
}

export function fmtDate(date, lang, opts = { weekday: 'short', day: 'numeric', month: 'short' }) {
  return new Date(date + 'T00:00').toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN', opts)
}

export const rupee = (n) => '₹' + Math.round(n || 0).toLocaleString('en-IN')

export const uid = (p) => p + Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 6)

export const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()

export const cleanPhone = (p = '') => p.replace(/\D/g, '').slice(-10)

export const waLink = (phone, text) =>
  `https://wa.me/91${cleanPhone(phone)}?text=${encodeURIComponent(text)}`

export const fill = (tpl, vars) => tpl.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''))

// Does staff member `staffId` have a booking overlapping [start, start+mins) on `date`?
export function isBusy(appts, date, staffId, start, mins, excludeId) {
  return appts.some(
    (a) =>
      a.date === date &&
      a.staffId === staffId &&
      a.id !== excludeId &&
      a.status !== 'cancelled' &&
      a.status !== 'noshow' &&
      toMin(a.start) < start + mins &&
      start < toMin(a.start) + a.mins,
  )
}

// First staff member free for the whole slot (or null).
export function freeStaff(appts, staff, date, start, mins, excludeId) {
  return staff.find((s) => s.active !== false && !isBusy(appts, date, s.id, start, mins, excludeId)) || null
}

// Start times (HH:MM) where the chosen staff member, or anyone if staffId is 'any', is free.
export function freeSlots({ appts, staff, date, staffId, mins, open, close, step = 15, excludeId }) {
  const out = []
  const first = toMin(open)
  const last = toMin(close) - mins
  const isToday = date === todayStr()
  const earliest = isToday ? nowMin() + 10 : 0
  const pool = staffId === 'any' ? staff.filter((s) => s.active !== false) : staff.filter((s) => s.id === staffId)
  for (let m = first; m <= last; m += step) {
    if (m < earliest) continue
    if (pool.some((s) => !isBusy(appts, date, s.id, m, mins, excludeId))) out.push(toHM(m))
  }
  return out
}

// Deterministic random numbers so the demo data looks the same on every reset.
export function rng(seed) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
