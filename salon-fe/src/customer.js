// Customer side: a customer signs in with their mobile number (demo OTP) and sees
// their visits, spend and bookings across every branch.
import { todayStr } from './lib'

const KEY = 'salon-customer'
export const DEMO_OTP = '1234'
export const DEMO_PHONE = '9840012345'

export function getCustomer() {
  try {
    return JSON.parse(localStorage.getItem(KEY))
  } catch {
    return null
  }
}
export const setCustomer = (c) => localStorage.setItem(KEY, JSON.stringify(c))
export const clearCustomer = () => localStorage.removeItem(KEY)

// Everything we know about one phone number, across all branches.
export function customerData(store, phone) {
  const T = todayStr()
  const visits = []
  const upcoming = []
  let name = ''
  let since = null
  for (const br of store.branches) {
    const d = store.dataOf(br.id)
    const mine = d.customers.filter((c) => c.phone === phone)
    if (!mine.length) continue
    const ids = new Set(mine.map((c) => c.id))
    name = name || mine[0].name
    for (const c of mine) if (!since || c.createdAt < since) since = c.createdAt
    const svc = Object.fromEntries(d.services.map((x) => [x.id, x]))
    const stf = Object.fromEntries(d.staff.map((x) => [x.id, x]))
    const billById = Object.fromEntries(d.bills.map((b) => [b.id, b]))
    for (const a of d.appts) {
      if (!ids.has(a.custId)) continue
      const row = {
        ...a,
        branch: br,
        services: a.serviceIds.map((id) => svc[id]).filter(Boolean),
        staff: stf[a.staffId] || null,
        bill: a.billId ? billById[a.billId] : null,
      }
      if (a.status === 'done') visits.push(row)
      else if (['booked', 'confirmed', 'waiting', 'inchair'].includes(a.status) && a.date >= T) upcoming.push(row)
    }
  }
  visits.sort((a, b) => (a.date + a.start < b.date + b.start ? 1 : -1))
  upcoming.sort((a, b) => (a.date + a.start < b.date + b.start ? -1 : 1))
  const spent = visits.reduce((n, v) => n + (v.bill?.total ?? v.price), 0)
  // Their usual: the service they take most often.
  const count = {}
  for (const v of visits) for (const s of v.services) count[s.id] = (count[s.id] || 0) + 1
  const usualId = Object.entries(count).sort((a, b) => b[1] - a[1])[0]?.[0]
  const usual = usualId ? visits.flatMap((v) => v.services).find((s) => s.id === usualId) : null
  // Average days between visits, to suggest the next one.
  let every = null
  if (visits.length > 1) {
    const first = new Date(visits[visits.length - 1].date)
    const last = new Date(visits[0].date)
    every = Math.round((last - first) / 86400000 / (visits.length - 1))
  }
  return { phone, name, since, visits, upcoming, spent, usual, every, found: !!name }
}

export const payMode = (bill) => {
  if (!bill) return ''
  const m = Object.entries(bill.pay || {}).sort((a, b) => b[1] - a[1])[0]?.[0]
  return { upi: 'UPI', cash: 'Cash', card: 'Card' }[m] || ''
}
