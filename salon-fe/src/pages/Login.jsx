import { useEffect, useMemo, useState } from 'react'
import Credit from '../Credit.jsx'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import Icon from '../Icon'
import { useAuth } from '../auth'
import { DEMO_OTP, DEMO_PHONE, getCustomer, setCustomer } from '../customer'
import { LangSwitch, useLang } from '../i18n'
import { loadBranch, readBranches, useStore } from '../store'
import { PROVIDER } from '../provider'
import { cleanPhone, waLink } from '../lib'

// One sign-in page: Owner · Staff · Customer.
export default function Login() {
  const { user, login } = useAuth()
  const store = useStore()
  const { t } = useLang()
  const loc = useLocation()
  const nav = useNavigate()
  const [mode, setMode] = useState(loc.state?.mode === 'customer' ? 'customer' : 'team')
  const [phone, setPhone] = useState('')
  const [otpFor, setOtpFor] = useState(null)
  const [phoneErr, setPhoneErr] = useState('')
  const [pausedHit, setPausedHit] = useState(null)
  const [preset, setPreset] = useState(null) // demo: tap a name to fill its PIN
  const to = loc.state?.from || '/app'
  const dataOf = (tid, bid) => (tid === store.tenantId ? store.dataOf(bid) : loadBranch(tid, bid))
  const branchesOf = (tid) => (tid === store.tenantId ? store.branches : readBranches(tid))

  // Every PIN of every salon: owners, counter phones and barbers. One PIN pad for all;
  // the PIN alone tells us the salon, the person and their branch.
  const pins = useMemo(() => {
    const list = []
    for (const tn of store.tenants) {
      list.push({ pin: tn.ownerPin, tenant: tn, user: { role: 'owner', name: 'Owner', staffId: null, tenantId: tn.id }, label: t('Owner'), short: t('Owner') })
      for (const b of branchesOf(tn.id)) {
        const d = dataOf(tn.id, b.id)
        list.push({ pin: d.salon.counterPin, tenant: tn, user: { role: 'counter', name: 'Counter', staffId: null, branchId: b.id, tenantId: tn.id }, label: t('Counter') + ' · ' + (b.area || ''), short: t('Counter') })
        for (const s of d.staff) if (s.active !== false && s.pin) list.push({ pin: s.pin, tenant: tn, user: { role: 'staff', name: s.name, staffId: s.id, branchId: b.id, tenantId: tn.id }, label: s.name + ' · ' + (b.area || ''), short: s.name, color: s.color })
      }
    }
    return list
  }, [store, t]) // eslint-disable-line react-hooks/exhaustive-deps
  const teamCheck = (pin) => {
    const hit = pins.find((x) => x.pin === pin)
    if (!hit) return null
    if (hit.tenant.status === 'paused') return () => setPausedHit(hit.tenant)
    // The app opens this person's salon (and branch, via the layout) after sign-in.
    return () => { store.switchTenant(hit.tenant.id); login(hit.user) }
  }
  // A customer belongs to the salon where their number is saved.
  const custCheck = (pin) =>
    pin === DEMO_OTP &&
    (() => {
      const tn = store.tenants.find((x) => branchesOf(x.id).some((b) => dataOf(x.id, b.id).customers.some((c) => c.phone === otpFor)))
      const tid = tn?.id || store.tenantId
      store.switchTenant(tid)
      setCustomer({ phone: otpFor, tid })
      nav('/me')
    })

  if (user) return <Navigate to={to} replace />
  if (mode === 'customer' && getCustomer() && !otpFor) return <Navigate to="/me" replace />

  const sendOtp = () => {
    const p = cleanPhone(phone)
    if (p.length !== 10) return setPhoneErr(t('Enter a 10-digit mobile number'))
    setPhoneErr('')
    setOtpFor(p)
  }

  return (
    <div className="login">
      <div className="login-art">
        <Link to="/" className="brand light">
          <span className="shop-badge md"><Icon name="scissors" size={18} /></span>
          <b>{t('Salon Manager')}</b>
        </Link>
        <div className="login-pitch">
          <h2>{t('Every chair. Every branch.')} <em>{t('One app.')}</em></h2>
          <ul>
            <li><Icon name="chart" size={18} /> {t('Owner sees every branch and every rupee')}</li>
            <li><Icon name="scissors" size={18} /> {t('Barbers see their own chair and earnings')}</li>
            <li><Icon name="user" size={18} /> {t('Customers see their visits and book again')}</li>
          </ul>
        </div>
      </div>

      <div className="login-card">
        <div className="login-top">
          <Link to="/" className="link"><Icon name="chevL" size={16} /> {t('Website')}</Link>
          <LangSwitch />
        </div>

        <div className="who-hd">
          <span className="shop-badge"><Icon name="scissors" size={22} /></span>
          <div className="grow">
            <b>{t('Salon Manager')}</b>
            <span className="muted small">{t('Your salon opens after you sign in')}</span>
          </div>
        </div>
        <h1>{t('Sign in')}</h1>

        <div className="seg seg-big role-seg" role="tablist">
          {[
            ['team', 'scissors', 'Owner & staff'],
            ['customer', 'user', 'Customer'],
          ].map(([k, ic, l]) => (
            <button key={k} role="tab" aria-selected={mode === k} className={mode === k ? 'on' : ''} onClick={() => { setMode(k); setOtpFor(null) }}>
              <Icon name={ic} size={16} /> {t(l)}
            </button>
          ))}
        </div>

        {pausedHit && (
          <>
            <div className="closed-box bad"><Icon name="lock" size={20} /><span><b>{pausedHit.name}: {t('This salon’s plan is paused')}</b><span>{t('Please contact your software provider.')}</span></span></div>
            <a className="btn btn-wa btn-lg wide-btn" href={waLink(PROVIDER.phone, `Hi ${PROVIDER.name}, ${pausedHit.name} plan is paused. Please activate.`)} target="_blank" rel="noopener"><Icon name="whatsapp" size={18} /> {t('WhatsApp {name}', { name: PROVIDER.name })}</a>
            <button className="btn btn-ghost" onClick={() => setPausedHit(null)}>{t('Back')}</button>
          </>
        )}
        {mode === 'team' && !pausedHit && (
          <>
            <PinPad key="team" check={teamCheck} label={t('Enter your PIN')} preset={preset} />
            <div className="demo-rows">
              <span className="demo-rows-hd"><Icon name="sparkle" size={13} /> {t('Demo · tap a name to sign in')}</span>
              {store.tenants.map((tn) => (
                <div key={tn.id} className="dp-row">
                  <span className="dp-name">{tn.name}</span>
                  <div className="dp-chips">
                    {pins.filter((x) => x.tenant.id === tn.id && x.user.role !== 'counter').map((x) => (
                      <button key={x.pin} className={x.user.role === 'owner' ? 'own' : ''} style={{ '--c': x.color }} onClick={() => setPreset({ pin: x.pin, n: Date.now() })}>
                        {x.user.role === 'owner' ? <Icon name="star" size={12} /> : <i />}
                        {x.short} <em>{x.pin}</em>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {mode === 'customer' && !otpFor && (
          <div className="fsec login-form">
            <label className="field">
              <span>{t('Your mobile number')}</span>
              <input inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98765 43210" onKeyDown={(e) => e.key === 'Enter' && sendOtp()} />
            </label>
            {phoneErr && <p className="form-err">{phoneErr}</p>}
            <button className="btn btn-primary btn-lg wide-btn" onClick={sendOtp}>{t('Get OTP')} <Icon name="arrowR" size={18} /></button>
            <button className="link center" onClick={() => setPhone(DEMO_PHONE)}><Icon name="sparkle" size={14} /> {t('Use demo customer')} ({DEMO_PHONE})</button>
          </div>
        )}
        {mode === 'customer' && otpFor && (
          <PinPad key={otpFor} check={custCheck} label={t('Enter the OTP sent to {p}', { p: otpFor })} demo={t('Demo OTP') + ': ' + DEMO_OTP} />
        )}
        <Link to="/admin" className="link small center admin-link"><Icon name="lock" size={13} /> {t('Super admin')}</Link>
        <Credit />
      </div>
    </div>
  )
}

export function PinPad({ check, label, demo, preset }) {
  const { t } = useLang()
  const [pin, setPin] = useState('')
  const [err, setErr] = useState(false)
  useEffect(() => {
    if (preset) setPin(preset.pin)
  }, [preset])
  // Check once the 4th digit is in. Effects depend on booleans so they run once per attempt.
  const go = pin.length === 4 ? check(pin) : null
  const ok = !!go
  const bad = pin.length === 4 && !go
  useEffect(() => {
    if (!bad) return
    setErr(true)
    const id = setTimeout(() => { setPin(''); setErr(false) }, 700)
    return () => clearTimeout(id)
  }, [bad])
  useEffect(() => {
    if (ok) go()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ok])
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return
      if (/^\d$/.test(e.key)) setPin((v) => (v.length < 4 ? v + e.key : v))
      else if (e.key === 'Backspace') setPin((v) => v.slice(0, -1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const press = (d) => setPin((v) => (v.length < 4 ? v + d : v))
  return (
    <div className="pin-box">
      <p className="muted">{err ? <span className="danger-text">{t('Wrong PIN. Try again.')}</span> : label}</p>
      <div className={'pin-dots' + (err ? ' shake' : '')} aria-label={t('PIN')}>
        {[0, 1, 2, 3].map((i) => <i key={i} className={i < pin.length ? 'on' : ''} />)}
      </div>
      <div className="pin-pad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} onClick={() => press(d)}>{d}</button>
        ))}
        <span />
        <button onClick={() => press('0')}>0</button>
        <button className="pin-del" onClick={() => setPin((v) => v.slice(0, -1))} aria-label={t('Delete')}><Icon name="chevL" size={22} /></button>
      </div>
      {demo && <p className="muted tiny">{demo}</p>}
    </div>
  )
}
