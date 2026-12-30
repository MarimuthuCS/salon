import { useMemo, useState } from 'react'
import { useAuth } from '../auth'
import Icon from '../Icon'
import { useLang } from '../i18n'
import { cleanPhone, daysBetween, fmtDate, fmtTime, rupee, todayStr, waLink } from '../lib'
import { useStore } from '../store'
import { useSheets } from './sheets'
import { Avatar, Empty, Sheet, StatusChip, toast } from './ui'

export default function Customers() {
  const store = useStore()
  const { t, lang } = useLang()
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const [openId, setOpenId] = useState(null)
  const [adding, setAdding] = useState(false)
  const T = todayStr()
  const { user } = useAuth()
  // A barber sees only the customers he has served, with only his own visits and amounts.
  const mine = user.role === 'staff' ? user.staffId : null
  const stats = useMemo(() => (mine ? statsFor(store, mine) : store.stats), [store, mine])
  const customers = mine ? store.customers.filter((c) => stats[c.id]) : store.customers
  const due = new Set(store.dueForVisit.filter((c) => stats[c.id]).map((c) => c.id))

  const FILTERS = [
    ['all', 'All', customers.length],
    ['reg', 'Regulars', customers.filter((c) => stats[c.id].visits >= 4).length],
    ['due', 'Due for visit', due.size],
    ['new', 'New', customers.filter((c) => stats[c.id].visits <= 1).length],
  ]

  const list = customers
    .filter((c) => {
      const st = stats[c.id]
      if (filter === 'reg' && st.visits < 4) return false
      if (filter === 'due' && !due.has(c.id)) return false
      if (filter === 'new' && st.visits > 1) return false
      const s = q.trim().toLowerCase()
      return !s || c.name.toLowerCase().includes(s) || c.phone.includes(cleanPhone(s) || '#')
    })
    .sort((a, b) => (stats[b.id].last || '').localeCompare(stats[a.id].last || ''))

  return (
    <div className="page">
      <div className="page-hd">
        <div>
          <span className="eyebrow">{t('{n} customers', { n: customers.length })}</span>
          <h1>{mine ? t('My customers') : t('Customers')}</h1>
        </div>
        <button className="btn btn-primary" onClick={() => setAdding(true)}><Icon name="plus" size={18} /> <span className="hide-xs">{t('Add customer')}</span></button>
      </div>

      <div className="toolbar">
        <div className="search grow">
          <Icon name="search" size={18} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search name or mobile')} />
        </div>
        <div className="chips-row scroll">
          {FILTERS.map(([k, l, n]) => (
            <button key={k} className={'chip-btn' + (filter === k ? ' on' : '')} onClick={() => setFilter(k)}>
              {t(l)} <i className="count">{n}</i>
            </button>
          ))}
        </div>
      </div>

      <div className="card flush">
        {list.length === 0 ? (
          <Empty icon="users" title={t('No customers found')} text={t('Try another name or number.')} />
        ) : (
          <ul className="cust-list">
            {list.map((c) => {
              const st = stats[c.id]
              return (
                <li key={c.id}>
                  <button onClick={() => setOpenId(c.id)}>
                    <Avatar name={c.name} size={42} />
                    <span className="grow cl-main">
                      <b>{c.name}{st.visits >= 8 && <Icon name="star" size={13} className="vip" />}</b>
                      <span className="muted small">
                        {!st.last ? t('No visits yet') : st.last === T ? t('Visited today') : t('Last visit {n} days ago', { n: daysBetween(st.last, T) })}
                      </span>
                    </span>
                    <span className="cl-tags">
                      {st.next ? (
                        <span className="chip st-confirmed"><Icon name="calendar" size={12} /> &nbsp;{st.next.date === T ? t('Today') : fmtDate(st.next.date, lang, { day: 'numeric', month: 'short' })}</span>
                      ) : due.has(c.id) ? (
                        <span className="chip st-due">{t('Due')}</span>
                      ) : null}
                    </span>
                    <span className="cl-num hide-xs">
                      <b>{st.visits}</b>
                      <small>{t('visits')}</small>
                    </span>
                    <span className="cl-num hide-xs">
                      <b>{rupee(st.spent)}</b>
                      <small>{t('spent')}</small>
                    </span>
                    <Icon name="chevR" size={18} className="muted" />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {openId && <Profile id={openId} mine={mine} st={stats[openId] || store.stats[openId]} onClose={() => setOpenId(null)} />}
      {adding && <AddCustomer onClose={() => setAdding(false)} onDone={(id) => { setAdding(false); setOpenId(id) }} />}
    </div>
  )
}

// Visits, spend and next booking per customer, counting only one barber's work.
function statsFor(store, staffId) {
  const T = todayStr()
  const out = {}
  for (const a of store.appts) {
    if (a.staffId !== staffId) continue
    const st = (out[a.custId] ||= { visits: 0, spent: 0, last: null, next: null, noshows: 0 })
    if (a.status === 'done') {
      st.visits++
      st.spent += a.price
      if (!st.last || a.date > st.last) st.last = a.date
    } else if (a.status === 'noshow') st.noshows++
    else if ((a.status === 'booked' || a.status === 'confirmed') && a.date >= T) {
      if (!st.next || a.date + a.start < st.next.date + st.next.start) st.next = a
    }
  }
  return out
}

function Profile({ id, mine, st, onClose }) {
  const store = useStore()
  const { t, lang } = useLang()
  const { openBooking, openAppt } = useSheets()
  const c = store.custById[id]
  const [notes, setNotes] = useState(c?.notes || '')
  if (!c) return null
  const history = store.appts.filter((a) => a.custId === id && (!mine || a.staffId === mine)).sort((a, b) => (a.date + a.start < b.date + b.start ? 1 : -1))
  const doneVisits = history.filter((a) => a.status === 'done').map((a) => a.date).sort()
  let avgGap = null
  if (doneVisits.length > 1) avgGap = Math.round(daysBetween(doneVisits[0], doneVisits[doneVisits.length - 1]) / (doneVisits.length - 1))
  const favSvc = (() => {
    const n = {}
    history.filter((a) => a.status === 'done').forEach((a) => a.serviceIds.forEach((s) => (n[s] = (n[s] || 0) + 1)))
    const top = Object.entries(n).sort((a, b) => b[1] - a[1])[0]
    return top ? store.svcName(top[0], lang) : '—'
  })()

  return (
    <Sheet open onClose={onClose} title={t('Customer')} wide>
      <div className="prof-hd">
        <Avatar name={c.name} size={60} />
        <div className="grow">
          <h3>{c.name}</h3>
          <span className="muted">+91 {c.phone}</span>
        </div>
      </div>
      <div className="act-grid three">
        <button className="btn btn-primary" onClick={() => { onClose(); openBooking({ custId: id }) }}><Icon name="calendar" size={18} /> {t('Book')}</button>
        <a className="btn btn-soft" href={`tel:+91${c.phone}`}><Icon name="phone" size={18} /> {t('Call')}</a>
        <a className="btn btn-wa" href={waLink(c.phone, '')} target="_blank" rel="noopener"><Icon name="whatsapp" size={18} /> WhatsApp</a>
      </div>

      <div className="prof-stats">
        <div><b>{st.visits}</b><span>{t('visits')}</span></div>
        <div><b>{rupee(st.spent)}</b><span>{t('spent')}</span></div>
        <div><b>{avgGap ? t('{n} days', { n: avgGap }) : '—'}</b><span>{t('comes every')}</span></div>
        <div><b className="clip">{favSvc}</b><span>{t('favourite')}</span></div>
      </div>

      <label className="field">
        <span>{t('Notes')}</span>
        <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('e.g. no. 2 machine on sides, prefers Murugan')} />
      </label>
      {notes !== (c.notes || '') && (
        <button className="btn btn-soft btn-sm" onClick={() => { store.updateCustomer(id, { notes }); toast(t('Notes saved')) }}>{t('Save notes')}</button>
      )}

      <h4 className="sub-hd">{mine ? t('My visits with this customer') : t('Visit history')}</h4>
      {history.length === 0 ? (
        <p className="muted">{t('No visits yet')}</p>
      ) : (
        <ul className="hist">
          {history.slice(0, 12).map((a) => (
            <li key={a.id}>
              <button onClick={() => { onClose(); openAppt(a.id) }}>
                <span className="hist-date">
                  <b>{fmtDate(a.date, 'en', { day: 'numeric' })}</b>
                  <small>{fmtDate(a.date, lang, { month: 'short' })}</small>
                </span>
                <span className="grow">
                  <b>{a.serviceIds.map((x) => store.svcName(x, lang)).join(' + ')}</b>
                  <span className="muted small">{fmtTime(a.start)} · {store.staffById[a.staffId]?.name}</span>
                </span>
                <span className="ag-end">
                  <StatusChip appt={a} />
                  <span className="ag-price">{rupee(a.price)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  )
}

function AddCustomer({ onClose, onDone }) {
  const store = useStore()
  const { t } = useLang()
  const [f, setF] = useState({ name: '', phone: '', gender: store.salon.type === 'men' ? 'm' : 'f', notes: '' })
  const [err, setErr] = useState('')
  const save = () => {
    if (!f.name.trim()) return setErr(t('Enter the customer name'))
    const phone = cleanPhone(f.phone)
    if (phone.length !== 10) return setErr(t('Enter a 10-digit mobile number'))
    if (store.customers.some((c) => c.phone === phone)) return setErr(t('This number is already saved'))
    const id = store.addCustomer({ ...f, name: f.name.trim(), phone })
    toast(t('Customer added'))
    onDone(id)
  }
  return (
    <Sheet
      open
      onClose={onClose}
      title={t('Add customer')}
      footer={
        <>
          {err && <span className="form-err">{err}</span>}
          <button className="btn btn-primary" onClick={save}><Icon name="check" size={18} /> {t('Save')}</button>
        </>
      }
    >
      <label className="field"><span>{t('Name')}</span><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus /></label>
      <label className="field"><span>{t('Mobile number')}</span><input inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="98765 43210" /></label>
      {store.salon.type !== 'men' && (
        <div className="seg">
          {[['f', 'Female'], ['m', 'Male']].map(([k, l]) => (
            <button key={k} className={f.gender === k ? 'on' : ''} onClick={() => setF({ ...f, gender: k })}>{t(l)}</button>
          ))}
        </div>
      )}
      <label className="field"><span>{t('Notes')}</span><textarea rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></label>
    </Sheet>
  )
}
