import { useState } from 'react'
import Credit from '../Credit.jsx'
import { Link } from 'react-router-dom'
import Icon from '../Icon'
import { useAuth } from '../auth'
import { LangSwitch, useLang } from '../i18n'
import { fmtTime, rupee } from '../lib'
import { loadBranch, readBranches, useStore } from '../store'
import { bookingLink } from './msg'
import { copyLink } from './Today'
import { Avatar, Sheet, toast } from './ui'
import { BranchSheet } from './Branches'
import { CATS } from '../pages/Book'

const COLORS = ['#b5577b', '#3f7f8c', '#c08a3e', '#6b5aa6', '#4f7a4a', '#a4553a']

// iPhone-style settings: short menu rows, each opens a small sheet.
export default function Settings() {
  const store = useStore()
  const { t } = useLang()
  const { logout } = useAuth()
  const [open, setOpen] = useState(null) // which section sheet
  const [view, setView] = useState(null) // 'services' | 'team'
  const s = store.salon

  if (view === 'services') return <ServicesView onBack={() => setView(null)} />
  if (view === 'team') return <TeamView onBack={() => setView(null)} />

  const present = store.staff.filter((x) => x.active !== false).length
  const groups = [
    {
      title: 'Shop',
      rows: [
        { id: 'details', icon: 'store', tone: 'blue', label: 'Shop details', value: s.phone },
        { id: 'hours', icon: 'clock', tone: 'orange', label: 'Opening hours', value: `${fmtTime(s.open)} – ${fmtTime(s.close)}` },
        { id: 'branches', icon: 'store', tone: 'purple', label: 'Branches', value: t('{n} branches', { n: store.branches.length }) },
      ],
    },
    {
      title: 'Team & services',
      rows: [
        { go: 'services', icon: 'scissors', tone: 'purple', label: 'Services & prices', value: t('{n} services', { n: store.services.length }) },
        { go: 'team', icon: 'users', tone: 'pink', label: 'Barbers', value: t('{n} working', { n: present }) },
        { id: 'pins', icon: 'lock', tone: 'gray', label: 'Phones & PINs', value: t('Owner · Counter') },
      ],
    },
    {
      title: 'Money',
      rows: [{ id: 'billing', icon: 'receipt', tone: 'green', label: 'Billing & GST', value: `${s.prefix} · ${s.gst ? 'GST ' + s.gstRate + '%' : t('No GST')}` }],
    },
    {
      title: 'Customers',
      rows: [
        { id: 'wa', icon: 'whatsapp', tone: 'green', label: 'WhatsApp reminders', value: t('{n} h before', { n: s.remindHours }) },
        { id: 'link', icon: 'link', tone: 'blue', label: 'Online booking link', value: '' },
      ],
    },
  ]

  return (
    <div className="page narrow">
      <header className="large-title">
        {store.branches.length > 1 && <span className="eyebrow">{t('Branch')}: {store.branch.area}</span>}
        <h1>{t('Settings')}</h1>
      </header>

      <button className="card shop-card" onClick={() => setOpen('details')}>
        <span className="shop-badge lg">{s.name.slice(0, 1)}</span>
        <span className="grow">
          <b>{s.name}</b>
          <span className="muted">{s.tagline || s.area}</span>
          <span className="shop-meta"><span><Icon name="phone" size={13} /> {s.phone}</span><span><Icon name="clock" size={13} /> {fmtTime(s.open)} – {fmtTime(s.close)}</span></span>
        </span>
        <Icon name="chevR" size={18} className="muted" />
      </button>

      {groups.map((g) => (
        <section key={g.title} className="set-group">
          <h2 className="set-hd">{t(g.title)}</h2>
          <ul className="card list">
            {g.rows.map((r) => (
              <li key={r.label}>
                <button className="row" onClick={() => (r.go ? setView(r.go) : setOpen(r.id))}>
                  <span className={'sq-ic ' + r.tone}><Icon name={r.icon} size={17} /></span>
                  <span className="grow"><b>{t(r.label)}</b></span>
                  {r.value && <span className="row-val">{r.value}</span>}
                  <Icon name="chevR" size={17} className="chev" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section className="set-group">
        <h2 className="set-hd">{t('App')}</h2>
        <ul className="card list">
          <li>
            <div className="row">
              <span className="sq-ic gray"><Icon name="globe" size={17} /></span>
              <span className="grow"><b>{t('Language')}</b></span>
              <LangSwitch />
            </div>
          </li>
          <li>
            <button className="row" onClick={() => { if (confirm(t('Reset all demo data?'))) { store.reset(); toast(t('Demo data reset')) } }}>
              <span className="sq-ic orange"><Icon name="refresh" size={17} /></span>
              <span className="grow"><b>{t('Reset demo data')}</b><span className="muted small">{t('All data stays in this browser. Reset brings back the sample salon.')}</span></span>
            </button>
          </li>
          <li>
            <button className="row" onClick={logout}>
              <span className="sq-ic red"><Icon name="logout" size={17} /></span>
              <span className="grow"><b className="danger-text">{t('Switch user / Log out')}</b></span>
            </button>
          </li>
        </ul>
      </section>
      <Credit className="center" />

      {open === 'branches' && <BranchSheet onClose={() => setOpen(null)} />}
      {open === 'details' && (
        <SalonSheet title={t('Shop details')} onClose={() => setOpen(null)}>
          {(f, set) => (
            <>
              <label className="field"><span>{t('Salon name')}</span><input value={f.name} onChange={(e) => set({ name: e.target.value })} /></label>
              <label className="field"><span>{t('Tagline')}</span><input value={f.tagline || ''} onChange={(e) => set({ tagline: e.target.value })} placeholder="A/C Men’s Saloon" /></label>
              <label className="field"><span>{t('Area / address')}</span><input value={f.area} onChange={(e) => set({ area: e.target.value })} /></label>
              <label className="field"><span>{t('Salon phone')}</span><input inputMode="tel" value={f.phone} onChange={(e) => set({ phone: e.target.value })} /></label>
              <label className="field"><span>{t('Google review link')}<em className="opt">{t('optional')}</em></span><input value={f.reviewLink || ''} onChange={(e) => set({ reviewLink: e.target.value })} placeholder="https://g.page/r/..." /></label>
            </>
          )}
        </SalonSheet>
      )}
      {open === 'hours' && (
        <SalonSheet title={t('Opening hours')} onClose={() => setOpen(null)}>
          {(f, set) => (
            <div className="grid-2 tight">
              <label className="field"><span>{t('Opens')}</span><input type="time" value={f.open} onChange={(e) => set({ open: e.target.value })} /></label>
              <label className="field"><span>{t('Closes')}</span><input type="time" value={f.close} onChange={(e) => set({ close: e.target.value })} /></label>
            </div>
          )}
        </SalonSheet>
      )}
      {open === 'billing' && (
        <SalonSheet title={t('Billing & GST')} onClose={() => setOpen(null)}>
          {(f, set) => (
            <>
              <div className="grid-2 tight">
                <label className="field"><span>{t('Bill number prefix')}</span><input value={f.prefix} onChange={(e) => set({ prefix: e.target.value.toUpperCase().slice(0, 4) })} /></label>
                <label className="field"><span>{t('Opening cash (₹)')}</span><input type="number" min="0" inputMode="numeric" value={f.openingCash} onChange={(e) => set({ openingCash: Number(e.target.value) || 0 })} /></label>
              </div>
              <label className="switch-row">
                <span className="grow"><b>{t('Add GST to bills ({n}%)', { n: f.gstRate })}</b></span>
                <input type="checkbox" className="switch" checked={!!f.gst} onChange={(e) => set({ gst: e.target.checked })} />
              </label>
              {f.gst && <label className="field"><span>{t('GST number')}</span><input value={f.gstNo || ''} onChange={(e) => set({ gstNo: e.target.value.toUpperCase() })} placeholder="33ABCDE1234F1Z5" /></label>}
            </>
          )}
        </SalonSheet>
      )}
      {open === 'wa' && (
        <SalonSheet title={t('WhatsApp reminders')} onClose={() => setOpen(null)}>
          {(f, set) => (
            <>
              <Stepper label={t('Remind before (hours)')} value={f.remindHours} min={1} max={24} onChange={(v) => set({ remindHours: v })} />
              <Stepper label={t('Win-back after (days)')} value={f.winbackDays} min={7} max={120} step={5} onChange={(v) => set({ winbackDays: v })} />
              <Stepper label={t('Offer (%)')} value={f.offer} min={0} max={50} step={5} onChange={(v) => set({ offer: v })} />
            </>
          )}
        </SalonSheet>
      )}
      {open === 'pins' && (
        <SalonSheet title={t('Phones & PINs')} onClose={() => setOpen(null)}>
          {(f, set) => (
            <>
              <p className="muted small">{t('Each barber logs in on his own phone with his PIN. The counter PIN is for one shared shop phone.')}</p>
              <div className="grid-2 tight">
                <label className="field"><span>{t('Owner PIN')}</span><input className="pin-in" inputMode="numeric" value={f.ownerPin || ''} onChange={(e) => set({ ownerPin: e.target.value.replace(/\D/g, '').slice(0, 4) })} /></label>
                <label className="field"><span>{t('Counter PIN')}</span><input className="pin-in" inputMode="numeric" value={f.counterPin || ''} onChange={(e) => set({ counterPin: e.target.value.replace(/\D/g, '').slice(0, 4) })} /></label>
              </div>
              <p className="muted small">{t("Barber PINs are under Barbers.")}</p>
            </>
          )}
        </SalonSheet>
      )}
      {open === 'link' && (
        <Sheet open onClose={() => setOpen(null)} title={t('Online booking link')}>
          <p className="muted">{t('Share this link on WhatsApp, Instagram or Google. Customers pick a service and time themselves.')}</p>
          <div className="linkbox"><code>{bookingLink()}</code></div>
          <div className="act-grid">
            <button className="btn btn-primary" onClick={() => copyLink(t)}><Icon name="copy" size={18} /> {t('Copy link')}</button>
            <Link className="btn btn-soft" to="/book" target="_blank"><Icon name="link" size={18} /> {t('Open')}</Link>
          </div>
        </Sheet>
      )}
    </div>
  )
}

// Edits a copy of the salon settings; Save writes it back.
function SalonSheet({ title, onClose, children }) {
  const store = useStore()
  const { t } = useLang()
  const [f, setF] = useState(store.salon)
  const set = (patch) => setF((x) => ({ ...x, ...patch }))
  const save = () => {
    store.setSalon(f)
    toast(t('Settings saved'))
    onClose()
  }
  return (
    <Sheet open onClose={onClose} title={title} footer={<button className="btn btn-primary wide-btn" onClick={save}><Icon name="check" size={18} /> {t('Save')}</button>}>
      <div className="fsec">{children(f, set)}</div>
    </Sheet>
  )
}

function Stepper({ label, value, min, max, step = 1, onChange }) {
  const v = Number(value) || 0
  return (
    <div className="step-row">
      <span className="grow">{label}</span>
      <div className="stepper lg">
        <button onClick={() => onChange(Math.max(min, v - step))} aria-label="−">−</button>
        <b>{v}</b>
        <button onClick={() => onChange(Math.min(max, v + step))} aria-label="+">+</button>
      </div>
    </div>
  )
}

function SubHead({ title, onBack, action }) {
  const { t } = useLang()
  return (
    <>
      {onBack && <button className="back-link" onClick={onBack}><Icon name="chevL" size={20} /> {t('Settings')}</button>}
      <header className="page-hd">
        <h1>{title}</h1>
        {action}
      </header>
    </>
  )
}

export function ServicesView({ onBack }) {
  const store = useStore()
  const { t, lang } = useLang()
  const [svc, setSvc] = useState(null)
  return (
    <div className="page narrow">
      <SubHead title={t('Services & prices')} onBack={onBack} action={<button className="btn btn-primary btn-sm" onClick={() => setSvc({ name: '', ta: '', mins: 30, price: 150 })}><Icon name="plus" size={16} /> {t('Add')}</button>} />
      <p className="muted">{t('Tap a service to change its price or time. New prices show on the booking page and bills at once.')}</p>
      <ul className="card list">
        {store.services.map((s) => (
          <li key={s.id}>
            <button className="row" onClick={() => setSvc(s)}>
              <span className="svc-ic"><Icon name="scissors" size={16} /></span>
              <span className="grow"><b>{store.svcName(s.id, lang)}</b><span className="muted small">{t('{n} min', { n: s.mins })}</span></span>
              <span className="price">{rupee(s.price)}</span>
              <Icon name="chevR" size={17} className="chev" />
            </button>
          </li>
        ))}
      </ul>
      {svc && <ServiceSheet value={svc} onClose={() => setSvc(null)} />}
    </div>
  )
}

function TeamView({ onBack }) {
  const store = useStore()
  const { t } = useLang()
  const [stf, setStf] = useState(null)
  return (
    <div className="page narrow">
      <SubHead title={t('Barbers')} onBack={onBack} action={<button className="btn btn-primary btn-sm" onClick={() => setStf({ name: '', role: 'Barber', color: COLORS[store.staff.length % COLORS.length] })}><Icon name="plus" size={16} /> {t('Add')}</button>} />
      {store.branches.length > 1 && <p className="muted small">{t('Barbers of {b}. Switch branch at the top to manage another branch.', { b: store.branch.area })}</p>}
      <ul className="card list">
        {store.staff.map((s) => (
          <li key={s.id} className={s.active === false ? 'off' : ''}>
            <button className="row" onClick={() => setStf(s)}>
              <Avatar name={s.name} size={40} color={s.color} />
              <span className="grow">
                <b>{s.name}</b>
                <span className="muted small">{t(s.role)}{s.chair ? ' · ' + t('Chair {n}', { n: s.chair }) : ''} · {s.commission ?? 0}%</span>
              </span>
              {s.active === false ? <span className="chip st-done">{t('On leave')}</span> : <span className="chip st-confirmed">{t('Working')}</span>}
              <Icon name="chevR" size={17} className="chev" />
            </button>
          </li>
        ))}
      </ul>
      {stf && <StaffSheet value={stf} onClose={() => setStf(null)} />}
    </div>
  )
}

function ServiceSheet({ value, onClose }) {
  const store = useStore()
  const { t } = useLang()
  const [f, setF] = useState(value)
  const save = () => {
    if (!f.name.trim()) return
    store.saveService({ ...f, name: f.name.trim(), mins: Number(f.mins) || 15, price: Number(f.price) || 0 })
    toast(t('Service saved'))
    onClose()
  }
  return (
    <Sheet
      open
      onClose={onClose}
      title={value.id ? t('Edit service') : t('Add service')}
      footer={
        <>
          {value.id && (
            <button className="btn btn-ghost danger" onClick={() => { store.removeService(value.id); toast(t('Service removed')); onClose() }}>
              <Icon name="trash" size={16} /> {t('Remove')}
            </button>
          )}
          <button className="btn btn-primary" onClick={save}><Icon name="check" size={18} /> {t('Save')}</button>
        </>
      }
    >
      <div className="fsec">
        <label className="field"><span>{t('Service name')}</span><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus={!value.id} /></label>
        <label className="field"><span>{t('Name in Tamil')}</span><input value={f.ta || ''} onChange={(e) => setF({ ...f, ta: e.target.value })} /></label>
        <label className="field">
          <span>{t('Category')}</span>
          <select value={f.cat || 'hair'} onChange={(e) => setF({ ...f, cat: e.target.value })}>
            {CATS.map(([k, l]) => <option key={k} value={k}>{t(l)}</option>)}
          </select>
        </label>
        <div className="grid-2 tight">
          <label className="field"><span>{t('Time (minutes)')}</span><input type="number" min="5" step="5" inputMode="numeric" value={f.mins} onChange={(e) => setF({ ...f, mins: e.target.value })} /></label>
          <label className="field"><span>{t('Price (₹)')}</span><input type="number" min="0" step="10" inputMode="numeric" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></label>
        </div>
      </div>
    </Sheet>
  )
}

function StaffSheet({ value, onClose }) {
  const store = useStore()
  const { t } = useLang()
  const [f, setF] = useState({ active: true, ...value })
  const [err, setErr] = useState('')
  const save = () => {
    if (!f.name.trim()) return
    // Staff sign in with only their PIN, so no two people may share one.
    // One PIN pad for every salon, so a PIN must be unique across all of them.
    const taken = store.tenants.flatMap((tn) => [
      tn.ownerPin,
      ...(tn.id === store.tenantId ? store.branches : readBranches(tn.id)).flatMap((b) => {
        const d = tn.id === store.tenantId ? store.dataOf(b.id) : loadBranch(tn.id, b.id)
        return [d.salon.counterPin, ...d.staff.filter((x) => !(tn.id === store.tenantId && b.id === store.branchId && x.id === value.id)).map((x) => x.pin)]
      }),
    ])
    if (f.pin && (f.pin.length !== 4 || taken.includes(f.pin))) return setErr(f.pin.length !== 4 ? t('PIN must be 4 digits') : t('This PIN is already used. Pick another.'))
    store.saveStaff({ ...f, name: f.name.trim() })
    toast(t('Team saved'))
    onClose()
  }
  return (
    <Sheet open onClose={onClose} title={value.id ? t('Edit team member') : t('Add team member')} footer={<button className="btn btn-primary wide-btn" onClick={save}><Icon name="check" size={18} /> {t('Save')}</button>}>
      <div className="fsec">
        <label className="field"><span>{t('Name')}</span><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus={!value.id} /></label>
        <label className="field">
          <span>{t('Role')}</span>
          <select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
            {['Senior barber', 'Barber', 'Stylist', 'Trainee'].map((r) => <option key={r} value={r}>{t(r)}</option>)}
          </select>
        </label>
        <div className="field">
          <span>{t('Colour in diary')}</span>
          <div className="swatches">
            {COLORS.map((c) => (
              <button key={c} className={f.color === c ? 'on' : ''} style={{ background: c }} onClick={() => setF({ ...f, color: c })} aria-label={c} />
            ))}
          </div>
        </div>
      </div>
      <div className="fsec">
        <div className="grid-3 always">
          <label className="field">
            <span>{t('Commission %')}</span>
            <input type="number" min="0" max="80" inputMode="numeric" value={f.commission ?? 25} onChange={(e) => setF({ ...f, commission: Number(e.target.value) || 0 })} />
          </label>
          <label className="field">
            <span>{t('Chair number')}</span>
            <input type="number" min="1" max="30" inputMode="numeric" value={f.chair ?? ''} onChange={(e) => setF({ ...f, chair: Number(e.target.value) || null })} />
          </label>
          <label className="field">
            <span>{t('Login PIN')}</span>
            <input className="pin-in" inputMode="numeric" value={f.pin || ''} onChange={(e) => setF({ ...f, pin: e.target.value.replace(/\D/g, '').slice(0, 4) })} />
          </label>
        </div>
      </div>
      {err && <p className="form-err">{err}</p>}
      <label className="switch-row fsec">
        <span className="grow"><b>{t('Working today')}</b><span className="muted small">{t('Turn off if on leave')}</span></span>
        <input type="checkbox" className="switch" checked={f.active !== false} onChange={(e) => setF({ ...f, active: e.target.checked })} />
      </label>
    </Sheet>
  )
}
