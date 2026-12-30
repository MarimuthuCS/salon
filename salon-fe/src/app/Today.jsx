import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../Icon'
import { useAuth } from '../auth'
import { useLang } from '../i18n'
import { fmtDate, fmtTime, nowMin, rupee, todayStr, toHM, toMin } from '../lib'
import { useStore } from '../store'
import { bookingLink } from './msg'
import { useSheets } from './sheets'
import { AllBranchesCard } from './Branches'
import { Avatar, StatusChip, toast } from './ui'

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

export function copyLink(t) {
  const link = bookingLink()
  navigator.clipboard?.writeText(link).then(
    () => toast(t('Booking link copied')),
    () => toast(link),
  )
}

// Who should this barber take next: his own walk-ins first, then anyone not yet assigned.
export function nextFor(store, staffId) {
  const T = todayStr()
  const w = store.appts.filter((a) => a.date === T && a.status === 'waiting').sort((a, b) => (a.start < b.start ? -1 : 1))
  return w.find((a) => a.staffId === staffId) || w.find((a) => !a.staffId) || null
}

export function startWith(store, a, staffId, t) {
  store.updateAppt(a.id, { status: 'inchair', staffId, start: toHM(nowMin()) })
  toast(t('Service started'))
}

function useToday() {
  const store = useStore()
  const { t, lang } = useLang()
  const T = todayStr()
  const now = nowMin()
  const today = store.appts.filter((a) => a.date === T)
  const byStart = (a, b) => (a.start < b.start ? -1 : 1)
  return {
    store, t, lang, T, now,
    inChair: today.filter((a) => a.status === 'inchair').sort(byStart),
    waiting: today.filter((a) => a.status === 'waiting').sort(byStart),
    coming: today.filter((a) => a.status === 'booked' || a.status === 'confirmed').sort(byStart),
    done: today.filter((a) => a.status === 'done'),
    bills: store.bills.filter((b) => b.date === T),
    name: (a) => store.custById[a.custId]?.name || t('Walk-in'),
    svcs: (a) => a.serviceIds.map((x) => store.svcName(x, lang)).join(' + '),
    waited: (a) => Math.max(0, now - toMin(a.start)),
    left: (a) => toMin(a.start) + a.mins - now,
  }
}

export default function Today() {
  const { user } = useAuth()
  return user.role === 'staff' ? <MyChair /> : <Board />
}

/* ---------- Owner and counter phone: the whole shop at a glance ---------- */

function Board() {
  const d = useToday()
  const { store, t, lang, T, inChair, waiting, coming, done, bills, name, svcs, waited } = d
  const { can } = useAuth()
  const { openAppt, openWalkin, openBill } = useSheets()
  const sum = store.sumBills(bills)
  const closed = store.closings[T]
  const toRemind = coming.filter((a) => !a.remindedAt && toMin(a.start) > d.now)
  const custToday = new Set(bills.map((b) => b.custId || b.id)).size
  const present = store.staff.filter((s) => s.active !== false && (store.attendance[T] || {})[s.id] !== 'a').length
  // Give each free chair a different waiting customer: his own walk-ins first, then the queue in order.
  const nextBy = {}
  {
    const taken = new Set()
    const free = store.staff.filter((s) => s.active !== false && (store.attendance[T] || {})[s.id] !== 'a' && !inChair.some((a) => a.staffId === s.id))
    for (const s of free) {
      const own = waiting.find((a) => a.staffId === s.id && !taken.has(a.id))
      if (own) { nextBy[s.id] = own; taken.add(own.id) }
    }
    for (const s of free) {
      if (nextBy[s.id]) continue
      const any = waiting.find((a) => !a.staffId && !taken.has(a.id))
      if (any) { nextBy[s.id] = any; taken.add(any.id) }
    }
  }

  const alerts = [
    can('reminders') && toRemind.length > 0 && { to: '/app/reminders', icon: 'whatsapp', tone: 'green', text: t('{n} reminders to send', { n: toRemind.length }) },
    can('stock') && store.lowStock.length > 0 && { to: '/app/stock', icon: 'box', tone: 'orange', text: t('{n} products running low', { n: store.lowStock.length }) },
    can('reminders') && store.dueForVisit.length > 0 && { to: '/app/reminders', icon: 'gift', tone: 'pink', text: t('{n} customers due for a visit', { n: store.dueForVisit.length }) },
  ].filter(Boolean)

  return (
    <div className="page">
      <header className="large-title">
        <span className="eyebrow">{fmtDate(T, lang, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
        <h1>{t(greeting())}</h1>
      </header>

      <div className="cols">
        <div className="col-main">
          <Link to="/app/daybook" className="money-card">
            <div className="mc-top">
              <span>{t('Collected today')}{store.branches.length > 1 ? ' · ' + (store.branch.area || '') : ''}</span>
              <span className={'mc-tag' + (closed ? ' ok' : '')}>{closed ? t('Day closed') : t('Day open')}</span>
            </div>
            <b className="mc-amt">{rupee(sum.total)}</b>
            <div className="mc-split">
              <span><i className="dot" style={{ background: '#64d2ff' }} /> UPI {rupee(sum.upi)}</span>
              <span><i className="dot" style={{ background: '#30d158' }} /> {t('Cash')} {rupee(sum.cash)}</span>
              {sum.card > 0 && <span><i className="dot" style={{ background: '#bf5af2' }} /> {t('Card')} {rupee(sum.card)}</span>}
            </div>
            <div className="mc-foot">
              <span>{t('{n} customers', { n: custToday })} · {t('{n} services', { n: done.reduce((n, a) => n + a.serviceIds.length, 0) })}</span>
              <span className="mc-link">{t('Day book')} <Icon name="chevR" size={16} /></span>
            </div>
          </Link>

          {can('branches') && <AllBranchesCard />}

          <section className="group">
            <div className="group-hd">
              <h2>{t('Chairs')}</h2>
              <span className="muted small">{t('{a} busy · {b} free', { a: inChair.length, b: Math.max(0, present - inChair.length) })}</span>
            </div>
            {present === 0 && store.staff.length === 0 && (
              <Link to="/app/settings" className="card empty-line tap"><Icon name="users" size={20} /><span>{t('No barbers yet. Add them in Settings → Barbers.')}</span></Link>
            )}
            <div className="chairs">
              {store.staff.filter((s) => s.active !== false).map((s) => (
                <ChairCard key={s.id} s={s} d={d} next={nextBy[s.id]} onOpen={openAppt} onBill={(a) => openBill({ apptId: a.id })} />
              ))}
            </div>
          </section>

          <section className="group">
            <div className="group-hd">
              <h2>{t('Waiting')} {waiting.length > 0 && <span className="count">{waiting.length}</span>}</h2>
              <button className="btn btn-accent btn-sm" onClick={openWalkin}><Icon name="plus" size={16} /> {t('Walk-in')}</button>
            </div>
            {waiting.length === 0 ? (
              <button className="card empty-line tap" onClick={openWalkin}>
                <Icon name="users" size={20} />
                <span>{t('Nobody waiting. Tap to add a walk-in.')}</span>
              </button>
            ) : (
              <ul className="card list">
                {waiting.map((a, i) => (
                  <li key={a.id}>
                    <button className="row" onClick={() => openAppt(a.id)}>
                      <span className="token">{i + 1}</span>
                      <span className="grow">
                        <b>{name(a)}</b>
                        <span className="muted small clip">{svcs(a)}{a.staffId ? ' · ' + t('for {name}', { name: store.staffById[a.staffId]?.name }) : ''}</span>
                      </span>
                      <span className="row-end">
                        <span className={'chip ' + (waited(a) >= 15 ? 'st-noshow' : 'st-waiting')}>{t('{n} min', { n: waited(a) })}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {alerts.length > 0 && (
            <ul className="card list alerts">
              {alerts.map((al) => (
                <li key={al.text}>
                  <Link to={al.to} className="row">
                    <span className={'sq-ic ' + al.tone}><Icon name={al.icon} size={18} /></span>
                    <span className="grow"><b>{al.text}</b></span>
                    <Icon name="chevR" size={18} className="muted" />
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <ComingUp d={d} onOpen={openAppt} />
        </div>

        <div className="col-side">
          {can('staff') && (
            <section className="group">
              <div className="group-hd">
                <h2>{t('Team today')}</h2>
                <Link to="/app/staff" className="link">{t('Staff')}</Link>
              </div>
              <ul className="card list">
                {store.staff.filter((s) => s.active !== false).map((s) => {
                  const mine = bills.flatMap((b) => b.items.filter((i) => i.staffId === s.id && i.kind === 'svc'))
                  const sales = mine.reduce((n, i) => n + i.price * i.qty, 0)
                  return (
                    <li key={s.id}>
                      <Link to="/app/staff" className="row">
                        <Avatar name={s.name} size={38} color={s.color} />
                        <span className="grow">
                          <b>{s.name}</b>
                          <span className="muted small">{mine.length === 1 ? t('1 service') : t('{n} services', { n: mine.length })}</span>
                        </span>
                        <span className="row-end"><b className="small">{rupee(sales)}</b></span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          <div className="quick-grid">
            <button className="quick" onClick={() => openBill()}><Icon name="receipt" size={22} /><span>{t('Quick bill')}</span></button>
            <Link className="quick" to="/app/daybook"><Icon name="book" size={22} /><span>{t('Close the day')}</span></Link>
            {can('reports') && <Link className="quick" to="/app/reports"><Icon name="chart" size={22} /><span>{t('Reports')}</span></Link>}
            <button className="quick" onClick={() => copyLink(t)}><Icon name="link" size={22} /><span>{t('Booking link')}</span></button>
          </div>
        </div>
      </div>
    </div>
  )
}

function ChairCard({ s, d, next, onOpen, onBill }) {
  const { store, t, T, inChair, waiting, name, svcs, left } = d
  const a = inChair.find((x) => x.staffId === s.id)
  const absent = (store.attendance[T] || {})[s.id] === 'a'
  const state = absent ? 'off' : a ? 'busy' : 'free'
  return (
    <div className={'chair ' + state} style={{ '--c': s.color }}>
      <div className="chair-hd">
        <span className="chair-no">{s.chair || '·'}</span>
        <b>{s.name}</b>
        <span className="chair-state">{absent ? t('Absent') : a ? t('Busy') : t('Free')}</span>
      </div>
      {a ? (
        <>
          <button className="chair-body" onClick={() => onOpen(a.id)}>
            <b className="clip">{name(a)}</b>
            <span className="muted small clip">{svcs(a)}</span>
            <span className="small strong accent-text">{left(a) > 0 ? t('{n} min left', { n: left(a) }) : t('Finishing')}</span>
            <span className="bar"><i style={{ width: Math.min(100, Math.max(4, (1 - left(a) / a.mins) * 100)) + '%' }} /></span>
          </button>
          <button className="btn btn-primary btn-sm wide-btn" onClick={() => onBill(a)}><Icon name="receipt" size={16} /> {t('Bill')} {rupee(a.price)}</button>
        </>
      ) : absent ? (
        <p className="muted small chair-body">{t('Not in today')}</p>
      ) : next ? (
        <>
          <p className="chair-body small"><span className="muted">{t('Next')}:</span> <b>{name(next)}</b><span className="muted clip">{svcs(next)}</span></p>
          <button className="btn btn-accent btn-sm wide-btn" onClick={() => startWith(store, next, s.id, t)}><Icon name="scissors" size={16} /> {t('Take next')}</button>
        </>
      ) : (
        <p className="muted small chair-body">{t('Ready for the next customer')}</p>
      )}
    </div>
  )
}

function ComingUp({ d, onOpen, mineOnly }) {
  const { store, t, coming, name, svcs } = d
  const list = mineOnly ? coming.filter((a) => a.staffId === mineOnly) : coming
  const [all, setAll] = useState(false)
  const shown = all ? list : list.slice(0, 4)
  return (
    <section className="group">
      <div className="group-hd">
        <h2>{mineOnly ? t('My bookings today') : t('Coming up')}</h2>
        <Link to="/app/calendar" className="link">{t('Calendar')}</Link>
      </div>
      {list.length === 0 ? (
        <div className="card empty-line"><Icon name="calendar" size={20} /><span>{t('No more bookings today.')}</span></div>
      ) : (
        <ul className="card list">
          {shown.map((a) => {
            const s = store.staffById[a.staffId]
            return (
              <li key={a.id}>
                <button className="row" onClick={() => onOpen(a.id)}>
                  <span className="time-col">
                    <b>{fmtTime(a.start).replace(/ (AM|PM)/, '')}</b>
                    <small>{fmtTime(a.start).slice(-2)}</small>
                  </span>
                  <span className="vbar" style={{ background: s?.color }} />
                  <span className="grow">
                    <b>{name(a)}</b>
                    <span className="muted small clip">{svcs(a)}{mineOnly ? '' : ' · ' + (s?.name || '')}</span>
                  </span>
                  <span className="row-end">
                    <StatusChip appt={a} />
                    <span className="small strong">{rupee(a.price)}</span>
                  </span>
                </button>
              </li>
            )
          })}
          {list.length > 4 && (
            <li>
              <button className="row more-row" onClick={() => setAll(!all)}>
                {all ? t('Show less') : t('See all {n} bookings', { n: list.length })}
                <Icon name="chevR" size={16} className={all ? 'up' : 'down'} />
              </button>
            </li>
          )}
        </ul>
      )}
    </section>
  )
}

/* ---------- A barber on his own phone ---------- */

function MyChair() {
  const d = useToday()
  const { store, t, lang, T, inChair, waiting, bills, name, svcs, waited, left } = d
  const { user } = useAuth()
  const { openAppt, openWalkin, openBill } = useSheets()
  const me = store.staffById[user.staffId]
  if (!me) return <div className="page"><p className="muted">{t('This barber was removed. Log out and choose again.')}</p></div>
  const a = inChair.find((x) => x.staffId === me.id)
  const next = a ? null : nextFor(store, me.id)
  const today = store.staffEarnings(T, T)[me.id]
  const month = store.staffEarnings(T.slice(0, 8) + '01', T)[me.id]
  const doneToday = bills.filter((b) => b.items.some((i) => i.staffId === me.id)).sort((x, y) => (x.time < y.time ? 1 : -1))

  return (
    <div className="page narrow">
      <header className="large-title">
        <span className="eyebrow">{fmtDate(T, lang, { weekday: 'long', day: 'numeric', month: 'long' })}{me.chair ? ' · ' + t('Chair {n}', { n: me.chair }) : ''}</span>
        <h1>{t('Hi, {name}', { name: me.name })}</h1>
      </header>

      <div className={'my-chair ' + (a ? 'busy' : 'free')} style={{ '--c': me.color }}>
        {a ? (
          <>
            <span className="mc-label">{t('In your chair')}</span>
            <button className="my-cust" onClick={() => openAppt(a.id)}>
              <Avatar name={name(a)} size={48} />
              <span className="grow">
                <b>{name(a)}</b>
                <span className="clip">{svcs(a)}</span>
              </span>
              <span className="my-left"><b>{Math.max(0, left(a))}</b><small>{t('min left')}</small></span>
            </button>
            <span className="bar light"><i style={{ width: Math.min(100, Math.max(4, (1 - left(a) / a.mins) * 100)) + '%' }} /></span>
            {store.custById[a.custId]?.notes && <p className="my-note"><Icon name="star" size={14} /> {store.custById[a.custId].notes}</p>}
            <button className="btn btn-white btn-lg" onClick={() => openBill({ apptId: a.id })}><Icon name="receipt" size={20} /> {t('Finish & bill')} · {rupee(a.price)}</button>
          </>
        ) : next ? (
          <>
            <span className="mc-label">{t('Your chair is free')}</span>
            <div className="my-cust">
              <span className="token lg">{waiting.indexOf(next) + 1}</span>
              <span className="grow">
                <b>{name(next)}</b>
                <span className="clip">{svcs(next)} · {t('waiting {n} min', { n: waited(next) })}</span>
              </span>
            </div>
            <button className="btn btn-white btn-lg" onClick={() => startWith(store, next, me.id, t)}><Icon name="scissors" size={20} /> {t('Take next customer')}</button>
          </>
        ) : (
          <>
            <span className="mc-label">{t('Your chair is free')}</span>
            <p className="my-empty">{t('Nobody waiting right now.')}</p>
            <button className="btn btn-white btn-lg" onClick={openWalkin}><Icon name="plus" size={20} /> {t('Add walk-in')}</button>
          </>
        )}
      </div>

      <div className="tiles">
        <div className="tile"><span>{t('My customers today')}</span><b>{today.clients}</b></div>
        <div className="tile"><span>{t('My earnings today')}</span><b className="pos">{rupee(today.commission)}</b><small>{t('{p}% of {amt}', { p: me.commission, amt: rupee(today.sales) })}</small></div>
        <div className="tile wide"><span>{t('This month')}</span><b>{rupee(month.commission)}</b><small>{t('{n} services', { n: month.services })} · {t('products sold {amt}', { amt: rupee(month.products) })}</small></div>
      </div>

      {waiting.length > 0 && (
        <section className="group">
          <div className="group-hd">
            <h2>{t('Waiting')} <span className="count">{waiting.length}</span></h2>
            <button className="btn btn-soft btn-sm" onClick={openWalkin}><Icon name="plus" size={16} /> {t('Walk-in')}</button>
          </div>
          <ul className="card list">
            {waiting.map((w, i) => (
              <li key={w.id}>
                <button className="row" onClick={() => openAppt(w.id)}>
                  <span className="token">{i + 1}</span>
                  <span className="grow">
                    <b>{name(w)}</b>
                    <span className="muted small clip">{svcs(w)}</span>
                  </span>
                  <span className="row-end">
                    {w.staffId === me.id ? <span className="chip st-confirmed">{t('For you')}</span> : w.staffId ? <span className="muted tiny">{store.staffById[w.staffId]?.name}</span> : null}
                    <span className="muted tiny">{t('{n} min', { n: waited(w) })}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ComingUp d={d} onOpen={openAppt} mineOnly={me.id} />

      <section className="group">
        <div className="group-hd"><h2>{t('Done today')}</h2></div>
        {doneToday.length === 0 ? (
          <div className="card empty-line"><Icon name="scissors" size={20} /><span>{t('Your finished customers show here.')}</span></div>
        ) : (
          <ul className="card list">
            {doneToday.map((b) => {
              const mine = b.items.filter((i) => i.staffId === me.id)
              return (
                <li key={b.id}>
                  <div className="row">
                    <span className="time-col"><b>{fmtTime(b.time).replace(/ (AM|PM)/, '')}</b><small>{fmtTime(b.time).slice(-2)}</small></span>
                    <span className="grow">
                      <b>{store.custById[b.custId]?.name || t('Walk-in')}</b>
                      <span className="muted small clip">{mine.map((i) => (i.kind === 'svc' ? store.svcName(i.ref, lang) : store.prodName(i.ref, lang)) || i.name).join(' + ')}</span>
                    </span>
                    <span className="row-end"><b className="small">{rupee(mine.reduce((n, i) => n + i.price * i.qty, 0))}</b></span>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
