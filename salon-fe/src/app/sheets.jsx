import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import Icon from '../Icon'
import { useLang } from '../i18n'
import { addDays, cleanPhone, fmtDate, fmtTime, freeSlots, freeStaff, nowMin, rupee, todayStr, toHM, toMin, waLink } from '../lib'
import { useAuth } from '../auth'
import { useStore } from '../store'
import { apptText, billText } from './msg'
import { Avatar, Sheet, StatusChip, toast } from './ui'

const Ctx = createContext(null)
export const useSheets = () => useContext(Ctx)

export function SheetsProvider({ children }) {
  const [open, setOpen] = useState(null) // { kind, ...props }
  const value = useMemo(
    () => ({
      openBooking: (preset = {}) => setOpen({ kind: 'booking', preset }),
      openAppt: (id) => setOpen({ kind: 'appt', id }),
      openBill: (preset = {}) => setOpen({ kind: 'bill', preset }),
      openReceipt: (id) => setOpen({ kind: 'receipt', id }),
      openWalkin: () => setOpen({ kind: 'walkin' }),
      openActions: () => setOpen({ kind: 'actions' }),
    }),
    [],
  )
  const close = () => setOpen(null)
  return (
    <Ctx.Provider value={value}>
      {children}
      {open?.kind === 'booking' && <BookingSheet preset={open.preset} onClose={close} />}
      {open?.kind === 'appt' && <ApptSheet id={open.id} onClose={close} />}
      {open?.kind === 'bill' && <BillSheet preset={open.preset} onClose={close} />}
      {open?.kind === 'receipt' && <ReceiptSheet id={open.id} onClose={close} />}
      {open?.kind === 'walkin' && <WalkinSheet onClose={close} />}
      {open?.kind === 'actions' && <ActionsSheet onClose={close} />}
    </Ctx.Provider>
  )
}

/* ---------- The + button: what do you want to do? ---------- */

function ActionsSheet({ onClose }) {
  const { t } = useLang()
  const { openWalkin, openBooking, openBill } = useSheets()
  const items = [
    ['users', 'Walk-in customer', 'Add to the waiting queue', openWalkin],
    ['calendar', 'New booking', 'For later today or another day', () => openBooking()],
    ['receipt', 'Quick bill', 'Bill a service or product now', () => openBill()],
  ]
  return (
    <Sheet open onClose={onClose} title={t('Add')}>
      <ul className="action-list">
        {items.map(([ic, l, d, fn]) => (
          <li key={l}>
            <button onClick={fn}>
              <span className="action-ic"><Icon name={ic} size={22} /></span>
              <span className="grow"><b>{t(l)}</b><span className="muted small">{t(d)}</span></span>
              <Icon name="chevR" size={18} className="muted" />
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  )
}

/* ---------- Customer picker shared by booking, walk-in and bill ---------- */

function CustomerPicker({ custId, setCustId, nc, setNc, isNew, setIsNew, optional = false, locked = false }) {
  const store = useStore()
  const { t } = useLang()
  const [query, setQuery] = useState('')
  const cust = custId ? store.custById[custId] : null
  const matches = query.trim()
    ? store.customers
        .filter((c) => c.name.toLowerCase().includes(query.toLowerCase()) || c.phone.includes(cleanPhone(query) || '#'))
        .slice(0, 5)
    : []

  if (cust)
    return (
      <div className="picked">
        <Avatar name={cust.name} size={38} />
        <div className="grow">
          <b>{cust.name}</b>
          <span className="muted">+91 {cust.phone} · {t('{n} visits', { n: store.stats[cust.id].visits })}</span>
        </div>
        {!locked && <button className="btn btn-ghost btn-sm" onClick={() => setCustId(null)}>{t('Change')}</button>}
      </div>
    )
  if (isNew)
    return (
      <div className="grid-2">
        <label className="field">
          <span>{t('Name')}</span>
          <input value={nc.name} onChange={(e) => setNc({ ...nc, name: e.target.value })} autoFocus />
        </label>
        <label className="field">
          <span>{t('Mobile number')}{optional && <em className="opt"> · {t('optional')}</em>}</span>
          <input inputMode="tel" value={nc.phone} onChange={(e) => setNc({ ...nc, phone: e.target.value })} placeholder="98765 43210" />
        </label>
        {store.salon.type !== 'men' && (
          <div className="seg">
            {[['f', 'Female'], ['m', 'Male']].map(([k, l]) => (
              <button key={k} className={nc.gender === k ? 'on' : ''} onClick={() => setNc({ ...nc, gender: k })}>{t(l)}</button>
            ))}
          </div>
        )}
        <button className="btn btn-ghost btn-sm" onClick={() => setIsNew(false)}>{t('Search existing customer')}</button>
      </div>
    )
  return (
    <>
      <div className="search">
        <Icon name="search" size={18} />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('Search name or mobile')} />
      </div>
      {matches.length > 0 && (
        <ul className="pick-list">
          {matches.map((c) => (
            <li key={c.id}>
              <button onClick={() => setCustId(c.id)}>
                <Avatar name={c.name} size={32} />
                <span className="grow"><b>{c.name}</b><span className="muted">+91 {c.phone}</span></span>
                <span className="muted small">{t('{n} visits', { n: store.stats[c.id].visits })}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <button
        className="btn btn-soft btn-sm self-start"
        onClick={() => {
          setIsNew(true)
          const digits = cleanPhone(query)
          setNc({ name: digits.length >= 5 ? '' : query, phone: digits.length >= 5 ? digits : '', gender: store.salon.type === 'men' ? 'm' : 'f' })
        }}
      >
        <Icon name="plus" size={16} /> {t('New customer')}
      </button>
    </>
  )
}

// Returns the chosen or newly created customer id, or an error message.
function resolveCustomer(store, t, { custId, isNew, nc, optional }) {
  if (custId) return { id: custId }
  if (!isNew) return optional ? { id: null } : { err: t('Choose a customer') }
  if (!nc.name.trim()) return optional && !cleanPhone(nc.phone) ? { id: null } : { err: t('Enter the customer name') }
  const phone = cleanPhone(nc.phone)
  if (phone && phone.length !== 10) return { err: t('Enter a 10-digit mobile number') }
  if (!phone && !optional) return { err: t('Enter a 10-digit mobile number') }
  const existing = phone && store.customers.find((c) => c.phone === phone)
  if (existing) return { id: existing.id }
  return { id: store.addCustomer({ name: nc.name.trim(), phone, gender: store.salon.type === 'men' ? 'm' : nc.gender }) }
}

function ServiceGrid({ ids, toggle }) {
  const store = useStore()
  const { t, lang } = useLang()
  return (
    <div className="svc-grid">
      {store.services.map((s) => (
        <button key={s.id} className={'svc' + (ids.includes(s.id) ? ' on' : '')} onClick={() => toggle(s.id)} aria-pressed={ids.includes(s.id)}>
          <span className="svc-name">{store.svcName(s.id, lang)}</span>
          <span className="svc-meta">{rupee(s.price)} · {t('{n} min', { n: s.mins })}</span>
          <span className="svc-tick"><Icon name="check" size={13} stroke={2.6} /></span>
        </button>
      ))}
    </div>
  )
}

/* ---------- New booking / reschedule ---------- */

function BookingSheet({ preset, onClose }) {
  const store = useStore()
  const { t, lang } = useLang()
  const { openAppt } = useSheets()
  const editing = preset.editId ? store.appts.find((a) => a.id === preset.editId) : null

  const [custId, setCustId] = useState(preset.custId || editing?.custId || null)
  const [isNew, setIsNew] = useState(false)
  const [nc, setNc] = useState({ name: '', phone: '', gender: 'f' })
  const [serviceIds, setServiceIds] = useState(preset.serviceIds || editing?.serviceIds || [])
  const [staffId, setStaffId] = useState(preset.staffId || editing?.staffId || 'any')
  const [date, setDate] = useState(preset.date || editing?.date || todayStr())
  const [start, setStart] = useState(preset.start || editing?.start || null)
  const [source, setSource] = useState(editing?.source || 'phone')
  const [err, setErr] = useState('')

  const mins = serviceIds.reduce((n, id) => n + (store.svcById[id]?.mins || 0), 0)
  const price = serviceIds.reduce((n, id) => n + (store.svcById[id]?.price || 0), 0)
  const slots = useMemo(
    () =>
      freeSlots({
        appts: store.appts,
        staff: store.staff,
        date,
        staffId,
        mins: mins || 30,
        open: store.salon.open,
        close: store.salon.close,
        excludeId: editing?.id,
      }),
    [store.appts, store.staff, date, staffId, mins, store.salon.open, store.salon.close, editing?.id],
  )
  useEffect(() => {
    if (start && !slots.includes(start)) setStart(null)
  }, [slots, start])

  const days = Array.from({ length: 14 }, (_, i) => addDays(todayStr(), i))
  const groups = [
    ['Morning', slots.filter((s) => toMin(s) < 720)],
    ['Afternoon', slots.filter((s) => toMin(s) >= 720 && toMin(s) < 1020)],
    ['Evening', slots.filter((s) => toMin(s) >= 1020)],
  ]
  const toggle = (id) => setServiceIds((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]))

  function save() {
    setErr('')
    if (!custId && !isNew) return setErr(t('Choose a customer'))
    if (!serviceIds.length) return setErr(t('Choose at least one service'))
    if (!start) return setErr(t('Choose a time'))
    const sid = staffId === 'any' ? freeStaff(store.appts, store.staff, date, toMin(start), mins, editing?.id)?.id : staffId
    if (!sid) return setErr(t('Nobody is free at that time'))
    const c = resolveCustomer(store, t, { custId, isNew, nc })
    if (c.err) return setErr(c.err)
    const rec = { custId: c.id, serviceIds, staffId: sid, date, start, mins, price, source }
    const when = `${fmtDate(date, lang)}, ${fmtTime(start)}`
    if (editing) {
      store.updateAppt(editing.id, { ...rec, status: 'booked', remindedAt: null })
      toast(t('Booking moved to {when}', { when }))
      openAppt(editing.id)
    } else {
      const id = store.addAppt(rec)
      toast(t('Booked for {when}', { when }))
      openAppt(id)
    }
  }

  return (
    <Sheet
      open
      wide
      onClose={onClose}
      title={editing ? t('Change booking') : t('New booking')}
      footer={
        <>
          <div className="ft-sum">
            <b>{price ? rupee(price) : '—'}</b>
            <span>{mins ? t('{n} min', { n: mins }) : t('No service chosen')}</span>
          </div>
          {err && <span className="form-err">{err}</span>}
          <button className="btn btn-primary" onClick={save}>
            {editing ? t('Save changes') : t('Confirm booking')}
          </button>
        </>
      }
    >
      <section className="fsec">
        <h4>{t('Customer')}</h4>
        <CustomerPicker {...{ custId, setCustId, nc, setNc, isNew, setIsNew }} locked={!!editing} />
      </section>
      <section className="fsec">
        <h4>{t('Services')}</h4>
        <ServiceGrid ids={serviceIds} toggle={toggle} />
      </section>
      <section className="fsec">
        <h4>{t('Stylist, date and time')}</h4>
        <div className="chips-row scroll">
          <button className={'chip-btn' + (staffId === 'any' ? ' on' : '')} onClick={() => setStaffId('any')}>{t('Anyone free')}</button>
          {store.staff.filter((s) => s.active !== false).map((s) => (
            <button key={s.id} className={'chip-btn' + (staffId === s.id ? ' on' : '')} onClick={() => setStaffId(s.id)}>
              <i className="dot" style={{ background: s.color }} /> {s.name}
            </button>
          ))}
        </div>
        <div className="day-strip">
          {days.map((d) => (
            <button key={d} className={'day' + (d === date ? ' on' : '')} onClick={() => setDate(d)}>
              <span>{d === todayStr() ? t('Today') : fmtDate(d, lang, { weekday: 'short' })}</span>
              <b>{fmtDate(d, 'en', { day: 'numeric' })}</b>
            </button>
          ))}
        </div>
        {slots.length === 0 ? (
          <p className="muted">{t('No free time on this day. Try another day or stylist.')}</p>
        ) : (
          groups.map(([label, list]) =>
            list.length ? (
              <div key={label} className="slot-group">
                <span className="slot-label">{t(label)}</span>
                <div className="slots">
                  {list.map((s) => (
                    <button key={s} className={'slot' + (s === start ? ' on' : '')} onClick={() => setStart(s)}>{fmtTime(s)}</button>
                  ))}
                </div>
              </div>
            ) : null,
          )
        )}
        <div className="seg seg-sm self-start">
          {[['phone', 'Phone call'], ['walkin', 'Walk-in'], ['online', 'Online']].map(([k, l]) => (
            <button key={k} className={source === k ? 'on' : ''} onClick={() => setSource(k)}>{t(l)}</button>
          ))}
        </div>
      </section>
    </Sheet>
  )
}

/* ---------- Walk-in: fastest path – services, barber, done. Name and mobile are optional. ---------- */

function WalkinSheet({ onClose }) {
  const store = useStore()
  const { t, lang } = useLang()
  const { user } = useAuth()
  const [ids, setIds] = useState([])
  const [staffId, setStaffId] = useState(user?.role === 'staff' ? user.staffId : null)
  const [phone, setPhone] = useState('')
  const [name, setName] = useState('')
  const [err, setErr] = useState('')
  const T = todayStr()
  const now = nowMin()
  const mins = ids.reduce((n, id) => n + (store.svcById[id]?.mins || 0), 0) || 30
  const price = ids.reduce((n, id) => n + (store.svcById[id]?.price || 0), 0)
  const att = store.attendance[T] || {}
  const busyUntil = (sid) => {
    const mine = store.appts.filter((a) => a.date === T && a.staffId === sid && (a.status === 'inchair' || ((a.status === 'booked' || a.status === 'confirmed') && toMin(a.start) < now + mins)))
    return mine.reduce((m, a) => Math.max(m, toMin(a.start) + a.mins), now)
  }
  const digits = cleanPhone(phone)
  const known = digits.length === 10 ? store.customers.find((c) => c.phone === digits) : null
  const knownStats = known ? store.stats[known.id] : null
  const lastSvc = known ? store.appts.filter((a) => a.custId === known.id && a.status === 'done').sort((a, b) => (a.date < b.date ? 1 : -1))[0] : null
  const freeNow = staffId && busyUntil(staffId) <= now && !store.appts.some((a) => a.date === T && a.status === 'inchair' && a.staffId === staffId)

  function save(startNow) {
    setErr('')
    if (!ids.length) return setErr(t('Choose at least one service'))
    if (digits && digits.length !== 10) return setErr(t('Enter a 10-digit mobile number'))
    let custId = known?.id || null
    if (!custId && (name.trim() || digits)) custId = store.addCustomer({ name: name.trim() || t('Walk-in'), phone: digits, gender: 'm' })
    store.addAppt({
      custId,
      serviceIds: ids,
      staffId,
      date: T,
      start: toHM(now),
      mins,
      price,
      status: startNow ? 'inchair' : 'waiting',
      source: 'walkin',
    })
    toast(startNow ? t('Service started') : t('Added to the queue'))
    onClose()
  }

  return (
    <Sheet
      open
      wide
      onClose={onClose}
      title={t('Walk-in customer')}
      footer={
        <>
          <div className="ft-sum">
            <b>{price ? rupee(price) : '—'}</b>
            <span>{ids.length ? t('{n} min', { n: mins }) : t('No service chosen')}</span>
          </div>
          {err && <span className="form-err">{err}</span>}
          {freeNow ? (
            <>
              <button className="btn btn-soft" onClick={() => save(false)}>{t('Queue')}</button>
              <button className="btn btn-primary" onClick={() => save(true)}><Icon name="scissors" size={18} /> {t('Start now')}</button>
            </>
          ) : (
            <button className="btn btn-primary" onClick={() => save(false)}>{t('Add to queue')}</button>
          )}
        </>
      }
    >
      <section className="fsec">
        <h4>{t('Services')}</h4>
        <ServiceGrid ids={ids} toggle={(id) => setIds((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]))} />
      </section>
      <section className="fsec">
        <h4>{t('Who will do it?')}</h4>
        <div className="free-list">
          <button className={'free' + (staffId === null ? ' on' : '')} onClick={() => setStaffId(null)}>
            <b>{t('First free')}</b>
            <span className="muted small">{t('Whoever is free next')}</span>
          </button>
          {store.staff.filter((s) => s.active !== false && att[s.id] !== 'a').map((s) => {
            const wait = Math.max(0, busyUntil(s.id) - now)
            return (
              <button key={s.id} className={'free' + (staffId === s.id ? ' on' : '')} onClick={() => setStaffId(s.id)}>
                <span className="free-top"><i className="dot" style={{ background: s.color }} /> <b>{s.name}</b></span>
                <span className={'small ' + (wait ? 'muted' : 'ok-text')}>{wait ? t('Free in {n} min', { n: wait }) : t('Free now')}</span>
              </button>
            )
          })}
        </div>
      </section>
      <section className="fsec">
        <h4>{t('Customer')} <em className="opt">{t('optional')}</em></h4>
        <div className="grid-2">
          <label className="field">
            <span>{t('Mobile number')}</span>
            <input inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98765 43210" />
          </label>
          {!known && (
            <label className="field">
              <span>{t('Name')}</span>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('Leave empty for a quick walk-in')} />
            </label>
          )}
        </div>
        {known && (
          <div className="picked welcome">
            <Avatar name={known.name} size={38} />
            <div className="grow">
              <b>{t('Welcome back, {name}', { name: known.name })}</b>
              <span className="muted">
                {t('{n} visits', { n: knownStats.visits })}
                {lastSvc && ' · ' + t('last: {svc}', { svc: lastSvc.serviceIds.map((x) => store.svcName(x, lang)).join(' + ') })}
              </span>
            </div>
            {lastSvc && !ids.length && <button className="btn btn-soft btn-sm" onClick={() => setIds(lastSvc.serviceIds)}>{t('Same again')}</button>}
          </div>
        )}
        {known?.notes && <p className="note"><Icon name="star" size={14} /> {known.notes}</p>}
      </section>
    </Sheet>
  )
}

/* ---------- Bill (point of sale) ---------- */

function BillSheet({ preset, onClose }) {
  const store = useStore()
  const { t, lang } = useLang()
  const { openReceipt } = useSheets()
  const appt = preset.apptId ? store.appts.find((a) => a.id === preset.apptId) : null
  const [custId, setCustId] = useState(appt?.custId || preset.custId || null)
  const [isNew, setIsNew] = useState(false)
  const [nc, setNc] = useState({ name: '', phone: '', gender: 'f' })
  const { user } = useAuth()
  const defStaff = appt?.staffId || (user?.role === 'staff' ? user.staffId : store.staff.find((s) => s.active !== false)?.id)
  const [items, setItems] = useState(
    () => appt?.serviceIds.map((id) => ({ kind: 'svc', ref: id, name: store.svcById[id].name, price: store.svcById[id].price, qty: 1, staffId: defStaff })) || [],
  )
  const [tab, setTab] = useState('svc')
  const [disc, setDisc] = useState({ type: 'pct', val: 0 })
  const [mode, setMode] = useState('upi')
  const [split, setSplit] = useState({ cash: '', upi: '' })
  const [err, setErr] = useState('')

  const sub = items.reduce((n, i) => n + i.price * i.qty, 0)
  const discount = Math.min(sub, Math.round(disc.type === 'pct' ? (sub * disc.val) / 100 : disc.val || 0))
  const taxable = sub - discount
  const gst = store.salon.gst ? Math.round((taxable * store.salon.gstRate) / 100) : 0
  const total = taxable + gst
  const splitCash = Number(split.cash) || 0
  const splitUpi = Math.max(0, total - splitCash)

  const add = (kind, ref) => {
    const src = kind === 'svc' ? store.svcById[ref] : store.prodById[ref]
    setItems((v) => {
      const i = v.findIndex((x) => x.kind === kind && x.ref === ref)
      if (i >= 0) return v.map((x, k) => (k === i ? { ...x, qty: x.qty + 1 } : x))
      return [...v, { kind, ref, name: src.name, price: src.price, qty: 1, staffId: defStaff }]
    })
  }
  const setQty = (k, q) => setItems((v) => (q <= 0 ? v.filter((_, i) => i !== k) : v.map((x, i) => (i === k ? { ...x, qty: q } : x))))
  const setItemStaff = (k, sid) => setItems((v) => v.map((x, i) => (i === k ? { ...x, staffId: sid } : x)))
  const itemName = (i) => (i.kind === 'svc' ? store.svcName(i.ref, lang) : store.prodName(i.ref, lang)) || i.name

  function save() {
    setErr('')
    if (!items.length) return setErr(t('Add at least one item'))
    const c = resolveCustomer(store, t, { custId, isNew, nc, optional: true })
    if (c.err) return setErr(c.err)
    const pay = mode === 'split' ? { cash: splitCash, upi: splitUpi } : { [mode]: total }
    const id = store.addBill({ custId: c.id, apptId: appt?.id || null, items, sub, discount, gst, total, pay, by: user?.name || 'Owner' })
    toast(t('Bill saved · {amt}', { amt: rupee(total) }))
    openReceipt(id)
  }

  const sellable = store.products.filter((p) => p.kind === 'sell')

  return (
    <Sheet
      open
      wide
      onClose={onClose}
      title={t('New bill')}
      footer={
        <>
          <div className="ft-sum">
            <b>{rupee(total)}</b>
            <span>{t('{n} items', { n: items.reduce((n, i) => n + i.qty, 0) })}</span>
          </div>
          {err && <span className="form-err">{err}</span>}
          <button className="btn btn-primary" onClick={save}>{t('Save bill')}</button>
        </>
      }
    >
      <section className="fsec">
        <h4>{t('Customer')} <em className="opt">{t('optional')}</em></h4>
        <CustomerPicker {...{ custId, setCustId, nc, setNc, isNew, setIsNew }} optional locked={!!appt} />
      </section>

      <section className="fsec">
        <h4>{t('Items')}</h4>
        {items.length === 0 ? (
          <p className="muted small">{t('Tap a service or product below to add it.')}</p>
        ) : (
          <ul className="bill-items">
            {items.map((i, k) => (
              <li key={i.kind + i.ref}>
                <div className="bi-main">
                  <b>{itemName(i)}</b>
                  <select value={i.staffId || ''} onChange={(e) => setItemStaff(k, e.target.value)} aria-label={t('Done by')}>
                    {store.staff.map((s) => <option key={s.id} value={s.id}>{t('by {name}', { name: s.name })}</option>)}
                  </select>
                </div>
                <div className="qty">
                  <button onClick={() => setQty(k, i.qty - 1)} aria-label="−">−</button>
                  <span>{i.qty}</span>
                  <button onClick={() => setQty(k, i.qty + 1)} aria-label="+">+</button>
                </div>
                <b className="bi-amt">{rupee(i.price * i.qty)}</b>
              </li>
            ))}
          </ul>
        )}
        <div className="seg seg-sm self-start">
          <button className={tab === 'svc' ? 'on' : ''} onClick={() => setTab('svc')}>{t('Services')}</button>
          <button className={tab === 'prod' ? 'on' : ''} onClick={() => setTab('prod')}>{t('Products')}</button>
        </div>
        <div className="add-grid">
          {(tab === 'svc' ? store.services : sellable).map((x) => (
            <button key={x.id} className="add-tile" onClick={() => add(tab, x.id)}>
              <span>{tab === 'svc' ? store.svcName(x.id, lang) : store.prodName(x.id, lang)}</span>
              <b>{rupee(x.price)}</b>
              {tab === 'prod' && <small className={x.stock <= x.low ? 'warn-text' : 'muted'}>{t('{n} in stock', { n: x.stock })}</small>}
            </button>
          ))}
        </div>
      </section>

      <section className="fsec">
        <h4>{t('Discount')}</h4>
        <div className="chips-row">
          {[0, 5, 10, 15, 20].map((p) => (
            <button key={p} className={'chip-btn' + (disc.type === 'pct' && disc.val === p ? ' on' : '')} onClick={() => setDisc({ type: 'pct', val: p })}>
              {p ? p + '%' : t('None')}
            </button>
          ))}
          <label className="amt-input">
            ₹<input inputMode="numeric" placeholder={t('Amount')} value={disc.type === 'amt' ? disc.val || '' : ''} onChange={(e) => setDisc({ type: 'amt', val: Number(e.target.value.replace(/\D/g, '')) })} />
          </label>
        </div>
        <dl className="totals">
          <div><dt>{t('Subtotal')}</dt><dd>{rupee(sub)}</dd></div>
          {discount > 0 && <div><dt>{t('Discount')}</dt><dd>− {rupee(discount)}</dd></div>}
          {store.salon.gst && <div><dt>GST {store.salon.gstRate}%</dt><dd>{rupee(gst)}</dd></div>}
          <div className="grand"><dt>{t('Total')}</dt><dd>{rupee(total)}</dd></div>
        </dl>
      </section>

      <section className="fsec">
        <h4>{t('Payment')}</h4>
        <div className="pay-modes">
          {[['upi', 'UPI', 'qr'], ['cash', 'Cash', 'rupee'], ['card', 'Card', 'card'], ['split', 'Split', 'split']].map(([k, l, ic]) => (
            <button key={k} className={'pay-mode' + (mode === k ? ' on' : '')} onClick={() => setMode(k)}>
              <Icon name={ic} size={22} />
              <span>{t(l)}</span>
            </button>
          ))}
        </div>
        {mode === 'split' && (
          <div className="grid-2 tight">
            <label className="field"><span>{t('Cash')}</span><input inputMode="numeric" value={split.cash} onChange={(e) => setSplit({ ...split, cash: e.target.value.replace(/\D/g, '') })} /></label>
            <label className="field"><span>UPI</span><input readOnly value={splitUpi} /></label>
          </div>
        )}
      </section>
    </Sheet>
  )
}

/* ---------- Receipt ---------- */

function ReceiptSheet({ id, onClose }) {
  const store = useStore()
  const { t, lang } = useLang()
  const b = store.bills.find((x) => x.id === id)
  if (!b) return null
  const c = b.custId ? store.custById[b.custId] : null
  const payText = Object.entries(b.pay)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k === 'upi' ? 'UPI' : t(k === 'cash' ? 'Cash' : 'Card')} ${rupee(v)}`)
    .join(' + ')
  return (
    <Sheet
      open
      onClose={onClose}
      title={t('Receipt')}
      footer={
        <>
          <button className="btn btn-ghost" onClick={() => window.print()}><Icon name="print" size={18} /> {t('Print')}</button>
          {c?.phone ? (
            <a className="btn btn-wa" href={waLink(c.phone, billText(store, b, lang))} target="_blank" rel="noopener">
              <Icon name="whatsapp" size={18} /> {t('Send bill')}
            </a>
          ) : null}
          <button className="btn btn-primary" onClick={onClose}>{t('Done')}</button>
        </>
      }
    >
      <div className="receipt" id="print-area">
        <div className="rc-hd">
          <span className="rc-check"><Icon name="check" size={26} stroke={2.6} /></span>
          <b>{rupee(b.total)}</b>
          <span className="muted">{payText}</span>
        </div>
        <div className="rc-salon">
          <b>{store.salon.name}</b>
          <span>{store.salon.area} · +91 {store.salon.phone}</span>
          {store.salon.gst && store.salon.gstNo && <span>GSTIN {store.salon.gstNo}</span>}
        </div>
        <div className="rc-meta">
          <span>{t('Bill')} {store.billNo(b)}</span>
          <span>{fmtDate(b.date, lang)} · {fmtTime(b.time)}</span>
        </div>
        {b.by && <div className="rc-meta"><span>{t('Billed by {name}', { name: t(b.by) })}</span></div>}
        {c && <div className="rc-meta"><span>{c.name}</span><span>{c.phone && '+91 ' + c.phone}</span></div>}
        <ul className="rc-items">
          {b.items.map((i, k) => (
            <li key={k}>
              <span className="grow">
                {(i.kind === 'svc' ? store.svcName(i.ref, lang) : store.prodName(i.ref, lang)) || i.name}
                {i.qty > 1 && ` × ${i.qty}`}
                <small>{store.staffById[i.staffId]?.name}</small>
              </span>
              <b>{rupee(i.price * i.qty)}</b>
            </li>
          ))}
        </ul>
        <dl className="totals">
          <div><dt>{t('Subtotal')}</dt><dd>{rupee(b.sub)}</dd></div>
          {b.discount > 0 && <div><dt>{t('Discount')}</dt><dd>− {rupee(b.discount)}</dd></div>}
          {b.gst > 0 && <div><dt>GST</dt><dd>{rupee(b.gst)}</dd></div>}
          <div className="grand"><dt>{t('Total')}</dt><dd>{rupee(b.total)}</dd></div>
        </dl>
        <p className="rc-thanks">{t('Thank you! Visit again.')}</p>
      </div>
    </Sheet>
  )
}

/* ---------- Visit details and next step ---------- */

function ApptSheet({ id, onClose }) {
  const store = useStore()
  const { t, lang } = useLang()
  const { openBill, openBooking, openReceipt } = useSheets()
  const { user } = useAuth()
  const [pickStaff, setPickStaff] = useState(false)
  const a = store.appts.find((x) => x.id === id)
  if (!a) return null
  const c = store.custById[a.custId]
  const st = store.stats[a.custId] || { visits: 0, spent: 0, noshows: 0 }
  const staff = store.staffById[a.staffId]
  const end = toMin(a.start) + a.mins
  const isFuture = a.status === 'booked' || a.status === 'confirmed'
  const isToday = a.date === todayStr()

  const startService = (sid) => {
    store.updateAppt(a.id, { status: 'inchair', staffId: sid, start: isToday ? toHM(nowMin()) : a.start })
    setPickStaff(false)
    toast(t('Service started'))
  }
  const sendReminder = () => {
    window.open(waLink(c.phone, apptText('reminder', store, a, lang)), '_blank', 'noopener')
    store.updateAppt(a.id, { remindedAt: new Date().toISOString() })
    toast(t('Reminder opened in WhatsApp'))
  }

  return (
    <Sheet open onClose={onClose} title={c?.name || t('Visit')}>
      <div className="appt-hero" style={{ '--tone': staff?.color || '#8e8e93' }}>
        <div className="ah-time">
          <b>{fmtTime(a.start)}</b>
          <span>{t('to')} {fmtTime(toHM(end))}</span>
        </div>
        <div className="ah-main">
          <span className="muted small">{isToday ? t('Today') : fmtDate(a.date, lang, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
          <b>{a.serviceIds.map((x) => store.svcName(x, lang)).join(' + ')}</b>
          <span className="muted small">{staff ? t('with {name}', { name: staff.name }) : t('Stylist not assigned')} · {rupee(a.price)}</span>
        </div>
        <StatusChip appt={a} />
      </div>

      {c && (
        <div className="cust-row">
          <Avatar name={c.name} size={44} />
          <div className="grow">
            <b>{t('{n} visits', { n: st.visits })} · {rupee(st.spent)}</b>
            <span className="muted">
              {c.phone ? '+91 ' + c.phone : t('No mobile number')}
              {st.noshows > 0 && <> · <span className="warn-text">{t('{n} no-shows', { n: st.noshows })}</span></>}
            </span>
          </div>
          {c.phone && <a className="icon-btn" href={`tel:+91${c.phone}`} aria-label={t('Call')}><Icon name="phone" size={18} /></a>}
          {c.phone && <a className="icon-btn wa" href={waLink(c.phone, '')} target="_blank" rel="noopener" aria-label="WhatsApp"><Icon name="whatsapp" size={18} /></a>}
        </div>
      )}
      {c?.notes && <p className="note"><Icon name="star" size={14} /> {c.notes}</p>}

      {pickStaff ? (
        <div className="fsec">
          <h4>{t('Who will do it?')}</h4>
          <div className="free-list">
            {store.staff.filter((s) => s.active !== false && (store.attendance[todayStr()] || {})[s.id] !== 'a').map((s) => (
              <button key={s.id} className="free" onClick={() => startService(s.id)}>
                <span className="free-top"><i className="dot" style={{ background: s.color }} /> <b>{s.name}</b></span>
                <span className="muted small">{t(s.role)}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="act-stack">
          {a.status === 'inchair' && (
            <button className="btn btn-primary btn-lg" onClick={() => openBill({ apptId: a.id })}><Icon name="receipt" size={20} /> {t('Bill & take payment')}</button>
          )}
          {a.status === 'waiting' && (
            <button className="btn btn-primary btn-lg" onClick={() => (a.staffId ? startService(a.staffId) : user?.role === 'staff' ? startService(user.staffId) : setPickStaff(true))}>
              <Icon name="scissors" size={20} /> {t('Start service')}
            </button>
          )}
          {isFuture && isToday && (
            <button className="btn btn-primary btn-lg" onClick={() => { store.updateAppt(a.id, { status: 'waiting' }); toast(t('Checked in')) }}>
              <Icon name="check" size={20} /> {t('Customer arrived')}
            </button>
          )}
          {a.status === 'done' && a.billId && (
            <button className="btn btn-primary btn-lg" onClick={() => openReceipt(a.billId)}><Icon name="receipt" size={20} /> {t('View bill')}</button>
          )}
          <div className="act-grid">
            {isFuture && c?.phone && (
              <button className="btn btn-wa" onClick={sendReminder}><Icon name="whatsapp" size={18} /> {a.remindedAt ? t('Send again') : t('Send reminder')}</button>
            )}
            {isFuture && <button className="btn btn-soft" onClick={() => openBooking({ editId: a.id })}><Icon name="calendar" size={18} /> {t('Change time')}</button>}
            {(a.status === 'done' || a.status === 'noshow' || a.status === 'cancelled') && (
              <button
                className="btn btn-soft"
                onClick={() => openBooking({ custId: a.custId, serviceIds: a.serviceIds, staffId: a.staffId || 'any', date: a.status === 'done' ? addDays(todayStr(), 28) : todayStr() })}
              >
                <Icon name="calendar" size={18} /> {a.status === 'done' ? t('Book next visit') : t('Book again')}
              </button>
            )}
            {a.status === 'done' && c?.phone && (
              <a className="btn btn-wa" href={waLink(c.phone, apptText('thanks', store, a, lang))} target="_blank" rel="noopener"><Icon name="whatsapp" size={18} /> {t('Send thank-you')}</a>
            )}
            {isFuture && <button className="btn btn-ghost" onClick={() => { store.updateAppt(a.id, { status: 'noshow' }); toast(t('Marked as no-show')) }}>{t('No-show')}</button>}
            {(isFuture || a.status === 'waiting') && (
              <button className="btn btn-ghost danger" onClick={() => { store.updateAppt(a.id, { status: 'cancelled' }); toast(t('Booking cancelled')) }}>
                {a.status === 'waiting' ? t('Left without service') : t('Cancel booking')}
              </button>
            )}
          </div>
        </div>
      )}
    </Sheet>
  )
}
