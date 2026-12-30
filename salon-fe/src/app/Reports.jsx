import { useState } from 'react'
import { useLang } from '../i18n'
import { addDays, fmtDate, rupee, todayStr } from '../lib'
import { useStore } from '../store'
import { Avatar } from './ui'

const PERIODS = [
  ['month', 'This month'],
  ['30', 'Last 30 days'],
  ['last', 'Last month'],
]

function range(p, T) {
  if (p === '30') return [addDays(T, -29), T]
  const first = T.slice(0, 8) + '01'
  if (p === 'last') {
    const end = addDays(first, -1)
    return [end.slice(0, 8) + '01', end]
  }
  return [first, T]
}

const kShort = (n) => (n >= 1000 ? '₹' + Math.round(n / 100) / 10 + 'k' : '₹' + n)

export default function Reports() {
  const store = useStore()
  const { t, lang } = useLang()
  const T = todayStr()
  const [p, setP] = useState('month')
  const [hover, setHover] = useState(null)
  const [from, to] = range(p, T)

  const bills = store.bills.filter((b) => b.date >= from && b.date <= to)
  const sum = store.sumBills(bills)
  const exp = store.expenses.filter((e) => e.date >= from && e.date <= to).reduce((n, e) => n + e.amt, 0)
  const earn = store.staffEarnings(from, to)
  const comm = Object.values(earn).reduce((n, e) => n + e.commission, 0)
  const profit = sum.total - exp - comm
  const custs = new Set(bills.map((b) => b.custId).filter(Boolean))
  const newCusts = store.customers.filter((c) => {
    const first = store.bills.filter((b) => b.custId === c.id).map((b) => b.date).sort()[0]
    return first && first >= from && first <= to
  }).length

  // Daily totals for the chart.
  const days = []
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d)
  const byDay = Object.fromEntries(days.map((d) => [d, 0]))
  for (const b of bills) byDay[b.date] += b.total
  const max = Math.max(1, ...Object.values(byDay))
  const nice = Math.ceil(max / 5000) * 5000 || 5000
  const best = days.reduce((a, d) => (byDay[d] > byDay[a] ? d : a), days[0])

  // Top services by sales.
  const svcSales = {}
  for (const b of bills) for (const i of b.items) if (i.kind === 'svc') svcSales[i.ref] = (svcSales[i.ref] || 0) + i.price * i.qty
  const topSvc = Object.entries(svcSales).sort((a, b) => b[1] - a[1]).slice(0, 6)
  const topMax = topSvc[0]?.[1] || 1

  const staffRank = store.staff.map((s) => ({ s, e: earn[s.id] })).sort((a, b) => b.e.sales - a.e.sales)

  return (
    <div className="page">
      <header className="large-title row-title">
        <div>
          <span className="eyebrow">{fmtDate(from, lang, { day: 'numeric', month: 'short' })} – {fmtDate(to, lang, { day: 'numeric', month: 'short' })}</span>
          <h1>{t('Reports')}</h1>
        </div>
        <div className="seg">
          {PERIODS.map(([k, l]) => (
            <button key={k} className={p === k ? 'on' : ''} onClick={() => setP(k)}>{t(l)}</button>
          ))}
        </div>
      </header>

      <div className="tiles">
        <div className="tile big"><span>{t('Sales')}</span><b>{rupee(sum.total)}</b><small>{t('{n} bills', { n: sum.count })}</small></div>
        <div className="tile"><span>{t('Average bill')}</span><b>{rupee(sum.count ? sum.total / sum.count : 0)}</b></div>
        <div className="tile"><span>{t('Customers')}</span><b>{custs.size}</b><small>{t('{n} new', { n: newCusts })}</small></div>
        <div className="tile"><span>{t('Expenses')}</span><b>{rupee(exp)}</b></div>
        <div className="tile"><span>{t('Commission')}</span><b>{rupee(comm)}</b></div>
        <div className="tile good"><span>{t('Profit (before rent & stock)')}</span><b>{rupee(profit)}</b></div>
      </div>

      <section className="card">
        <div className="card-hd">
          <h2>{t('Sales per day')}</h2>
          <span className="muted small">{t('Best day: {d} · {amt}', { d: fmtDate(best, lang, { day: 'numeric', month: 'short' }), amt: rupee(byDay[best]) })}</span>
        </div>
        <div className="chart" onMouseLeave={() => setHover(null)}>
          <div className="chart-y">
            {[nice, nice / 2, 0].map((v) => <span key={v}>{kShort(v)}</span>)}
          </div>
          <div className="chart-plot">
            <i className="grid-line" style={{ bottom: '100%' }} />
            <i className="grid-line" style={{ bottom: '50%' }} />
            <i className="grid-line base" style={{ bottom: 0 }} />
            <div className="bars" style={{ '--n': days.length }}>
              {days.map((d) => (
                <button
                  key={d}
                  className={'bar' + (hover === d ? ' on' : '') + (d === T ? ' today' : '')}
                  style={{ height: (byDay[d] / nice) * 100 + '%' }}
                  onMouseEnter={() => setHover(d)}
                  onFocus={() => setHover(d)}
                  onClick={() => setHover(d)}
                  aria-label={`${fmtDate(d, lang)}: ${rupee(byDay[d])}`}
                />
              ))}
            </div>
            {hover && (
              <div className="tip" style={{ left: `calc(${(days.indexOf(hover) + 0.5) / days.length} * 100%)` }}>
                <b>{rupee(byDay[hover])}</b>
                <span>{fmtDate(hover, lang)}</span>
              </div>
            )}
          </div>
          <div className="chart-x">
            <span>{fmtDate(from, lang, { day: 'numeric', month: 'short' })}</span>
            <span>{fmtDate(to, lang, { day: 'numeric', month: 'short' })}</span>
          </div>
        </div>
      </section>

      <div className="grid-2">
        <section className="card">
          <div className="card-hd"><h2>{t('Top services')}</h2></div>
          <ul className="meter-list">
            {topSvc.map(([id, v]) => (
              <li key={id}>
                <span className="ml-top"><span className="clip">{store.svcName(id, lang)}</span><b>{rupee(v)}</b></span>
                <span className="meter"><i style={{ width: (v / topMax) * 100 + '%' }} /></span>
              </li>
            ))}
          </ul>
        </section>
        <section className="card">
          <div className="card-hd"><h2>{t('How customers paid')}</h2></div>
          <div className="stack-bar" role="img" aria-label="UPI, cash, card">
            {[['upi', '#0a84ff'], ['cash', '#30a14e'], ['card', '#8e5bd6']].map(([k, c]) =>
              sum[k] ? <i key={k} style={{ flex: sum[k], background: c }} /> : null,
            )}
          </div>
          <ul className="legend">
            {[['upi', 'UPI', '#0a84ff'], ['cash', 'Cash', '#30a14e'], ['card', 'Card', '#8e5bd6']].map(([k, l, c]) => (
              <li key={k}>
                <i className="dot" style={{ background: c }} />
                <span className="grow">{t(l)}</span>
                <b>{rupee(sum[k])}</b>
                <span className="muted small pct">{sum.total ? Math.round((sum[k] / sum.total) * 100) : 0}%</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="card">
        <div className="card-hd"><h2>{t('Staff performance')}</h2></div>
        <ul className="list flat">
          {staffRank.map(({ s, e }, i) => (
            <li key={s.id}>
              <div className="row">
                <span className="rank">{i + 1}</span>
                <Avatar name={s.name} size={36} color={s.color} />
                <span className="grow"><b>{s.name}</b><span className="muted small">{e.services === 1 ? t('1 service') : t('{n} services', { n: e.services })} · {t('commission {amt}', { amt: rupee(e.commission) })}</span></span>
                <b>{rupee(e.sales)}</b>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
