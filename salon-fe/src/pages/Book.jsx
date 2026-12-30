import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { customerData, getCustomer } from '../customer'
import Icon from '../Icon'
import { LangSwitch, useLang } from '../i18n'
import { addDays, cleanPhone, fmtDate, fmtTime, freeSlots, freeStaff, rupee, todayStr, toMin, waLink } from '../lib'
import { useStore } from '../store'

export const CATS = [
  ['hair', 'Hair'],
  ['beard', 'Beard & shave'],
  ['care', 'Face, skin & spa'],
  ['colour', 'Colour & treatments'],
  ['nails', 'Hands & feet'],
  ['makeup', 'Makeup & bridal'],
]
const KNOWN = CATS.map((c) => c[0])

// Public page a customer opens from the salon's WhatsApp or Instagram link.
export default function Book() {
  const store = useStore()
  const { t, lang } = useLang()
  const [params] = useSearchParams()
  const me = getCustomer()
  const known = useMemo(() => (me ? customerData(store, me.phone) : null), [me?.phone]) // eslint-disable-line react-hooks/exhaustive-deps
  // The branch comes from the link the salon shared (?b=b2). No branch choice here.
  // ?s = which salon, ?b = which branch of it.
  const linkTenant = params.get('s')
  const linkBranch = params.get('b')
  const tenantOk = !linkTenant || !store.tenants.some((x) => x.id === linkTenant) || store.tenantId === linkTenant
  const ready = tenantOk && (!linkBranch || !store.branches.some((x) => x.id === linkBranch) || store.branchId === linkBranch)
  useEffect(() => {
    if (!tenantOk) store.switchTenant(linkTenant)
    else if (!ready) store.switchBranch(linkBranch)
  }, [tenantOk, ready, linkTenant, linkBranch]) // eslint-disable-line react-hooks/exhaustive-deps
  const [step, setStep] = useState(1)
  const [ids, setIds] = useState(() => (params.get('svc') && store.svcById[params.get('svc')] ? [params.get('svc')] : []))
  const [staffId, setStaffId] = useState('any')
  const [date, setDate] = useState(todayStr())
  const [start, setStart] = useState(null)
  const [f, setF] = useState({ name: known?.name || '', phone: me?.phone || '' })
  const [err, setErr] = useState('')
  const [done, setDone] = useState(null)

  const mins = ids.reduce((n, id) => n + (store.svcById[id]?.mins || 0), 0)
  const price = ids.reduce((n, id) => n + (store.svcById[id]?.price || 0), 0)
  const slots = useMemo(
    () => freeSlots({ appts: store.appts, staff: store.staff, date, staffId, mins: mins || 30, open: store.salon.open, close: store.salon.close, step: 30 }),
    [store.appts, store.staff, date, staffId, mins, store.salon.open, store.salon.close],
  )
  useEffect(() => {
    if (start && !slots.includes(start)) setStart(null)
  }, [slots, start])
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [step])

  const days = Array.from({ length: 10 }, (_, i) => addDays(todayStr(), i))
  const toggle = (id) => setIds((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]))

  function confirm() {
    setErr('')
    if (!f.name.trim()) return setErr(t('Enter your name'))
    const phone = cleanPhone(f.phone)
    if (phone.length !== 10) return setErr(t('Enter a 10-digit mobile number'))
    const sid = staffId === 'any' ? freeStaff(store.appts, store.staff, date, toMin(start), mins)?.id : staffId
    if (!sid) {
      setStep(2)
      return setErr(t('That time was just taken. Please pick another.'))
    }
    let cust = store.customers.find((c) => c.phone === phone)
    const custId = cust ? cust.id : store.addCustomer({ name: f.name.trim(), phone })
    store.addAppt({ custId, serviceIds: ids, staffId: sid, date, start, mins, price, source: 'online' })
    setDone({ date, start, staff: store.staffById[sid]?.name })
  }

  const svcText = ids.map((id) => store.svcName(id, lang)).join(' + ')

  if (!ready) return <div className="bk" />
  if (done) {
    const msg = `${t('Hi, I booked {svc} on {when} at {time} through your booking link. Name: {name}.', {
      svc: svcText,
      when: fmtDate(done.date, lang),
      time: fmtTime(done.start),
      name: f.name.trim(),
    })}`
    return (
      <div className="bk">
        <BkHeader />
        <div className="bk-body">
          <div className="bk-done">
            <span className="done-ic"><Icon name="check" size={34} stroke={2.4} /></span>
            <h1>{t('You are booked!')}</h1>
            <p>{t('See you at {salon}.', { salon: store.salon.name })}</p>
            <div className="bk-ticket">
              <div><span>{t('When')}</span><b>{fmtDate(done.date, lang, { weekday: 'long', day: 'numeric', month: 'long' })}, {fmtTime(done.start)}</b></div>
              <div><span>{t('Service')}</span><b>{svcText}</b></div>
              <div><span>{t('Stylist')}</span><b>{done.staff}</b></div>
              <div><span>{t('Pay at salon')}</span><b>{rupee(price)}</b></div>
            </div>
            <p className="muted small">{t('You will get a WhatsApp reminder {n} hours before.', { n: store.salon.remindHours })}</p>
            <a className="btn btn-wa btn-lg" href={waLink(store.salon.phone, msg)} target="_blank" rel="noopener"><Icon name="whatsapp" size={20} /> {t('Message the salon')}</a>
            <button className="btn btn-ghost" onClick={() => { setDone(null); setStep(1); setIds([]); setStart(null) }}>{t('Book another')}</button>
            {me ? <Link to="/me" className="btn btn-soft">{t('See my bookings')}</Link> : <Link to="/login" state={{ mode: 'customer' }} className="link small">{t('Sign in to see all your visits')}</Link>}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bk">
      <BkHeader />
      <div className="bk-body">
        <ol className="bk-steps">
          {['Services', 'Date & time', 'Your details'].map((l, i) => (
            <li key={l} className={step === i + 1 ? 'on' : step > i + 1 ? 'past' : ''}>
              <span>{step > i + 1 ? <Icon name="check" size={13} stroke={2.6} /> : i + 1}</span>
              {t(l)}
            </li>
          ))}
        </ol>

        {step === 1 && (
          <>
            <h2 className="bk-h">{t('What would you like?')}</h2>
            {[...CATS, ['other', 'More services']].map(([cat, label]) => {
              const list = store.services.filter((s) => (cat === 'other' ? !KNOWN.includes(s.cat) : s.cat === cat))
              if (!list.length) return null
              return (
                <section key={cat} className="bk-cat">
                  <h3>{t(label)}</h3>
                  {list.map((s) => (
                    <button key={s.id} className={'bk-svc' + (ids.includes(s.id) ? ' on' : '')} onClick={() => toggle(s.id)} aria-pressed={ids.includes(s.id)}>
                      <span className="grow"><b>{store.svcName(s.id, lang)}</b><span className="muted small">{t('{n} min', { n: s.mins })}</span></span>
                      <b className="bk-price">{rupee(s.price)}</b>
                      <span className="bk-check"><Icon name={ids.includes(s.id) ? 'check' : 'plus'} size={16} stroke={2.2} /></span>
                    </button>
                  ))}
                </section>
              )
            })}
          </>
        )}

        {step === 2 && (
          <>
            <h2 className="bk-h">{t('Pick a time')}</h2>
            <span className="slot-label">{t('Stylist')}</span>
            <div className="chips-row scroll">
              <button className={'chip-btn' + (staffId === 'any' ? ' on' : '')} onClick={() => setStaffId('any')}>{t('Anyone free')}</button>
              {store.staff.filter((s) => s.active !== false).map((s) => (
                <button key={s.id} className={'chip-btn' + (staffId === s.id ? ' on' : '')} onClick={() => setStaffId(s.id)}>
                  <i className="dot" style={{ background: s.color }} /> {s.name}
                </button>
              ))}
            </div>
            <span className="slot-label">{t('Date')}</span>
            <div className="day-strip">
              {days.map((d) => (
                <button key={d} className={'day' + (d === date ? ' on' : '')} onClick={() => setDate(d)}>
                  <span>{d === todayStr() ? t('Today') : fmtDate(d, lang, { weekday: 'short' })}</span>
                  <b>{fmtDate(d, 'en', { day: 'numeric' })}</b>
                  <small>{fmtDate(d, lang, { month: 'short' })}</small>
                </button>
              ))}
            </div>
            <span className="slot-label">{t('Time')}</span>
            {slots.length === 0 ? (
              <p className="muted">{t('Fully booked. Please try another day.')}</p>
            ) : (
              <div className="slots">
                {slots.map((s) => (
                  <button key={s} className={'slot' + (s === start ? ' on' : '')} onClick={() => setStart(s)}>{fmtTime(s)}</button>
                ))}
              </div>
            )}
            {err && <p className="form-err">{err}</p>}
          </>
        )}

        {step === 3 && (
          <>
            <h2 className="bk-h">{t('Almost done')}</h2>
            <div className="bk-ticket">
              <div><span>{t('When')}</span><b>{fmtDate(date, lang, { weekday: 'long', day: 'numeric', month: 'long' })}, {fmtTime(start)}</b></div>
              <div><span>{t('Service')}</span><b>{svcText}</b></div>
              <div><span>{t('Pay at salon')}</span><b>{rupee(price)}</b></div>
            </div>
            {known?.found ? (
              <div className="cust-row">
                <span className="avatar" style={{ width: 40, height: 40, background: '#1d1d1f' }}>{known.name[0]}</span>
                <span className="grow"><b>{t('Booking as {name}', { name: known.name })}</b><span className="muted">+91 {known.phone}</span></span>
                <Icon name="check" size={20} className="ok-text" />
              </div>
            ) : (
              <>
                <label className="field"><span>{t('Your name')}</span><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" /></label>
                <label className="field"><span>{t('WhatsApp number')}</span><input inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="98765 43210" autoComplete="tel" /></label>
              </>
            )}
            <p className="muted small">{t('We only use your number to send booking reminders.')}</p>
            {err && <p className="form-err">{err}</p>}
          </>
        )}
      </div>

      <div className="bk-bar">
        <div className="ft-sum">
          <b>{ids.length ? rupee(price) : t('Choose a service')}</b>
          <span>{ids.length ? `${ids.length === 1 ? t('1 service') : t('{n} services', { n: ids.length })} · ${t('{n} min', { n: mins })}` : ''}</span>
        </div>
        {step > 1 && <button className="btn btn-ghost" onClick={() => { setErr(''); setStep(step - 1) }}>{t('Back')}</button>}
        {step === 1 && <button className="btn btn-primary" disabled={!ids.length} onClick={() => setStep(2)}>{t('Next')} <Icon name="arrowR" size={18} /></button>}
        {step === 2 && <button className="btn btn-primary" disabled={!start} onClick={() => { setErr(''); setStep(3) }}>{t('Next')} <Icon name="arrowR" size={18} /></button>}
        {step === 3 && <button className="btn btn-primary" onClick={confirm}><Icon name="check" size={18} /> {t('Confirm booking')}</button>}
      </div>
    </div>
  )
}

function BkHeader() {
  const { salon } = useStore()
  const { t } = useLang()
  const me = getCustomer()
  const sub = [t(salon.tagline), salon.area].filter((x, i, a) => x && a.indexOf(x) === i).join(' · ')
  return (
    <header className="bk-hd">
      <div className="bk-hd-in">
        <span className="shop-badge">{salon.name.slice(0, 1)}</span>
        <div className="grow">
          <b>{salon.name}</b>
          <span>{sub}</span>
        </div>
        <LangSwitch dark />
      </div>
      <div className="bk-hd-meta">
        <span><Icon name="clock" size={14} /> {t('Open {a} – {b}', { a: fmtTime(salon.open), b: fmtTime(salon.close) })}</span>
        <span className="bk-hd-acts">
          <a href={`tel:+91${salon.phone}`}><Icon name="phone" size={14} /> {t('Call')}</a>
          <Link to={me ? '/me' : '/login'} state={me ? undefined : { mode: 'customer' }}><Icon name="user" size={14} /> {me ? t('My account') : t('Sign in')}</Link>
        </span>
      </div>
    </header>
  )
}
