import { useState } from 'react'
import Icon from '../Icon'
import { useLang } from '../i18n'
import { addDays, daysBetween, fmtTime, nowMin, todayStr, toHM, toMin, waLink } from '../lib'
import { useStore } from '../store'
import { apptText, winbackText } from './msg'
import { Avatar, Empty, toast } from './ui'

export default function Reminders() {
  const store = useStore()
  const { t, lang } = useLang()
  const [tab, setTab] = useState('remind')
  const T = todayStr()
  const TM = addDays(T, 1)
  const now = nowMin()
  const hrs = store.salon.remindHours

  const upcoming = store.appts
    .filter((a) => (a.status === 'booked' || a.status === 'confirmed') && (a.date === TM || (a.date === T && toMin(a.start) > now)))
    .sort((a, b) => (a.date + a.start < b.date + b.start ? -1 : 1))
  const pending = upcoming.filter((a) => !a.remindedAt)

  const sentOffers = Object.entries(store.winback)
    .filter(([, d]) => daysBetween(d, T) < 30)
    .map(([id, d]) => ({ c: store.custById[id], d }))
    .filter((x) => x.c)
  const cameBack = sentOffers.filter(({ c, d }) => store.appts.some((a) => a.custId === c.id && a.date >= d && a.status !== 'cancelled' && a.status !== 'noshow'))

  const send = (a) => {
    window.open(waLink(store.custById[a.custId].phone, apptText('reminder', store, a, lang)), '_blank', 'noopener')
    store.updateAppt(a.id, { remindedAt: new Date().toISOString() })
    toast(t('Reminder opened in WhatsApp'))
  }

  const sample = upcoming[0]

  return (
    <div className="page">
      <div className="page-hd">
        <div>
          <span className="eyebrow">{t('WhatsApp')}</span>
          <h1>{t('Reminders')}</h1>
        </div>
      </div>

      <div className="seg seg-big">
        <button className={tab === 'remind' ? 'on' : ''} onClick={() => setTab('remind')}>
          <Icon name="clock" size={18} /> {t('Visit reminders')} {pending.length > 0 && <i className="count">{pending.length}</i>}
        </button>
        <button className={tab === 'back' ? 'on' : ''} onClick={() => setTab('back')}>
          <Icon name="gift" size={18} /> {t('Win-back offers')} {store.dueForVisit.length > 0 && <i className="count">{store.dueForVisit.length}</i>}
        </button>
      </div>

      <div className="info">
        <Icon name="whatsapp" size={20} />
        <p>
          {tab === 'remind'
            ? t('Send each customer a reminder {n} hours before their visit. Customers who get a reminder rarely miss it.', { n: hrs })
            : t('These customers have not come for {n}+ days. Send a {p}% offer to bring them back.', { n: store.salon.winbackDays, p: store.salon.offer })}{' '}
          <span className="muted">{t('Demo: tapping Send opens WhatsApp with the message ready. The full version sends them automatically.')}</span>
        </p>
      </div>

      {tab === 'remind' ? (
        <div className="cols">
          <div className="col-main card flush">
            {upcoming.length === 0 ? (
              <Empty icon="check" title={t('No visits coming up')} text={t('Reminders for today and tomorrow appear here.')} />
            ) : (
              <ul className="rem-list">
                {upcoming.map((a, i) => {
                  const c = store.custById[a.custId]
                  const sendAt = toMin(a.start) - hrs * 60
                  const isDue = a.date === T && now >= sendAt
                  const head = i === 0 || upcoming[i - 1].date !== a.date
                  return (
                    <li key={a.id}>
                      {head && <h3 className="list-day">{a.date === T ? t('Today') : t('Tomorrow')}</h3>}
                      <div className="rem-row">
                        <span className="ag-time">
                          <b>{fmtTime(a.start).replace(/ (AM|PM)/, '')}</b>
                          <small>{fmtTime(a.start).slice(-2)}</small>
                        </span>
                        <Avatar name={c.name} size={38} />
                        <span className="grow">
                          <b>{c.name}</b>
                          <span className="muted small">{a.serviceIds.map((x) => store.svcName(x, lang)).join(' + ')}</span>
                          {a.remindedAt ? (
                            <span className="tag ok"><Icon name="check" size={12} stroke={2.4} /> {a.status === 'confirmed' ? t('Confirmed') : t('Reminder sent')}</span>
                          ) : isDue ? (
                            <span className="tag hot">{t('Send now')}</span>
                          ) : (
                            <span className="tag">{a.date === T ? t('Send at {time}', { time: fmtTime(toHM(Math.max(0, sendAt))) }) : t('Send tomorrow')}</span>
                          )}
                        </span>
                        <button className={'btn btn-sm ' + (a.remindedAt ? 'btn-ghost' : 'btn-wa')} onClick={() => send(a)}>
                          <Icon name="whatsapp" size={16} /> <span className="hide-xs">{a.remindedAt ? t('Again') : t('Send')}</span>
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
          <div className="col-side">
            <Preview title={t('Message preview')} text={sample ? apptText('reminder', store, sample, lang) : ''} />
          </div>
        </div>
      ) : (
        <div className="cols">
          <div className="col-main card flush">
            {store.dueForVisit.length === 0 ? (
              <Empty icon="sparkle" title={t('Everyone is up to date.')} text={t('Customers who stop coming will appear here.')} />
            ) : (
              <ul className="rem-list">
                {store.dueForVisit.map((c) => {
                  const st = store.stats[c.id]
                  return (
                    <li key={c.id}>
                      <div className="rem-row">
                        <Avatar name={c.name} size={40} />
                        <span className="grow">
                          <b>{c.name}</b>
                          <span className="muted small">
                            {t('Last visit {n} days ago', { n: daysBetween(st.last, T) })} · {t('{n} visits', { n: st.visits })}
                          </span>
                        </span>
                        <a
                          className="btn btn-sm btn-wa"
                          href={waLink(c.phone, winbackText(store, c, lang))}
                          target="_blank"
                          rel="noopener"
                          onClick={() => {
                            store.markWinback(c.id)
                            toast(t('Offer opened in WhatsApp'))
                          }}
                        >
                          <Icon name="gift" size={16} /> <span className="hide-xs">{t('Send offer')}</span>
                        </a>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
          <div className="col-side">
            <div className="card result">
              <span className="eyebrow">{t('Last 30 days')}</span>
              <div className="result-nums">
                <div><b>{sentOffers.length}</b><span>{t('offers sent')}</span></div>
                <div><b>{cameBack.length}</b><span>{t('came back')}</span></div>
              </div>
            </div>
            <Preview title={t('Message preview')} text={store.dueForVisit[0] ? winbackText(store, store.dueForVisit[0], lang) : ''} />
          </div>
        </div>
      )}
    </div>
  )
}

function Preview({ title, text }) {
  if (!text) return null
  return (
    <div className="card">
      <div className="card-hd"><h2>{title}</h2></div>
      <div className="wa-preview">
        <div className="bubble">{text}<span className="bubble-time">✓✓</span></div>
      </div>
    </div>
  )
}
