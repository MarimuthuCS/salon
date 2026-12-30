import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { addDays, daysBetween, freeStaff, isBusy, nowMin, rng, todayStr, toHM, toMin, uid } from './lib'
import { DEMO_PHONE } from './customer'

// Many salons (tenants) in one app. Each salon has its own branches; each branch its own data.
const TENANTS_KEY = 'salon-tenants-v8'
const CUR_TENANT = 'salon-tenant'
const dataKey = (tid, bid) => `salon-demo-v8-${tid}-${bid}`
const branchesKey = (tid) => `salon-branches-v8-${tid}`
const curBranchKey = (tid) => `salon-branch-${tid}`

// Monthly plans the super admin sells.
export const PLANS = {
  starter: { name: 'Starter', price: 999, branches: 1 },
  pro: { name: 'Pro', price: 1499, branches: 1 },
  multi: { name: 'Multi-branch', price: 2499, branches: 10 },
}

// Men's salon services (used for 'men' salons).
const SERVICES = [
  { id: 's1', name: 'Haircut', ta: 'முடிவெட்டு', cat: 'hair', mins: 30, price: 150 },
  { id: 's2', name: 'Beard trim', ta: 'தாடி டிரிம்', cat: 'beard', mins: 15, price: 80 },
  { id: 's3', name: 'Haircut + beard', ta: 'முடிவெட்டு + தாடி', cat: 'hair', mins: 40, price: 200 },
  { id: 's4', name: 'Clean shave', ta: 'ஷேவிங்', cat: 'beard', mins: 15, price: 70 },
  { id: 's5', name: 'Kids haircut', ta: 'குழந்தைகள் முடிவெட்டு', cat: 'hair', mins: 20, price: 120 },
  { id: 's6', name: 'Head massage', ta: 'தலை மசாஜ்', cat: 'care', mins: 20, price: 150 },
  { id: 's7', name: 'Hair colour', ta: 'ஹேர் கலர்', cat: 'colour', mins: 40, price: 350 },
  { id: 's8', name: 'Beard colour', ta: 'தாடி கலர்', cat: 'colour', mins: 25, price: 200 },
  { id: 's9', name: 'Hair spa', ta: 'ஹேர் ஸ்பா', cat: 'care', mins: 45, price: 600 },
  { id: 's10', name: 'Facial', ta: 'ஃபேஷியல்', cat: 'care', mins: 40, price: 500 },
  { id: 's11', name: 'D-Tan', ta: 'டி-டான்', cat: 'care', mins: 30, price: 400 },
  { id: 's12', name: 'Hair straightening', ta: 'ஹேர் ஸ்ட்ரெயிட்டனிங்', cat: 'colour', mins: 90, price: 1500 },
]

// pin: demo PIN each barber uses on his own phone. chair: chair number in the shop.
const STAFF = [
  { id: 't1', name: 'Murugan', role: 'Senior barber', color: '#c2577f', commission: 30, chair: 1, pin: '1111' },
  { id: 't2', name: 'Karthik', role: 'Barber', color: '#2f7f8f', commission: 25, chair: 2, pin: '2222' },
  { id: 't3', name: 'Ajith', role: 'Barber', color: '#c08a3e', commission: 25, chair: 3, pin: '3333' },
]

// kind: 'use' = used in services, 'sell' = sold to customers over the counter
const PRODUCTS = [
  { id: 'p1', name: 'Shampoo 1 L', ta: 'ஷாம்பு 1 லி', kind: 'use', stock: 3, low: 2, unit: 'bottle', cost: 450 },
  { id: 'p2', name: 'Shaving cream', ta: 'ஷேவிங் க்ரீம்', kind: 'use', stock: 6, low: 3, unit: 'tube', cost: 120 },
  { id: 'p3', name: 'Blades (box of 100)', ta: 'பிளேடு (100 பெட்டி)', kind: 'use', stock: 1, low: 2, unit: 'box', cost: 380 },
  { id: 'p4', name: 'Hair colour', ta: 'ஹேர் கலர்', kind: 'use', stock: 12, low: 5, unit: 'pack', cost: 90 },
  { id: 'p5', name: 'Talc 400 g', ta: 'பவுடர் 400 கி', kind: 'use', stock: 4, low: 2, unit: 'tin', cost: 160 },
  { id: 'p6', name: 'Hair gel 100 ml', ta: 'ஹேர் ஜெல் 100 மி.லி', kind: 'sell', stock: 8, low: 3, unit: 'pc', cost: 95, price: 180 },
  { id: 'p7', name: 'Beard oil 30 ml', ta: 'தாடி எண்ணெய் 30 மி.லி', kind: 'sell', stock: 2, low: 3, unit: 'pc', cost: 150, price: 299 },
  { id: 'p8', name: 'Hair wax 75 g', ta: 'ஹேர் வேக்ஸ் 75 கி', kind: 'sell', stock: 6, low: 2, unit: 'pc', cost: 130, price: 250 },
  { id: 'p9', name: 'Aftershave 100 ml', ta: 'ஆஃப்டர்ஷேவ் 100 மி.லி', kind: 'sell', stock: 5, low: 2, unit: 'pc', cost: 120, price: 220 },
]

const PEOPLE = [
  'Ramesh K', 'Rahul Kumar', 'Sundar M', 'Vignesh S', 'Prakash R', 'Anand K', 'Suresh M', 'Dinesh V',
  'Arjun P', 'Saravanan V', 'Gopi R', 'Mani N', 'Vijay T', 'Naveen J', 'Manoj T', 'Praveen G',
  'Sathish B', 'Hari T', 'Ashok G', 'Bharath B', 'Ganesh L', 'Kumar C', 'Selvam C', 'Raja A',
  'Karthi L', 'Senthil K', 'Bala Murugan', 'Siva Shankar',
].map((n) => [n, 'm'])

// Unisex / ladies salon services (used for 'unisex' and 'women' salons).
const SERVICES_UNISEX = [
  { id: 'u1', name: 'Ladies haircut', ta: 'பெண்கள் முடிவெட்டு', cat: 'hair', mins: 45, price: 350 },
  { id: 'u2', name: 'Men haircut', ta: 'ஆண்கள் முடிவெட்டு', cat: 'hair', mins: 30, price: 180 },
  { id: 'u3', name: 'Kids haircut', ta: 'குழந்தைகள் முடிவெட்டு', cat: 'hair', mins: 20, price: 150 },
  { id: 'u4', name: 'Beard trim', ta: 'தாடி டிரிம்', cat: 'beard', mins: 15, price: 100 },
  { id: 'u5', name: 'Eyebrow threading', ta: 'புருவம் திரெடிங்', cat: 'care', mins: 10, price: 50 },
  { id: 'u6', name: 'Facial', ta: 'ஃபேஷியல்', cat: 'care', mins: 50, price: 900 },
  { id: 'u7', name: 'Hair spa', ta: 'ஹேர் ஸ்பா', cat: 'care', mins: 50, price: 800 },
  { id: 'u8', name: 'Waxing (full arms)', ta: 'வேக்சிங் (முழு கை)', cat: 'care', mins: 30, price: 350 },
  { id: 'u9', name: 'Global hair colour', ta: 'முழு ஹேர் கலர்', cat: 'colour', mins: 90, price: 1800 },
  { id: 'u10', name: 'Manicure', ta: 'மெனிக்யூர்', cat: 'nails', mins: 40, price: 450 },
  { id: 'u11', name: 'Pedicure', ta: 'பெடிக்யூர்', cat: 'nails', mins: 45, price: 550 },
  { id: 'u12', name: 'Party makeup', ta: 'பார்ட்டி மேக்கப்', cat: 'makeup', mins: 60, price: 2500 },
]
const STAFF_UNISEX = [
  { id: 't1', name: 'Priya', role: 'Senior stylist', color: '#c2577f', commission: 30, chair: 1, pin: '5555' },
  { id: 't2', name: 'Ravi', role: 'Barber', color: '#2f7f8f', commission: 25, chair: 2, pin: '6666' },
  { id: 't3', name: 'Nisha', role: 'Beautician', color: '#6b5aa6', commission: 25, chair: 3, pin: '7777' },
]
const PEOPLE_UNISEX = [
  ['Lakshmi R', 'f'], ['Divya S', 'f'], ['Ramesh K', 'm'], ['Meena K', 'f'], ['Anitha V', 'f'], ['Karthik S', 'm'], ['Sangeetha P', 'f'], ['Revathi M', 'f'],
  ['Arun P', 'm'], ['Swathi N', 'f'], ['Deepa R', 'f'], ['Gowtham B', 'm'], ['Kaviya T', 'f'], ['Nandhini J', 'f'], ['Pooja G', 'f'], ['Vijay T', 'm'],
  ['Harini B', 'f'], ['Janani T', 'f'], ['Mohan G', 'm'], ['Bhavya L', 'f'], ['Keerthana C', 'f'], ['Suresh M', 'm'], ['Abinaya A', 'f'], ['Ishwarya L', 'f'],
  ['Saranya K', 'f'], ['Naveen R', 'm'], ['Preethi S', 'f'], ['Dharshini V', 'f'],
]
const MIX_MEN = [['s3'], ['s3'], ['s3'], ['s1'], ['s1'], ['s1'], ['s2'], ['s4'], ['s5'], ['s1', 's6'], ['s3', 's6'], ['s7'], ['s3', 's8'], ['s9'], ['s10'], ['s11'], ['s1', 's4']]
const MIX_F = [['u1'], ['u1'], ['u5'], ['u5', 'u6'], ['u6'], ['u7'], ['u8'], ['u1', 'u7'], ['u10'], ['u11'], ['u10', 'u11'], ['u9'], ['u5']]
const MIX_M = [['u2'], ['u2'], ['u2', 'u4'], ['u4'], ['u3']]

// Demo data for the sample salons. Names are made up; the super admin adds real salons.
const SEEDS = {
  'g1:b1': { seed: 11, type: 'men', staff: STAFF, people: PEOPLE, area: 'Main branch', prefix: 'GPS', scale: 0.8, counterPin: '0000', walkins: [['s3'], ['s1'], ['s5']] },
  'g2:b1': { seed: 41, type: 'unisex', staff: STAFF_UNISEX, people: PEOPLE_UNISEX, area: 'Main branch', prefix: 'ADM', scale: 0.7, counterPin: '9999', walkins: [['u1'], ['u2'], ['u5', 'u6']] },
}
// Salons the super admin has added. One PIN pad for everyone: a PIN opens its own salon,
// so every PIN is unique across all salons (GreenPark 33xx, Adams 44xx).
const DEMO_TENANTS = [
  { id: 'g1', name: 'GreenPark Saloon', tagline: 'Men’s Saloon', type: 'men', owner: '', phone: '', plan: 'multi', status: 'active', ownerPin: '4444', since: '2026-12-30' },
  { id: 'g2', name: 'Adams', tagline: 'Unisex Salon', type: 'unisex', owner: '', phone: '', plan: 'pro', status: 'active', ownerPin: '8888', since: '2026-12-30' },
]
const DEMO_BRANCHES = {
  g1: [{ id: 'b1', area: 'Main branch' }],
  g2: [{ id: 'b1', area: 'Main branch' }],
}

const SALON = {
  name: 'My Salon',
  tagline: 'Salon',
  type: 'men',
  phone: '9876543210',
  area: 'Main branch',
  open: '09:00',
  close: '21:00',
  remindHours: 2,
  winbackDays: 30,
  offer: 10,
  gst: false,
  gstRate: 18,
  gstNo: '',
  prefix: 'SAL',
  openingCash: 1500,
  reviewLink: '',
  ownerPin: '1234',
  counterPin: '0000',
}

const EXPENSE_NOTES = [
  ['Tea & snacks', 'food', 60, 140],
  ['Towel laundry', 'supplies', 150, 300],
  ['Cotton & tissues', 'supplies', 80, 220],
  ['Auto fare', 'travel', 60, 150],
]

function makeSeed(tid, bid, tenant) {
  const cfg = SEEDS[tid + ':' + bid]
  const r = rng(cfg.seed)
  const unisex = cfg.type !== 'men'
  const T = todayStr()
  const now = nowMin()
  const pick = (a) => a[Math.floor(r() * a.length)]
  const services = (unisex ? SERVICES_UNISEX : SERVICES).map((s) => ({ ...s }))
  const svc = Object.fromEntries(services.map((s) => [s.id, s]))
  const staff = cfg.staff.map((s) => ({ ...s, active: true }))
  const products = PRODUCTS.map((p) => ({ ...p }))
  const customers = []
  const appts = []
  const bills = []
  const expenses = []
  const closings = {}
  const attendance = {}

  const servicesFor = (g) => (unisex ? (g === 'f' ? (r() < 0.02 ? ['u12'] : pick(MIX_F)) : pick(MIX_M)) : r() < 0.012 ? ['s12'] : pick(MIX_MEN))
  const prefFor = () => pick([staff[0].id, ...staff.map((x) => x.id)])

  function book(c, date, startMin, status, extra = {}) {
    const ids = servicesFor(c.gender)
    const mins = ids.reduce((n, id) => n + svc[id].mins, 0)
    const price = ids.reduce((n, id) => n + svc[id].price, 0)
    let staffId = prefFor(c.gender)
    if (isBusy(appts, date, staffId, startMin, mins)) {
      const f = freeStaff(appts, staff, date, startMin, mins)
      if (!f) return null
      staffId = f.id
    }
    const a = {
      id: uid('a'),
      custId: c.id,
      serviceIds: ids,
      staffId,
      date,
      start: toHM(startMin),
      mins,
      price,
      status,
      source: pick(['phone', 'phone', 'walkin', 'online']),
      ...extra,
    }
    appts.push(a)
    return a
  }

  // A bill for a finished visit; sometimes with a product sold at the counter.
  function billFor(a) {
    const items = a.serviceIds.map((id) => ({ kind: 'svc', ref: id, name: svc[id].name, price: svc[id].price, qty: 1, staffId: a.staffId }))
    if (r() < 0.14) {
      const p = pick(products.filter((x) => x.kind === 'sell'))
      items.push({ kind: 'prod', ref: p.id, name: p.name, price: p.price, qty: 1, staffId: a.staffId })
    }
    const sub = items.reduce((n, i) => n + i.price * i.qty, 0)
    const discount = r() < 0.12 ? Math.round(sub * 0.1) : 0
    const total = sub - discount
    const m = r()
    const pay = m < 0.58 ? { upi: total } : m < 0.92 ? { cash: total } : { card: total }
    const end = toMin(a.start) + a.mins
    const by = r() < 0.6 ? 'Counter' : staff.find((x) => x.id === a.staffId)?.name || 'Counter'
    const b = { id: uid('b'), date: a.date, time: toHM(Math.min(end, 21 * 60)), custId: a.custId, apptId: a.id, items, sub, discount, gst: 0, total, pay, by }
    bills.push(b)
    a.billId = b.id
    a.price = total
  }

  cfg.people.forEach(([name, gender], i) => {
    const c = {
      id: 'c' + (i + 1),
      name,
      gender,
      phone: tid === 'g1' && i === 0 ? (r(), DEMO_PHONE) : '9' + String(Math.floor(r() * 1e9)).padStart(9, '0'),
      notes: i === 0 ? (unisex ? 'Layer cut, no heat styling. Sensitive scalp.' : 'Short sides, no. 2 machine. Beard: medium fade.') : i % 7 === 0 ? `Prefers ${staff[0].name}. Sensitive skin — no alum.` : '',
      createdAt: addDays(T, -160),
    }
    customers.push(c)
    const every = 16 + Math.floor(r() * 16)
    let ago = i % 4 === 1 ? 33 + Math.floor(r() * 22) : 2 + Math.floor(r() * 20)
    const single = i >= 26
    while (ago < 150) {
      const start = 600 + Math.floor(r() * 36) * 15
      const a = book(c, addDays(T, -ago), start, ago > 3 && r() < 0.06 ? 'noshow' : 'done')
      if (a && a.status === 'done') billFor(a)
      if (single) break
      ago += every + Math.floor(r() * 6)
    }
  })

  // Occasional clients: a busy salon sees many one-time visitors. Their visits fill the
  // last few weeks so the day book and reports look like a real month.
  const F = ['Ajay', 'Bala', 'Chandru', 'Dinesh', 'Ezhil', 'Gokul', 'Hari', 'Inba', 'Jagan', 'Kavin', 'Logesh', 'Mohan', 'Nandha', 'Pandi', 'Ragav', 'Santhosh', 'Tharun', 'Udhay', 'Vasanth', 'Yuvan']
  if (unisex) F.splice(0, 10, 'Aishwarya', 'Bhuvana', 'Chitra', 'Devi', 'Gayathri', 'Hema', 'Indhu', 'Jaya', 'Kala', 'Latha')
  const G = F.map((_, i) => (unisex && i < 10 ? 'f' : 'm'))
  const L = ['K', 'M', 'R', 'S', 'V', 'P']
  for (let ago = 26; ago >= 0; ago--) {
    // Today: only visits that finished before now.
    const room = ago === 0 ? Math.floor((now - 60 - 540) / 15) : 40
    if (room < 1) continue
    const n = Math.round((ago === 0 ? Math.min(14, Math.floor(room / 3)) : 6 + Math.floor(r() * 7)) * cfg.scale)
    for (let k = 0; k < n; k++) {
      const fi = Math.floor(r() * F.length)
      const date = addDays(T, -ago)
      const c = { id: 'c' + (customers.length + 1), name: F[fi] + ' ' + pick(L), gender: G[fi], phone: '9' + String(Math.floor(r() * 1e9)).padStart(9, '0'), notes: '', createdAt: addDays(date, -90) }
      const a = book(c, date, (ago === 0 ? 540 : 600) + Math.floor(r() * room) * 15, 'done')
      if (!a) continue
      customers.push(c)
      billFor(a)
    }
  }

  // Today
  const regulars = customers.filter((_, i) => i % 4 !== 1 && i < 26)
  const todayTimes = [600, 630, 660, 705, 750, 840, 900, 930, 960, 990, 1050, 1080, 1140, 1170]
  todayTimes.forEach((t, k) => {
    const c = regulars[k % regulars.length]
    const a = book(c, T, t, 'booked')
    if (!a) return
    const end = t + a.mins
    if (end <= now) {
      if (k === 3) a.status = 'noshow'
      else {
        a.status = 'done'
        billFor(a)
      }
    } else if (t <= now) a.status = 'inchair'
    else if (k % 2 === 0) {
      a.status = 'confirmed'
      a.remindedAt = new Date().toISOString()
    }
  })
  // Walk-ins waiting right now (no stylist yet).
  ;[
    [customers[26], cfg.walkins[0], 14],
    [customers[27], cfg.walkins[1], 6],
    [customers[25], cfg.walkins[2], 3],
  ].forEach(([c, ids, waited]) => {
    appts.push({
      id: uid('a'),
      custId: c.id,
      serviceIds: ids,
      staffId: null,
      date: T,
      start: toHM(Math.max(0, now - waited)),
      mins: ids.reduce((n, id) => n + svc[id].mins, 0),
      price: ids.reduce((n, id) => n + svc[id].price, 0),
      status: 'waiting',
      source: 'walkin',
    })
  })
  for (let d = 1; d <= 6; d++) {
    const n = 4 + Math.floor(r() * 4)
    for (let k = 0; k < n; k++) {
      const c = regulars[(d * 5 + k) % regulars.length]
      book(c, addDays(T, d), 600 + Math.floor(r() * 36) * 15, r() < 0.3 ? 'confirmed' : 'booked')
    }
  }

  // Expenses, attendance and day closings for the past 60 days.
  for (let ago = 60; ago >= 0; ago--) {
    const date = addDays(T, -ago)
    const nExp = ago === 0 ? 2 : 1 + Math.floor(r() * 2)
    for (let k = 0; k < nExp; k++) {
      const [note, cat, lo, hi] = k === 0 ? EXPENSE_NOTES[0] : pick(EXPENSE_NOTES.slice(1))
      expenses.push({ id: uid('e'), date, note, cat, amt: Math.round((lo + r() * (hi - lo)) / 10) * 10 })
    }
    attendance[date] = Object.fromEntries(staff.map((s) => [s.id, ago > 0 && r() < 0.06 ? 'a' : 'p']))
    if (ago > 0) {
      const cash = bills.filter((b) => b.date === date).reduce((n, b) => n + (b.pay.cash || 0), 0)
      const exp = expenses.filter((e) => e.date === date).reduce((n, e) => n + e.amt, 0)
      const expected = SALON.openingCash + cash - exp
      const diff = r() < 0.15 ? -pick([50, 100, 20]) : 0
      closings[date] = { expected, counted: expected + diff, diff, at: '21:05' }
    }
  }

  const salon = { ...SALON, name: tenant.name, tagline: tenant.tagline, type: tenant.type, phone: tenant.phone, ownerPin: tenant.ownerPin, area: cfg.area, prefix: cfg.prefix, counterPin: cfg.counterPin || SALON.counterPin }
  return { v: 6, tid, bid, seedDate: T, salon, services, staff, products, customers, appts, bills, expenses, closings, attendance, winback: {} }
}

// A new salon or branch with no visits yet. `from`: copy services and settings from this branch.
function makeEmpty(tid, bid, info, from) {
  const tenant = info.tenant || {}
  const type = from?.salon.type || tenant.type || 'men'
  const salon = from
    ? { ...from.salon }
    : { ...SALON, name: tenant.name || 'My Salon', tagline: tenant.tagline || '', type, phone: tenant.phone || '', ownerPin: tenant.ownerPin || '1234' }
  return {
    v: 6,
    tid,
    bid,
    seedDate: todayStr(),
    salon: { ...salon, area: info.area || 'Main branch', phone: info.phone || salon.phone, prefix: info.prefix || (salon.name.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || 'SL') + Math.floor(Math.random() * 90 + 10), counterPin: String(Math.floor(Math.random() * 9000) + 1000) },
    services: from ? from.services.map((x) => ({ ...x })) : (type === 'men' ? SERVICES : SERVICES_UNISEX).map((x) => ({ ...x })),
    staff: [],
    products: PRODUCTS.map((x) => ({ ...x, stock: from ? 0 : x.stock })),
    customers: [],
    appts: [],
    bills: [],
    expenses: [],
    closings: {},
    attendance: {},
    winback: {},
  }
}

// Demo data is anchored to "today": on a later day, move every date forward so the diary is never empty.
function rollForward(s) {
  const T = todayStr()
  if (!s.seedDate || s.seedDate === T) return s
  const n = daysBetween(s.seedDate, T)
  if (n <= 0) return s
  const mapKeys = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [addDays(k, n), v]))
  return {
    ...s,
    seedDate: T,
    appts: s.appts.map((a) => ({ ...a, date: addDays(a.date, n) })),
    bills: s.bills.map((b) => ({ ...b, date: addDays(b.date, n) })),
    expenses: s.expenses.map((e) => ({ ...e, date: addDays(e.date, n) })),
    customers: s.customers.map((c) => ({ ...c, createdAt: addDays(c.createdAt, n) })),
    closings: mapKeys(s.closings),
    attendance: mapKeys(s.attendance),
    winback: Object.fromEntries(Object.entries(s.winback || {}).map(([k, v]) => [k, addDays(v, n)])),
  }
}

const readJSON = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k))
  } catch {
    return null
  }
}

export function readTenants() {
  const t = readJSON(TENANTS_KEY)
  return Array.isArray(t) && t.length ? t : DEMO_TENANTS
}
const tenantOf = (tid) => readTenants().find((t) => t.id === tid) || DEMO_TENANTS[0]

// Data of one branch of one salon (each branch is saved separately in this browser).
export function loadBranch(tid, bid) {
  const s = readJSON(dataKey(tid, bid))
  if (s && s.v === 6) return rollForward(s)
  const fresh = SEEDS[tid + ':' + bid] ? makeSeed(tid, bid, tenantOf(tid)) : makeEmpty(tid, bid, { tenant: tenantOf(tid) })
  localStorage.setItem(dataKey(tid, bid), JSON.stringify(fresh))
  return fresh
}

export function readBranches(tid) {
  const b = readJSON(branchesKey(tid))
  if (Array.isArray(b) && b.length) return b
  const t = tenantOf(tid)
  return (DEMO_BRANCHES[tid] || [{ id: 'b1', area: 'Main branch' }]).map((x) => ({ ...x, name: t.name }))
}
const firstBranch = (tid) => {
  const list = readBranches(tid)
  const cur = localStorage.getItem(curBranchKey(tid))
  return list.some((b) => b.id === cur) ? cur : list[0].id
}

// Today's numbers for one branch's data (used by the owner's all-branches view).
export function branchToday(d) {
  const T = todayStr()
  const bills = d.bills.filter((b) => b.date === T)
  const month = T.slice(0, 7)
  return {
    total: bills.reduce((n, b) => n + b.total, 0),
    customers: new Set(bills.map((b) => b.custId || b.id)).size,
    month: d.bills.filter((b) => b.date.startsWith(month)).reduce((n, b) => n + b.total, 0),
    inChair: d.appts.filter((a) => a.date === T && a.status === 'inchair').length,
    waiting: d.appts.filter((a) => a.date === T && a.status === 'waiting').length,
    chairs: d.staff.filter((x) => x.active !== false).length,
  }
}

export const OPEN_STATUSES = ['booked', 'confirmed', 'waiting', 'inchair']

const Ctx = createContext(null)

export function StoreProvider({ children }) {
  const [tenants, setTenants] = useState(readTenants)
  const [s, setS] = useState(() => {
    const cur = localStorage.getItem(CUR_TENANT)
    const tid = readTenants().some((t) => t.id === cur) ? cur : readTenants()[0].id
    return loadBranch(tid, firstBranch(tid))
  })
  const [branches, setBranches] = useState(() => readBranches(s.tid))
  useEffect(() => {
    localStorage.setItem(dataKey(s.tid, s.bid), JSON.stringify(s))
    localStorage.setItem(CUR_TENANT, s.tid)
    localStorage.setItem(curBranchKey(s.tid), s.bid)
  }, [s])
  useEffect(() => {
    localStorage.setItem(TENANTS_KEY, JSON.stringify(tenants))
  }, [tenants])

  const api = useMemo(() => {
    const T = todayStr()
    const svcById = Object.fromEntries(s.services.map((x) => [x.id, x]))
    const staffById = Object.fromEntries(s.staff.map((x) => [x.id, x]))
    const custById = Object.fromEntries(s.customers.map((x) => [x.id, x]))
    const prodById = Object.fromEntries(s.products.map((x) => [x.id, x]))

    const stats = {}
    for (const c of s.customers) stats[c.id] = { visits: 0, spent: 0, last: null, next: null, noshows: 0 }
    for (const a of s.appts) {
      const st = stats[a.custId]
      if (!st) continue
      if (a.status === 'done') {
        st.visits++
        st.spent += a.price
        if (!st.last || a.date > st.last) st.last = a.date
      } else if (a.status === 'noshow') st.noshows++
      else if ((a.status === 'booked' || a.status === 'confirmed') && a.date >= T) {
        if (!st.next || a.date < st.next.date || (a.date === st.next.date && a.start < st.next.start)) st.next = a
      }
    }

    const dueForVisit = s.customers
      .filter((c) => {
        const st = stats[c.id]
        if (!st.last || st.next) return false
        if (daysBetween(st.last, T) < s.salon.winbackDays) return false
        const sent = s.winback[c.id]
        return !sent || daysBetween(sent, T) >= 30
      })
      .sort((a, b) => (stats[a.id].last < stats[b.id].last ? -1 : 1))

    const lowStock = s.products.filter((p) => p.stock <= p.low)
    const billNo = (b) => `${s.salon.prefix}-${String(s.bills.indexOf(b) + 1001)}`

    // Totals for a set of bills.
    const sumBills = (list) => {
      const t = { total: 0, cash: 0, upi: 0, card: 0, count: list.length, discount: 0, gst: 0 }
      for (const b of list) {
        t.total += b.total
        t.cash += b.pay.cash || 0
        t.upi += b.pay.upi || 0
        t.card += b.pay.card || 0
        t.discount += b.discount || 0
        t.gst += b.gst || 0
      }
      return t
    }

    // Service sales and commission per staff member between two dates (inclusive).
    const staffEarnings = (from, to) => {
      const out = Object.fromEntries(s.staff.map((x) => [x.id, { services: 0, sales: 0, products: 0, commission: 0, clients: new Set() }]))
      for (const b of s.bills) {
        if (b.date < from || b.date > to) continue
        for (const i of b.items) {
          const o = out[i.staffId]
          if (!o) continue
          if (i.kind === 'svc') {
            o.services += i.qty
            o.sales += i.price * i.qty
          } else o.products += i.price * i.qty
          o.clients.add(b.id)
        }
      }
      for (const st of s.staff) {
        const o = out[st.id]
        o.commission = Math.round((o.sales * (st.commission || 0)) / 100)
        o.clients = o.clients.size
      }
      return out
    }

    const set = (fn) => setS((prev) => ({ ...prev, ...fn(prev) }))

    const tenant = tenants.find((t) => t.id === s.tid) || tenantOf(s.tid)
    const saveBranches = (list) => {
      localStorage.setItem(branchesKey(s.tid), JSON.stringify(list))
      setBranches(list)
    }
    return {
      ...s,
      tenantId: s.tid,
      tenant,
      tenants,
      branchId: s.bid,
      branches,
      // --- Super admin: salons (tenants) ---
      switchTenant(tid) {
        if (tid === s.tid) return
        setBranches(readBranches(tid))
        setS(loadBranch(tid, firstBranch(tid)))
      },
      addTenant(info) {
        const id = uid('g')
        const t = { status: 'trial', plan: 'starter', since: todayStr(), ...info, id }
        const list = [{ id: 'b1', name: t.name, area: info.area || 'Main branch' }]
        localStorage.setItem(branchesKey(id), JSON.stringify(list))
        localStorage.setItem(dataKey(id, 'b1'), JSON.stringify(makeEmpty(id, 'b1', { tenant: t, area: info.area })))
        setTenants((x) => [...x, t])
        return id
      },
      updateTenant(id, patch) {
        setTenants((x) => x.map((t) => (t.id === id ? { ...t, ...patch } : t)))
        // Keep the shop's own settings in step (name, owner PIN, phone).
        const sp = {}
        for (const k of ['name', 'tagline', 'ownerPin', 'phone']) if (patch[k] !== undefined) sp[k] = patch[k]
        if (!Object.keys(sp).length) return
        for (const b of id === s.tid ? branches : readBranches(id)) {
          if (id === s.tid && b.id === s.bid) continue
          const d = loadBranch(id, b.id)
          localStorage.setItem(dataKey(id, b.id), JSON.stringify({ ...d, salon: { ...d.salon, ...sp } }))
        }
        if (id === s.tid) setS((p) => ({ ...p, salon: { ...p.salon, ...sp } }))
      },
      // Summary of a whole salon for the super admin.
      tenantSummary(tid) {
        const list = tid === s.tid ? branches : readBranches(tid)
        const sum = { branches: list.length, today: 0, month: 0, staff: 0, customers: 0 }
        for (const b of list) {
          const d = tid === s.tid && b.id === s.bid ? s : loadBranch(tid, b.id)
          const x = branchToday(d)
          sum.today += x.total
          sum.month += x.month
          sum.staff += d.staff.length
          sum.customers += d.customers.length
        }
        return sum
      },
      branch: branches.find((b) => b.id === s.bid) || { id: s.bid, name: s.salon.name, area: s.salon.area },
      // Data of any branch; the open one comes from memory.
      dataOf: (bid) => (bid === s.bid ? s : loadBranch(s.tid, bid)),
      switchBranch(bid) {
        if (bid !== s.bid) setS(loadBranch(s.tid, bid))
      },
      addBranch(info) {
        const id = uid('b')
        localStorage.setItem(dataKey(s.tid, id), JSON.stringify(makeEmpty(s.tid, id, info, s)))
        saveBranches([...branches, { id, name: info.name || s.salon.name, area: info.area || '' }])
        return id
      },
      svcById,
      staffById,
      custById,
      prodById,
      stats,
      dueForVisit,
      lowStock,
      billNo,
      sumBills,
      staffEarnings,
      svcName: (id, lang) => (lang === 'ta' && svcById[id]?.ta) || svcById[id]?.name || '',
      prodName: (id, lang) => (lang === 'ta' && prodById[id]?.ta) || prodById[id]?.name || '',
      addAppt(a) {
        const id = uid('a')
        set((p) => ({ appts: [...p.appts, { status: 'booked', source: 'phone', ...a, id }] }))
        return id
      },
      updateAppt(id, patch) {
        set((p) => ({ appts: p.appts.map((a) => (a.id === id ? { ...a, ...patch } : a)) }))
      },
      addCustomer(c) {
        const id = uid('c')
        set((p) => ({ customers: [...p.customers, { notes: '', gender: 'm', createdAt: todayStr(), ...c, id }] }))
        return id
      },
      updateCustomer(id, patch) {
        set((p) => ({ customers: p.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)) }))
      },
      // Save a bill: reduces stock for products sold and closes the linked visit.
      addBill(b) {
        const id = uid('b')
        const bill = { ...b, id, date: todayStr(), time: toHM(nowMin()) }
        set((p) => {
          const sold = {}
          for (const i of bill.items) if (i.kind === 'prod') sold[i.ref] = (sold[i.ref] || 0) + i.qty
          const main = Object.entries(bill.pay).sort((x, y) => y[1] - x[1])[0]?.[0] || 'cash'
          return {
            bills: [...p.bills, bill],
            products: p.products.map((x) => (sold[x.id] ? { ...x, stock: Math.max(0, x.stock - sold[x.id]) } : x)),
            appts: bill.apptId
              ? p.appts.map((a) => (a.id === bill.apptId ? { ...a, status: 'done', billId: id, price: bill.total, paid: main } : a))
              : p.appts,
          }
        })
        return id
      },
      setSalon(patch) {
        set((p) => ({ salon: { ...p.salon, ...patch } }))
        if (patch.name || patch.area !== undefined)
          saveBranches(branches.map((b) => (b.id === s.bid ? { ...b, name: patch.name ?? b.name, area: patch.area ?? b.area } : b)))
        if (patch.name || patch.ownerPin || patch.phone) setTenants((x) => x.map((t) => (t.id === s.tid ? { ...t, name: patch.name ?? t.name, ownerPin: patch.ownerPin ?? t.ownerPin } : t)))
      },
      saveService(x) {
        set((p) =>
          x.id && p.services.some((v) => v.id === x.id)
            ? { services: p.services.map((v) => (v.id === x.id ? { ...v, ...x } : v)) }
            : { services: [...p.services, { cat: 'hair', ...x, id: uid('s') }] },
        )
      },
      removeService(id) {
        set((p) => ({ services: p.services.filter((v) => v.id !== id) }))
      },
      saveStaff(x) {
        set((p) =>
          x.id && p.staff.some((v) => v.id === x.id)
            ? { staff: p.staff.map((v) => (v.id === x.id ? { ...v, ...x } : v)) }
            : { staff: [...p.staff, { active: true, color: '#8a6d5a', commission: 25, ...x, id: uid('t') }] },
        )
      },
      setAttendance(date, staffId, val) {
        set((p) => ({ attendance: { ...p.attendance, [date]: { ...(p.attendance[date] || {}), [staffId]: val } } }))
      },
      saveProduct(x) {
        set((p) =>
          x.id && p.products.some((v) => v.id === x.id)
            ? { products: p.products.map((v) => (v.id === x.id ? { ...v, ...x } : v)) }
            : { products: [...p.products, { kind: 'use', unit: 'pc', low: 2, ...x, id: uid('p') }] },
        )
      },
      adjustStock(id, delta) {
        set((p) => ({ products: p.products.map((v) => (v.id === id ? { ...v, stock: Math.max(0, v.stock + delta) } : v)) }))
      },
      addExpense(e) {
        set((p) => ({ expenses: [...p.expenses, { cat: 'other', ...e, id: uid('e'), date: todayStr() }] }))
      },
      removeExpense(id) {
        set((p) => ({ expenses: p.expenses.filter((e) => e.id !== id) }))
      },
      closeDay(date, rec) {
        set((p) => ({ closings: { ...p.closings, [date]: { ...rec, at: toHM(nowMin()) } } }))
      },
      reopenDay(date) {
        set((p) => {
          const c = { ...p.closings }
          delete c[date]
          return { closings: c }
        })
      },
      markWinback(custId) {
        set((p) => ({ winback: { ...p.winback, [custId]: todayStr() } }))
      },
      reset() {
        setS(SEEDS[s.tid + ':' + s.bid] ? makeSeed(s.tid, s.bid, tenant) : makeEmpty(s.tid, s.bid, { tenant, area: s.salon.area }))
      },
    }
  }, [s, branches, tenants])

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)

export const isNow = (a) => a.status === 'inchair'
