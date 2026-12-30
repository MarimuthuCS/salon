import { useState } from 'react'
import Icon from '../Icon'
import { useAuth } from '../auth'
import { useLang } from '../i18n'
import { addDays, fmtDate, fmtTime, rupee, todayStr } from '../lib'
import { useStore } from '../store'
import { Avatar, Empty } from './ui'

const PERIODS = [
  ['today', 'Today'],
  ['week', '7 days'],
  ['month', 'This month'],
  ['all', 'All'],
]

// One barber's finished work: how many customers, services, sales, commission, and the list by day.
export function WorkHistory({ staffId }) {
  const store = useStore()
  const { t, lang } = useLang()
  const [period, setPeriod] = useState('today')
  const T = todayStr()
  const s = store.staffById[staffId]
  const from = period === 'today' ? T : period === 'week' ? addDays(T, -6) : period === 'month' ? T.slice(0, 8) + '01' : '0000'
  const billById = Object.fromEntries(store.bills.map((b) => [b.id, b]))

  const jobs = store.appts
    .filter((a) => a.staffId === staffId && a.status === 'done' && a.date >= from && a.date <= T)
    .map((a) => {
      const bill = a.billId ? billById[a.billId] : null
      // His share: the service lines he did on the bill (products and discounts aside).
      const sales = bill ? bill.items.filter((i) => i.kind === 'svc' && i.staffId === staffId).reduce((n, i) => n + i.price * i.qty, 0) : a.price
      const mode = bill ? Object.entries(bill.pay).sort((x, y) => y[1] - x[1])[0]?.[0] : null
      return { ...a, sales, mode }
    })
    .sort((a, b) => (a.date + a.start < b.date + b.start ? 1 : -1))

  const services = jobs.reduce((n, j) => n + j.serviceIds.length, 0)
  const sales = jobs.reduce((n, j) => n + j.sales, 0)
  const commission = Math.round((sales * (s?.commission || 0)) / 100)
  const days = []
  for (const j of jobs) {
    let d = days[days.length - 1]
    if (!d || d.date !== j.date) days.push((d = { date: j.date, jobs: [], sales: 0 }))
    d.jobs.push(j)
    d.sales += j.sales
  }

  return (
    <>
      <div className="seg seg-big">
        {PERIODS.map(([k, l]) => (
          <button key={k} className={period === k ? 'on' : ''} onClick={() => setPeriod(k)}>{t(l)}</button>
        ))}
      </div>

      <div className="work-hero" style={{ '--c': s?.color }}>
        <div>
          <span>{t('Customers done')}</span>
          <b>{jobs.length}</b>
        </div>
        <div>
          <span>{t('Services')}</span>
          <b>{services}</b>
        </div>
        <div>
          <span>{t('Sales')}</span>
          <b>{rupee(sales)}</b>
        </div>
        <div className="earn">
          <span>{t('My earnings')} ({s?.commission || 0}%)</span>
          <b>{rupee(commission)}</b>
        </div>
      </div>

      {jobs.length === 0 ? (
        <div className="card"><Empty icon="scissors" title={t('Nothing finished yet')} text={t('Finished customers show here with the amount.')} /></div>
      ) : (
        days.map((d) => (
          <section key={d.date} className="group">
            <div className="group-hd">
              <h2 className="day-hd">{d.date === T ? t('Today') : fmtDate(d.date, lang, { weekday: 'short', day: 'numeric', month: 'short' })}</h2>
              <span className="muted small">{t('{n} customers', { n: d.jobs.length })} · <b className="ink">{rupee(d.sales)}</b></span>
            </div>
            <ul className="card list">
              {d.jobs.map((j) => {
                const c = store.custById[j.custId]
                return (
                  <li key={j.id}>
                    <div className="row">
                      <span className="time-col"><b>{fmtTime(j.start).replace(/ (AM|PM)/, '')}</b><small>{fmtTime(j.start).slice(-2)}</small></span>
                      <span className="vbar" style={{ background: s?.color }} />
                      <span className="grow">
                        <b className="clip">{c?.name || t('Walk-in')}</b>
                        <span className="muted small clip">{j.serviceIds.map((x) => store.svcName(x, lang)).join(' + ')}</span>
                      </span>
                      <span className="row-end">
                        <b className="price">{rupee(j.sales)}</b>
                        {j.mode && <span className="muted tiny">{j.mode === 'upi' ? 'UPI' : t(j.mode === 'cash' ? 'Cash' : 'Card')}</span>}
                      </span>
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        ))
      )}
    </>
  )
}

// Barber's own page.
export default function MyWork() {
  const { user } = useAuth()
  const store = useStore()
  const { t } = useLang()
  const s = store.staffById[user.staffId]
  return (
    <div className="page narrow">
      <header className="large-title row-title">
        <div>
          <span className="eyebrow">{s ? t('Chair {n}', { n: s.chair }) + ' · ' + (store.branch.area || '') : ''}</span>
          <h1>{t('My work')}</h1>
        </div>
        {s && <Avatar name={s.name} size={44} color={s.color} />}
      </header>
      <WorkHistory staffId={user.staffId} />
      <p className="muted small center"><Icon name="lock" size={13} /> {t('Only you and the owner can see this.')}</p>
    </div>
  )
}
