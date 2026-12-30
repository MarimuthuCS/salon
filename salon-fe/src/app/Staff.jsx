import { useState } from 'react'
import Icon from '../Icon'
import { useLang } from '../i18n'
import { addDays, rupee, todayStr } from '../lib'
import { useStore } from '../store'
import { Avatar, Sheet, toast } from './ui'
import { WorkHistory } from './Work'

// Commission and attendance: the sums owners used to do on the 30th.
export default function Staff() {
  const store = useStore()
  const { t } = useLang()
  const T = todayStr()
  const [period, setPeriod] = useState('month')
  const [hist, setHist] = useState(null)
  const from = period === 'today' ? T : period === 'week' ? addDays(T, -6) : T.slice(0, 8) + '01'
  const earn = store.staffEarnings(from, T)
  const att = store.attendance[T] || {}
  const staff = store.staff.filter((s) => s.active !== false)
  const totalComm = staff.reduce((n, s) => n + earn[s.id].commission, 0)
  const totalSales = staff.reduce((n, s) => n + earn[s.id].sales, 0)

  const daysIn = (sid) => {
    let p = 0
    let a = 0
    for (const [d, rec] of Object.entries(store.attendance)) {
      if (d < from || d > T) continue
      if (rec[sid] === 'a') a++
      else if (rec[sid] === 'h') p += 0.5
      else p++
    }
    return { p, a }
  }

  return (
    <div className="page">
      <header className="large-title row-title">
        <div>
          <span className="eyebrow">{t('No more calculating on the 30th')}</span>
          <h1>{t('Staff')}</h1>
        </div>
        <div className="seg">
          {[['today', 'Today'], ['week', '7 days'], ['month', 'This month']].map(([k, l]) => (
            <button key={k} className={period === k ? 'on' : ''} onClick={() => setPeriod(k)}>{t(l)}</button>
          ))}
        </div>
      </header>

      <div className="tiles">
        <div className="tile big"><span>{t('Service sales')}</span><b>{rupee(totalSales)}</b></div>
        <div className="tile"><span>{t('Commission to pay')}</span><b>{rupee(totalComm)}</b></div>
        <div className="tile"><span>{t('Present today')}</span><b>{staff.filter((s) => att[s.id] !== 'a').length} / {staff.length}</b></div>
      </div>

      <div className="staff-grid">
        {staff.map((s) => {
          const e = earn[s.id]
          const d = daysIn(s.id)
          const val = att[s.id] || 'p'
          return (
            <div key={s.id} className="card staff-card">
              <div className="sc-hd">
                <Avatar name={s.name} size={48} color={s.color} />
                <div className="grow">
                  <b>{s.name}</b>
                  <span className="muted small">{t(s.role)} · {t('{n}% commission', { n: s.commission || 0 })}</span>
                </div>
                <button className="btn btn-soft btn-sm" onClick={() => setHist(s.id)}><Icon name="receipt" size={15} /> {t('History')}</button>
              </div>
              <div className="sc-earn">
                <span>{t('Earned')}</span>
                <b>{rupee(e.commission)}</b>
                <small className="muted">{t('{p}% of {amt} service sales', { p: s.commission || 0, amt: rupee(e.sales) })}</small>
              </div>
              <dl className="sc-stats">
                <div><dt>{t('Services')}</dt><dd>{e.services}</dd></div>
                <div><dt>{t('Products sold')}</dt><dd>{rupee(e.products)}</dd></div>
                <div><dt>{t('Days present')}</dt><dd>{d.p}{d.a ? <small className="warn-text"> · {t('{n} absent', { n: d.a })}</small> : null}</dd></div>
              </dl>
              <div className="sc-att">
                <span className="muted small">{t('Today')}</span>
                <div className="seg seg-sm">
                  {[['p', 'Present'], ['h', 'Half day'], ['a', 'Absent']].map(([k, l]) => (
                    <button
                      key={k}
                      className={val === k ? 'on' : ''}
                      onClick={() => {
                        store.setAttendance(T, s.id, k)
                        toast(t('{name}: {state}', { name: s.name, state: t(l) }))
                      }}
                    >
                      {t(l)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )
        })}
      </div>
      {hist && (
        <Sheet open wide onClose={() => setHist(null)} title={t('{name} · work done', { name: store.staffById[hist]?.name })}>
          <WorkHistory staffId={hist} />
        </Sheet>
      )}
      <p className="muted small center"><Icon name="settings" size={14} /> {t('Change commission % in Settings → Team.')}</p>
    </div>
  )
}
