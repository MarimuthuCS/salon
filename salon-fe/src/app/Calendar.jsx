import { useState } from 'react'
import Icon from '../Icon'
import { useAuth } from '../auth'
import { useLang } from '../i18n'
import { addDays, fmtDate, fmtTime, nowMin, rupee, todayStr, toHM, toMin } from '../lib'
import { isNow, useStore } from '../store'
import { useSheets } from './sheets'
import { Empty, StatusChip } from './ui'

const PPM = 1.5 // pixels per minute in the diary grid

export default function Calendar() {
  const store = useStore()
  const { t, lang } = useLang()
  const { openAppt, openBooking } = useSheets()
  const { user } = useAuth()
  const [date, setDate] = useState(todayStr())
  const [view, setView] = useState(() => (window.innerWidth >= 760 ? 'grid' : 'list'))

  // A barber sees only his own column and bookings.
  const mine = user?.role === 'staff' ? user.staffId : null
  const staff = store.staff.filter((s) => s.active !== false && (!mine || s.id === mine))
  const day = store.appts.filter((a) => a.date === date && a.status !== 'cancelled' && (!mine || a.staffId === mine)).sort((a, b) => (a.start < b.start ? -1 : 1))
  const open = toMin(store.salon.open)
  const close = toMin(store.salon.close)
  const hours = []
  for (let m = Math.ceil(open / 60) * 60; m < close; m += 60) hours.push(m)
  const weekStart = addDays(date, -((new Date(date + 'T00:00').getDay() + 6) % 7))
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const total = day.filter((a) => a.status !== 'noshow').reduce((n, a) => n + a.price, 0)
  const now = nowMin()

  const clickColumn = (e, staffId) => {
    if (e.target !== e.currentTarget) return
    const y = e.nativeEvent.offsetY
    const m = Math.min(close - 30, Math.max(open, open + Math.round(y / PPM / 15) * 15))
    openBooking({ date, start: toHM(m), staffId })
  }

  return (
    <div className="page">
      <div className="page-hd">
        <div>
          <span className="eyebrow">{t('{n} bookings', { n: day.length })} · {rupee(total)}</span>
          <h1>{date === todayStr() ? t('Today') : fmtDate(date, lang, { weekday: 'long', day: 'numeric', month: 'long' })}</h1>
        </div>
        <div className="hd-acts">
          <div className="seg">
            <button className={view === 'grid' ? 'on' : ''} onClick={() => setView('grid')}>{t('Diary')}</button>
            <button className={view === 'list' ? 'on' : ''} onClick={() => setView('list')}>{t('List')}</button>
          </div>
        </div>
      </div>

      <div className="week">
        <button className="icon-btn" onClick={() => setDate(addDays(date, -7))} aria-label={t('Previous week')}><Icon name="chevL" /></button>
        <div className="week-days">
          {week.map((d) => {
            const n = store.appts.filter((a) => a.date === d && a.status !== 'cancelled' && (!mine || a.staffId === mine)).length
            return (
              <button key={d} className={'wd' + (d === date ? ' on' : '') + (d === todayStr() ? ' is-today' : '')} onClick={() => setDate(d)}>
                <span>{fmtDate(d, lang, { weekday: 'short' })}</span>
                <b>{fmtDate(d, 'en', { day: 'numeric' })}</b>
                <i>{n || ''}</i>
              </button>
            )
          })}
        </div>
        <button className="icon-btn" onClick={() => setDate(addDays(date, 7))} aria-label={t('Next week')}><Icon name="chevR" /></button>
        {date !== todayStr() && (
          <button className="btn btn-ghost btn-sm" onClick={() => setDate(todayStr())}>{t('Today')}</button>
        )}
      </div>

      {view === 'grid' ? (
        <div className="card diary-card">
          <div className="diary" style={{ '--cols': staff.length }}>
            <div className="diary-head">
              <span />
              {staff.map((s) => (
                <span key={s.id} className="dh">
                  <i className="dot" style={{ background: s.color }} />
                  <b>{s.name}</b>
                  <small>{t('{n} clients', { n: day.filter((a) => a.staffId === s.id && a.status !== 'noshow').length })}</small>
                </span>
              ))}
            </div>
            <div className="diary-body" style={{ height: (close - open) * PPM }}>
              <div className="hours">
                {hours.map((m) => (
                  <span key={m} style={{ top: (m - open) * PPM }}>{fmtTime(toHM(m)).replace(':00', '')}</span>
                ))}
              </div>
              {staff.map((s) => (
                <div key={s.id} className="dcol" onClick={(e) => clickColumn(e, s.id)} title={t('Tap an empty space to book')}>
                  {hours.map((m) => (
                    <i key={m} className="hline" style={{ top: (m - open) * PPM }} />
                  ))}
                  {day
                    .filter((a) => a.staffId === s.id)
                    .map((a) => {
                      const c = store.custById[a.custId]
                      const h = a.mins * PPM - 3
                      return (
                        <button
                          key={a.id}
                          className={'blk st-' + (isNow(a) ? 'now' : a.status) + (h < 30 ? ' tiny' : '')}
                          style={{ top: (toMin(a.start) - open) * PPM + 1, height: h, '--tone': s.color }}
                          onClick={() => openAppt(a.id)}
                        >
                          <b>{c?.name}</b>
                          {h > 34 && <span>{a.serviceIds.map((x) => store.svcName(x, lang)).join(' + ')}</span>}
                          {h > 56 && <small>{fmtTime(a.start)}</small>}
                        </button>
                      )
                    })}
                </div>
              ))}
              {date === todayStr() && now > open && now < close && (
                <div className="now-line" style={{ top: (now - open) * PPM }}><i /></div>
              )}
            </div>
          </div>
        </div>
      ) : day.length === 0 ? (
        <div className="card">
          <Empty icon="calendar" title={t('No bookings on this day')} text={t('Tap + to add one.')}>
            <button className="btn btn-primary btn-sm" onClick={() => openBooking({ date })}><Icon name="plus" size={16} /> {t('New booking')}</button>
          </Empty>
        </div>
      ) : (
        <div className="card">
          <ul className="agenda">
            {day.map((a) => {
              const c = store.custById[a.custId]
              const s = store.staffById[a.staffId]
              return (
                <li key={a.id}>
                  <button className={'ag-row' + (a.status === 'done' || a.status === 'noshow' ? ' is-past' : '') + (isNow(a) ? ' is-now' : '')} onClick={() => openAppt(a.id)}>
                    <span className="ag-time">
                      <b>{fmtTime(a.start).replace(/ (AM|PM)/, '')}</b>
                      <small>{fmtTime(a.start).slice(-2)}</small>
                    </span>
                    <span className="ag-bar" style={{ background: s?.color }} />
                    <span className="ag-main">
                      <b>{c?.name}</b>
                      <span className="muted">{a.serviceIds.map((x) => store.svcName(x, lang)).join(' + ')}</span>
                      <span className="ag-staff"><i className="dot" style={{ background: s?.color }} />{s?.name} · {t('{n} min', { n: a.mins })}</span>
                    </span>
                    <span className="ag-end">
                      <StatusChip appt={a} />
                      <span className="ag-price">{rupee(a.price)}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
