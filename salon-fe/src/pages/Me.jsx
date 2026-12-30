import { useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import Icon from '../Icon'
import { clearCustomer, customerData, getCustomer, payMode } from '../customer'
import { LangSwitch, useLang } from '../i18n'
import { addDays, daysBetween, fmtDate, fmtTime, rupee, todayStr } from '../lib'
import { useStore } from '../store'

// Customer app: four simple tabs.
export default function Me() {
  const store = useStore()
  const { t, lang } = useLang()
  const nav = useNavigate()
  const [tab, setTab] = useState('home')
  const me = getCustomer()
  // A customer belongs to one salon; open that salon's data.
  useEffect(() => {
    if (me?.tid && me.tid !== store.tenantId) store.switchTenant(me.tid)
  }, [me?.tid, store.tenantId]) // eslint-disable-line react-hooks/exhaustive-deps
  const d = useMemo(() => (me ? customerData(store, me.phone) : null), [store, me?.phone])
  if (!me) return <Navigate to="/login" state={{ mode: 'customer' }} replace />

  const svcLine = (v) => v.services.map((s) => (lang === 'ta' && s.ta) || s.name).join(' + ')
  const name = d.name || t('Guest')
  const T = todayStr()
  const last = d.visits[0]
  const nextDue = last && d.every ? addDays(last.date, d.every) : null
  const dueIn = nextDue ? daysBetween(T, nextDue) : null
  // Book at the branch they visited last (each branch has its own booking page).
  const homeBranch = last?.branch?.id || d.upcoming[0]?.branch?.id || store.branchId
  const book = (svcId, bid = homeBranch) => nav(`/book?s=${store.tenantId}&b=` + bid + (svcId ? '&svc=' + svcId : ''))

  return (
    <div className="cust-app">
      <header className="cust-top">
        <span className="shop-badge sm">{store.salon.name.slice(0, 1)}</span>
        <b className="grow">{store.salon.name}</b>
        <LangSwitch />
      </header>

      <main className="cust-main">
        {tab === 'home' && (
          <>
            <div className="cust-hello">
              <span className="eyebrow">{fmtDate(T, lang, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
              <h1>{t('Hi, {name}', { name: name.split(' ')[0] })}</h1>
            </div>

            <div className="money-card cust-card">
              <div className="mc-top"><span>{t('Total spent with us')}</span>{d.visits.length >= 5 && <span className="mc-tag ok"><Icon name="star" size={12} /> {t('Regular')}</span>}</div>
              <div className="mc-amt">{rupee(d.spent)}</div>
              <div className="cust-stats">
                <span><b>{d.visits.length}</b>{t('visits')}</span>
                <span><b>{d.every ? d.every : '–'}</b>{t('days apart')}</span>
                <span><b>{d.since ? fmtDate(d.since, lang, { month: 'short', year: 'numeric' }) : '–'}</b>{t('member since')}</span>
              </div>
            </div>

            {d.upcoming.length > 0 ? (
              <section className="group">
                <div className="group-hd"><h2>{t('Your booking')}</h2></div>
                {d.upcoming.slice(0, 2).map((a) => (
                  <div key={a.id} className="card next-bk">
                    <div className="nb-date">
                      <small>{a.date === T ? t('Today') : fmtDate(a.date, lang, { weekday: 'short' })}</small>
                      <b>{fmtDate(a.date, 'en', { day: 'numeric' })}</b>
                      <small>{fmtDate(a.date, lang, { month: 'short' })}</small>
                    </div>
                    <div className="grow">
                      <b>{fmtTime(a.start)}</b>
                      <span className="muted small clip">{svcLine(a)}</span>
                      <span className="muted small clip">{a.staff ? a.staff.name + ' · ' : ''}{a.branch.area}</span>
                    </div>
                    <span className={'chip st-' + a.status}>{t(a.status === 'inchair' ? 'In chair' : a.status === 'waiting' ? 'Waiting' : a.status === 'confirmed' ? 'Confirmed' : 'Booked')}</span>
                  </div>
                ))}
              </section>
            ) : (
              <div className="card due-card">
                <span className="sq-ic purple"><Icon name="scissors" size={18} /></span>
                <div className="grow">
                  <b>{dueIn === null ? t('Book your next visit') : dueIn <= 0 ? t('Time for your next trim!') : t('Next trim in about {n} days', { n: dueIn })}</b>
                  {store.salon.offer > 0 && dueIn !== null && dueIn <= 3 && <span className="muted small">{t('{n}% off if you book this week', { n: store.salon.offer })}</span>}
                </div>
                <button className="btn btn-primary btn-sm" onClick={() => book()}>{t('Book')}</button>
              </div>
            )}

            {d.usual && (
              <button className="card usual" onClick={() => book(d.usual.id)}>
                <span className="grow">
                  <span className="eyebrow">{t('Your usual')}</span>
                  <b>{(lang === 'ta' && d.usual.ta) || d.usual.name}</b>
                  <span className="muted small">{rupee(store.svcById[d.usual.id]?.price ?? d.usual.price)} · {t('{n} min', { n: d.usual.mins })}</span>
                </span>
                <span className="btn btn-accent btn-sm"><Icon name="refresh" size={15} /> {t('Book again')}</span>
              </button>
            )}

            {last && (
              <section className="group">
                <div className="group-hd"><h2>{t('Last visit')}</h2><button className="link" onClick={() => setTab('visits')}>{t('All visits')}</button></div>
                <VisitRow v={last} svcLine={svcLine} />
              </section>
            )}
          </>
        )}

        {tab === 'visits' && (
          <>
            <header className="large-title"><h1>{t('My visits')}</h1></header>
            <div className="tiles">
              <div className="tile"><span>{t('Visits')}</span><b>{d.visits.length}</b></div>
              <div className="tile"><span>{t('Total spent')}</span><b>{rupee(d.spent)}</b></div>
            </div>
            {d.visits.length === 0 ? (
              <div className="card empty"><div className="empty-ic"><Icon name="scissors" /></div><b>{t('No visits yet')}</b><button className="btn btn-primary" onClick={() => book()}>{t('Book now')}</button></div>
            ) : (
              <ul className="card list visit-list">
                {d.visits.map((v) => <li key={v.id}><VisitRow v={v} svcLine={svcLine} flat /></li>)}
              </ul>
            )}
          </>
        )}

        {tab === 'profile' && (
          <>
            <header className="large-title"><h1>{t('Profile')}</h1></header>
            <div className="card me-card">
              <span className="avatar" style={{ width: 56, height: 56, background: '#1d1d1f', fontSize: 22 }}>{name[0]}</span>
              <div className="grow"><b>{name}</b><span className="muted small">+91 {d.phone}</span></div>
            </div>
            <ul className="card list">
              {store.branches.map((b) => (
                <li key={b.id}>
                  <div className="row">
                    <span className="sq-ic blue"><Icon name="store" size={17} /></span>
                    <span className="grow"><b>{b.area || b.name}</b><span className="muted small">{b.name}</span></span>
                    <a className="icon-btn" href={`tel:+91${store.dataOf(b.id).salon.phone}`} aria-label={t('Call')}><Icon name="phone" size={17} /></a>
                    <button className="btn btn-primary btn-sm" onClick={() => book(null, b.id)}>{t('Book here')}</button>
                  </div>
                </li>
              ))}
            </ul>
            <ul className="card list">
              <li><div className="row"><span className="sq-ic gray"><Icon name="globe" size={17} /></span><span className="grow"><b>{t('Language')}</b></span><LangSwitch /></div></li>
              <li>
                <button className="row" onClick={() => { clearCustomer(); nav('/login', { state: { mode: 'customer' } }) }}>
                  <span className="sq-ic red"><Icon name="logout" size={17} /></span>
                  <span className="grow"><b className="danger-text">{t('Log out')}</b></span>
                </button>
              </li>
            </ul>
          </>
        )}
      </main>

      <nav className="tabbar four">
        <button className={tab === 'home' ? 'active' : ''} onClick={() => setTab('home')}><Icon name="home" size={23} /><span>{t('Home')}</span></button>
        <button onClick={() => book()}><Icon name="calendar" size={23} /><span>{t('Book')}</span></button>
        <button className={tab === 'visits' ? 'active' : ''} onClick={() => setTab('visits')}><Icon name="receipt" size={23} /><span>{t('Visits')}</span></button>
        <button className={tab === 'profile' ? 'active' : ''} onClick={() => setTab('profile')}><Icon name="user" size={23} /><span>{t('Profile')}</span></button>
      </nav>
    </div>
  )
}

function VisitRow({ v, svcLine, flat }) {
  const { t, lang } = useLang()
  const amt = v.bill?.total ?? v.price
  return (
    <div className={'visit' + (flat ? '' : ' card')}>
      <div className="hist-date">
        <b>{fmtDate(v.date, 'en', { day: 'numeric' })}</b>
        <small>{fmtDate(v.date, lang, { month: 'short' })}</small>
      </div>
      <div className="grow">
        <b className="clip">{svcLine(v)}</b>
        <span className="muted small clip">{v.staff ? v.staff.name : ''}{v.branch ? ' · ' + (v.branch.area || v.branch.name) : ''}</span>
      </div>
      <div className="row-end">
        <b>{rupee(amt)}</b>
        {v.bill && <span className="muted tiny">{t(payMode(v.bill))}</span>}
      </div>
    </div>
  )
}
