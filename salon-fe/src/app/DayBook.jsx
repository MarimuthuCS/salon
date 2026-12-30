import { useState } from 'react'
import Icon from '../Icon'
import { useLang } from '../i18n'
import { addDays, fmtDate, fmtTime, rupee, todayStr, waLink } from '../lib'
import { useStore } from '../store'
import { useSheets } from './sheets'
import { Empty, Sheet, toast } from './ui'

const CATS = [
  ['food', 'Tea & snacks'],
  ['supplies', 'Supplies'],
  ['advance', 'Salary advance'],
  ['bills', 'Rent / EB'],
  ['travel', 'Travel'],
  ['other', 'Other'],
]

// The salon's notebook: every bill, every expense, and the cash count at night.
export default function DayBook() {
  const store = useStore()
  const { t, lang } = useLang()
  const { openReceipt, openBill } = useSheets()
  const T = todayStr()
  const [date, setDate] = useState(T)
  const [counted, setCounted] = useState('')
  const [addExp, setAddExp] = useState(false)

  const bills = store.bills.filter((b) => b.date === date).sort((a, b) => (a.time < b.time ? 1 : -1))
  const sum = store.sumBills(bills)
  const exps = store.expenses.filter((e) => e.date === date)
  const expTotal = exps.reduce((n, e) => n + e.amt, 0)
  const opening = store.salon.openingCash
  const expected = opening + sum.cash - expTotal
  const closed = store.closings[date]
  const cnt = counted === '' ? null : Number(counted)
  const diff = cnt === null ? null : cnt - expected

  const close = () => {
    if (cnt === null) return
    store.closeDay(date, { expected, counted: cnt, diff })
    setCounted('')
    toast(t('Day closed'))
  }

  const perStaff = store.staff
    .map((s) => {
      const its = bills.flatMap((b) => b.items.filter((i) => i.staffId === s.id))
      return { s, n: new Set(bills.filter((b) => b.items.some((i) => i.staffId === s.id)).map((b) => b.id)).size, amt: its.reduce((n, i) => n + i.price * i.qty, 0) }
    })
    .filter((x) => x.n)
  const summary = [
    `${store.salon.name} · ${fmtDate(date, lang, { weekday: 'short', day: 'numeric', month: 'short' })}`,
    `${t('Sales')}: ${rupee(sum.total)} · ${t('{n} customers', { n: sum.count })}`,
    ...perStaff.map((x) => `• ${x.s.name}: ${t('{n} customers', { n: x.n })} · ${rupee(x.amt)}`),
    `UPI ${rupee(sum.upi)} · ${t('Cash')} ${rupee(sum.cash)}${sum.card ? ` · ${t('Card')} ${rupee(sum.card)}` : ''}`,
    `${t('Expenses')}: ${rupee(expTotal)}`,
    `${t('Cash in drawer')}: ${rupee(closed ? closed.counted : expected)}${closed && closed.diff ? ` (${closed.diff < 0 ? t('short') : t('extra')} ${rupee(Math.abs(closed.diff))})` : ''}`,
  ].join('\n')

  return (
    <div className="page">
      <header className="large-title row-title">
        <div>
          <span className="eyebrow">{t('Replaces your notebook')}</span>
          <h1>{t('Day book')}</h1>
        </div>
        <div className="date-nav">
          <button className="icon-btn" onClick={() => setDate(addDays(date, -1))} aria-label={t('Previous day')}><Icon name="chevL" /></button>
          <b>{date === T ? t('Today') : fmtDate(date, lang)}</b>
          <button className="icon-btn" disabled={date >= T} onClick={() => setDate(addDays(date, 1))} aria-label={t('Next day')}><Icon name="chevR" /></button>
        </div>
      </header>

      <div className="cols">
        <div className="col-main">
          <div className="tiles">
            <div className="tile big"><span>{t('Sales')}</span><b>{rupee(sum.total)}</b><small>{t('{n} bills', { n: sum.count })}{sum.discount ? ` · ${t('discount')} ${rupee(sum.discount)}` : ''}</small></div>
            <div className="tile"><span>UPI</span><b>{rupee(sum.upi)}</b></div>
            <div className="tile"><span>{t('Cash')}</span><b>{rupee(sum.cash)}</b></div>
            <div className="tile"><span>{t('Card')}</span><b>{rupee(sum.card)}</b></div>
            <div className="tile"><span>{t('Expenses')}</span><b className="neg">− {rupee(expTotal)}</b></div>
          </div>

          <section className="group">
            <div className="group-hd">
              <h2>{t('Bills')}</h2>
              {date === T && <button className="btn btn-soft btn-sm" onClick={() => openBill()}><Icon name="plus" size={16} /> {t('Quick bill')}</button>}
            </div>
            {bills.length === 0 ? (
              <div className="card"><Empty icon="receipt" title={t('No bills on this day')} /></div>
            ) : (
              <ul className="card list">
                {bills.map((b) => {
                  const c = b.custId ? store.custById[b.custId] : null
                  const mode = Object.entries(b.pay).filter(([, v]) => v).map(([k]) => (k === 'upi' ? 'UPI' : t(k === 'cash' ? 'Cash' : 'Card'))).join(' + ')
                  return (
                    <li key={b.id}>
                      <button className="row" onClick={() => openReceipt(b.id)}>
                        <span className="time-col">
                          <b>{fmtTime(b.time).replace(/ (AM|PM)/, '')}</b>
                          <small>{fmtTime(b.time).slice(-2)}</small>
                        </span>
                        <span className="grow">
                          <b>{c?.name || t('Walk-in')}</b>
                          <span className="muted small clip">
                            {store.billNo(b)} · {b.items.map((i) => (i.kind === 'svc' ? store.svcName(i.ref, lang) : store.prodName(i.ref, lang)) || i.name).join(', ')}
                          </span>
                        </span>
                        <span className="row-end">
                          <b>{rupee(b.total)}</b>
                          <span className="muted tiny">{mode}{b.by ? ' · ' + t(b.by) : ''}</span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>

        <div className="col-side">
          <section className="card close-card">
            <h2>{t('Close the day')}</h2>
            <dl className="totals">
              <div><dt>{t('Opening cash')}</dt><dd>{rupee(opening)}</dd></div>
              <div><dt>+ {t('Cash sales')}</dt><dd>{rupee(sum.cash)}</dd></div>
              <div><dt>− {t('Expenses')}</dt><dd>{rupee(expTotal)}</dd></div>
              <div className="grand"><dt>{t('Should be in drawer')}</dt><dd>{rupee(expected)}</dd></div>
            </dl>
            {closed ? (
              <div className={'closed-box ' + (closed.diff === 0 ? 'ok' : 'bad')}>
                <Icon name={closed.diff === 0 ? 'check' : 'alert'} size={20} />
                <div className="grow">
                  <b>{t('Closed at {time}', { time: fmtTime(closed.at) })}</b>
                  <span>
                    {t('Counted {amt}', { amt: rupee(closed.counted) })}
                    {closed.diff !== 0 && ` · ${closed.diff < 0 ? t('short') : t('extra')} ${rupee(Math.abs(closed.diff))}`}
                  </span>
                </div>
                {date === T && <button className="btn btn-ghost btn-sm" onClick={() => store.reopenDay(date)}>{t('Reopen')}</button>}
              </div>
            ) : (
              <>
                <label className="field">
                  <span>{t('Cash counted in drawer')}</span>
                  <input inputMode="numeric" value={counted} onChange={(e) => setCounted(e.target.value.replace(/\D/g, ''))} placeholder={String(expected)} />
                </label>
                {diff !== null && (
                  <p className={'diff ' + (diff === 0 ? 'ok' : diff < 0 ? 'bad' : 'warn')}>
                    {diff === 0 ? t('Matches. Well done!') : diff < 0 ? t('Short by {amt}', { amt: rupee(-diff) }) : t('Extra {amt}', { amt: rupee(diff) })}
                  </p>
                )}
                <button className="btn btn-primary wide-btn" disabled={cnt === null} onClick={close}>{t('Close the day')}</button>
              </>
            )}
            <a className="btn btn-wa wide-btn" href={waLink(store.salon.phone, summary)} target="_blank" rel="noopener">
              <Icon name="whatsapp" size={18} /> {t('Send summary to owner')}
            </a>
          </section>

          <section className="group">
            <div className="group-hd">
              <h2>{t('Expenses')}</h2>
              {date === T && <button className="btn btn-soft btn-sm" onClick={() => setAddExp(true)}><Icon name="plus" size={16} /> {t('Add')}</button>}
            </div>
            {exps.length === 0 ? (
              <div className="card empty-line"><Icon name="wallet" size={20} /><span>{t('No expenses')}</span></div>
            ) : (
              <ul className="card list">
                {exps.map((e) => (
                  <li key={e.id}>
                    <div className="row">
                      <span className="sq-ic gray"><Icon name="wallet" size={16} /></span>
                      <span className="grow"><b>{t(e.note)}</b><span className="muted small">{t(CATS.find((c) => c[0] === e.cat)?.[1] || 'Other')}</span></span>
                      <b className="neg">− {rupee(e.amt)}</b>
                      {date === T && (
                        <button className="icon-btn sm" onClick={() => store.removeExpense(e.id)} aria-label={t('Remove')}><Icon name="trash" size={15} /></button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
      {addExp && <ExpenseSheet onClose={() => setAddExp(false)} />}
    </div>
  )
}

function ExpenseSheet({ onClose }) {
  const store = useStore()
  const { t } = useLang()
  const [f, setF] = useState({ note: '', amt: '', cat: 'food' })
  const save = () => {
    const amt = Number(f.amt)
    if (!amt) return
    store.addExpense({ note: f.note.trim() || t(CATS.find((c) => c[0] === f.cat)[1]), amt, cat: f.cat })
    toast(t('Expense added'))
    onClose()
  }
  return (
    <Sheet open onClose={onClose} title={t('Add expense')} footer={<button className="btn btn-primary" onClick={save}>{t('Save')}</button>}>
      <label className="field big-amt">
        <span>{t('Amount')}</span>
        <div><em>₹</em><input inputMode="numeric" value={f.amt} onChange={(e) => setF({ ...f, amt: e.target.value.replace(/\D/g, '') })} autoFocus placeholder="0" /></div>
      </label>
      <div className="chips-row">
        {CATS.map(([k, l]) => (
          <button key={k} className={'chip-btn' + (f.cat === k ? ' on' : '')} onClick={() => setF({ ...f, cat: k })}>{t(l)}</button>
        ))}
      </div>
      <label className="field"><span>{t('Note')}</span><input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder={t('e.g. Milk and tea')} /></label>
    </Sheet>
  )
}
