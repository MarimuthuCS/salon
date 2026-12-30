import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Icon from '../Icon'
import { useAuth } from '../auth'
import { LangSwitch, useLang } from '../i18n'
import { fmtDate, rupee } from '../lib'
import { loadBranch, PLANS, readBranches, useStore } from '../store'
import { Sheet, Toaster, toast } from '../app/ui'
import { PinPad } from './Login'
import { PROVIDER } from '../provider'

// Super admin = the software provider. Adds salons (owners), sets their plan, pauses them,
// and can open any salon as its owner to set it up. Demo only: the PIN is checked in the browser.
const ADMIN_KEY = 'salon-admin'
const ADMIN_PIN = '2580'
const STATUS = { active: ['Active', 'st-confirmed'], trial: ['Trial', 'st-waiting'], paused: ['Paused', 'st-noshow'] }

export default function Admin() {
  const { t } = useLang()
  const [ok, setOk] = useState(() => sessionStorage.getItem(ADMIN_KEY) === '1')
  if (!ok)
    return (
      <div className="admin-login">
        <div className="login-top"><Link to="/login" className="link"><Icon name="chevL" size={16} /> {t('Sign in')}</Link><LangSwitch /></div>
        <span className="who-av lg" style={{ background: '#1d1d1f' }}><Icon name="lock" size={30} /></span>
        <h1>{t('Super admin')}</h1>
        <p className="muted">{PROVIDER.name}</p>
        <PinPad check={(p) => p === ADMIN_PIN && (() => { sessionStorage.setItem(ADMIN_KEY, '1'); setOk(true) })} label={t('Enter admin PIN')} demo={t('Demo PIN') + ': ' + ADMIN_PIN} />
      </div>
    )
  return <Dashboard onLogout={() => { sessionStorage.removeItem(ADMIN_KEY); setOk(false) }} />
}

function Dashboard({ onLogout }) {
  const store = useStore()
  const { t, lang } = useLang()
  const { login, logout } = useAuth()
  const nav = useNavigate()
  const [edit, setEdit] = useState(null)
  const [q, setQ] = useState('')

  const rows = useMemo(
    () => store.tenants.map((x) => ({ ...x, sum: store.tenantSummary(x.id) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [store.tenants, store.bills],
  )
  const live = rows.filter((r) => r.status === 'active')
  const mrr = live.reduce((n, r) => n + (PLANS[r.plan]?.price || 0), 0)
  const list = rows.filter((r) => !q.trim() || (r.name + (r.owner || '') + (r.phone || '')).toLowerCase().includes(q.trim().toLowerCase()))

  const openAsOwner = (r) => {
    logout()
    store.switchTenant(r.id)
    login({ role: 'owner', name: 'Owner', staffId: null, tenantId: r.id })
    nav('/app')
  }

  return (
    <div className="admin">
      <header className="admin-top">
        <span className="shop-badge sm admin-badge"><Icon name="lock" size={15} /></span>
        <span className="grow admin-who"><b>{t('Super admin')}</b><small>{PROVIDER.name} · +91 {PROVIDER.phone}</small></span>
        <LangSwitch />
        <button className="icon-btn" onClick={onLogout} aria-label={t('Log out')}><Icon name="logout" size={18} /></button>
      </header>

      <main className="page admin-main">
        <div className="page-hd">
          <div>
            <span className="eyebrow">{t('Salon Manager')}</span>
            <h1>{t('Your salons')}</h1>
          </div>
          <button className="btn btn-primary" onClick={() => setEdit({})}><Icon name="plus" size={18} /> {t('Add salon')}</button>
        </div>

        <div className="money-card admin-hero">
          <div className="mc-top"><span>{t('Monthly income')}</span><span className="mc-tag ok">{t('{n} paying', { n: live.length })}</span></div>
          <b className="mc-amt">{rupee(mrr)}</b>
          <div className="cust-stats">
            <span><b>{rows.length}</b>{t('salons')}</span>
            <span><b>{rows.reduce((n, r) => n + r.sum.branches, 0)}</b>{t('branches')}</span>
            <span><b>{rupee(rows.reduce((n, r) => n + r.sum.today, 0))}</b>{t('their sales today')}</span>
          </div>
        </div>

        <div className="search admin-search"><Icon name="search" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search salon or owner')} /></div>

        <div className="admin-grid">
          {list.map((r) => {
            const [sl, sc] = STATUS[r.status] || STATUS.trial
            return (
              <div key={r.id} className="card tenant">
                <div className="tn-hd">
                  <span className="shop-badge md">{r.name.slice(0, 1)}</span>
                  <span className="grow">
                    <b>{r.name}</b>
                    <span className="muted small">{[r.owner, r.phone && '+91 ' + r.phone].filter(Boolean).join(' · ') || r.tagline}</span>
                  </span>
                  <span className={'chip ' + sc}>{t(sl)}</span>
                </div>
                <div className="tn-tags">
                  <span className="chip st-booked">{t(PLANS[r.plan]?.name || r.plan)} · {rupee(PLANS[r.plan]?.price || 0)}/{t('mo')}</span>
                  <span className="chip st-done">{t(r.type === 'men' ? 'Men' : r.type === 'women' ? 'Ladies' : 'Unisex')}</span>
                </div>
                <dl className="tn-stats">
                  <div><dt>{t('Branches')}</dt><dd>{r.sum.branches}</dd></div>
                  <div><dt>{t('Staff')}</dt><dd>{r.sum.staff}</dd></div>
                  <div><dt>{t('Customers')}</dt><dd>{r.sum.customers}</dd></div>
                  <div><dt>{t('This month')}</dt><dd>{rupee(r.sum.month)}</dd></div>
                </dl>
                <p className="muted tiny">{t('Since {d}', { d: fmtDate(r.since, lang, { day: 'numeric', month: 'short', year: 'numeric' }) })} · {t('Owner PIN')} {r.ownerPin}</p>
                <div className="act-grid three">
                  <button className="btn btn-primary btn-sm" onClick={() => openAsOwner(r)}><Icon name="arrowR" size={15} /> {t('Open')}</button>
                  <button className="btn btn-soft btn-sm" onClick={() => setEdit(r)}><Icon name="edit" size={15} /> {t('Edit')}</button>
                  {r.status === 'paused' ? (
                    <button className="btn btn-soft btn-sm ok-text" onClick={() => { store.updateTenant(r.id, { status: 'active' }); toast(t('{name} is active', { name: r.name })) }}>{t('Activate')}</button>
                  ) : (
                    <button className="btn btn-soft btn-sm danger" onClick={() => { store.updateTenant(r.id, { status: 'paused' }); toast(t('{name} is paused', { name: r.name })) }}>{t('Pause')}</button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </main>
      {edit && <TenantSheet value={edit} onClose={() => setEdit(null)} />}
      <Toaster />
    </div>
  )
}

function TenantSheet({ value, onClose }) {
  const store = useStore()
  const { t } = useLang()
  const isNew = !value.id
  const [f, setF] = useState({ name: '', tagline: '', type: 'men', owner: '', phone: '', area: 'Main branch', plan: 'starter', status: 'trial', code: '', ownerPin: String(Math.floor(Math.random() * 9000) + 1000), ...value })
  const [err, setErr] = useState('')
  const set = (p) => setF((x) => ({ ...x, ...p }))
  const save = () => {
    if (!f.name.trim()) return setErr(t('Enter the salon name'))
    if (!f.owner.trim()) return setErr(t('Enter the owner name'))
    if (!/^\d{4}$/.test(f.ownerPin)) return setErr(t('PIN must be 4 digits'))
    // One PIN pad for all salons: the owner PIN must not match anyone else's PIN anywhere.
    const used = store.tenants.flatMap((x) => [
      ...(x.id === value.id ? [] : [x.ownerPin]),
      ...readBranches(x.id).flatMap((b) => { const d = x.id === store.tenantId && b.id === store.branchId ? store : loadBranch(x.id, b.id); return [d.salon.counterPin, ...d.staff.map((st) => st.pin)] }),
    ])
    if (used.includes(f.ownerPin)) return setErr(t('This PIN is already used. Pick another.'))
    const data = { name: f.name.trim(), tagline: f.tagline.trim(), type: f.type, owner: f.owner.trim(), phone: f.phone.replace(/\D/g, '').slice(-10), plan: f.plan, status: f.status, ownerPin: f.ownerPin }
    if (isNew) {
      store.addTenant({ ...data, area: f.area.trim() || 'Main branch' })
      toast(t('{name} added. Owner PIN {p}.', { name: data.name, p: f.ownerPin }))
    } else {
      store.updateTenant(value.id, data)
      toast(t('Saved'))
    }
    onClose()
  }
  return (
    <Sheet open onClose={onClose} title={isNew ? t('Add salon') : t('Edit salon')} footer={<button className="btn btn-primary wide-btn" onClick={save}><Icon name="check" size={18} /> {isNew ? t('Add salon') : t('Save')}</button>}>
      <div className="fsec">
        <label className="field"><span>{t('Salon name')}</span><input value={f.name} onChange={(e) => set({ name: e.target.value })} placeholder={t('e.g. Royal Men’s Salon')} autoFocus={isNew} /></label>
        <label className="field"><span>{t('Tagline')}<em className="opt">{t('optional')}</em></span><input value={f.tagline} onChange={(e) => set({ tagline: e.target.value })} placeholder="A/C Men’s Salon" /></label>
        <div className="field">
          <span>{t('Salon type')}</span>
          <div className="seg seg-big">
            {[['men', 'Men'], ['women', 'Ladies'], ['unisex', 'Unisex']].map(([k, l]) => (
              <button key={k} className={f.type === k ? 'on' : ''} onClick={() => set({ type: k })} disabled={!isNew}>{t(l)}</button>
            ))}
          </div>
          {isNew && <span className="muted tiny">{t('Sets the starting services and prices. The owner can change them.')}</span>}
        </div>
        {isNew && <label className="field"><span>{t('First branch / area')}</span><input value={f.area} onChange={(e) => set({ area: e.target.value })} /></label>}
      </div>
      <div className="fsec">
        <div className="grid-2 tight">
          <label className="field"><span>{t('Owner name')}</span><input value={f.owner} onChange={(e) => set({ owner: e.target.value })} /></label>
          <label className="field"><span>{t('Owner mobile')}</span><input inputMode="tel" value={f.phone} onChange={(e) => set({ phone: e.target.value })} /></label>
        </div>
        <div className="grid-2 tight">
          <label className="field"><span>{t('Owner PIN')}</span><input className="pin-in" inputMode="numeric" value={f.ownerPin} onChange={(e) => set({ ownerPin: e.target.value.replace(/\D/g, '').slice(0, 4) })} /></label>
        </div>
      </div>
      <div className="fsec">
        <div className="field">
          <span>{t('Plan')}</span>
          <div className="plan-pick">
            {Object.entries(PLANS).map(([k, p]) => (
              <button key={k} className={f.plan === k ? 'on' : ''} onClick={() => set({ plan: k })}>
                <b>{t(p.name)}</b>
                <span>{rupee(p.price)}/{t('mo')}</span>
                <small>{p.branches > 1 ? t('Up to {n} branches', { n: p.branches }) : t('1 branch')}</small>
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <span>{t('Status')}</span>
          <div className="seg seg-big">
            {Object.entries(STATUS).map(([k, [l]]) => (
              <button key={k} className={f.status === k ? 'on' : ''} onClick={() => set({ status: k })}>{t(l)}</button>
            ))}
          </div>
        </div>
      </div>
      {err && <p className="form-err">{err}</p>}
    </Sheet>
  )
}
