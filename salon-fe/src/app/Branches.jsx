import { useMemo, useState } from 'react'
import Icon from '../Icon'
import { useLang } from '../i18n'
import { rupee } from '../lib'
import { branchToday, PLANS, useStore } from '../store'
import { Sheet, toast } from './ui'

// Today's numbers for every branch. The open branch uses live data.
export function useBranchTotals() {
  const store = useStore()
  return useMemo(
    () => store.branches.map((b) => ({ ...b, ...branchToday(store.dataOf(b.id)) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [store.branches, store.bills, store.appts, store.staff, store.branchId],
  )
}

// Owner's switch: shows each branch with today's sales; tap one to open it.
export function BranchSheet({ onClose }) {
  const store = useStore()
  const { t } = useLang()
  const rows = useBranchTotals()
  const [adding, setAdding] = useState(false)
  const [f, setF] = useState({ name: store.salon.name, area: '', phone: '' })
  const total = rows.reduce((n, r) => n + r.total, 0)
  const add = () => {
    if (!f.area.trim()) return
    const id = store.addBranch({ name: f.name.trim(), area: f.area.trim(), phone: f.phone.trim() })
    store.switchBranch(id)
    toast(t('Branch added'))
    onClose()
  }
  return (
    <Sheet open onClose={onClose} title={adding ? t('Add branch') : t('Branches')}>
      {!adding ? (
        <>
          <div className="br-total">
            <span className="muted small">{t('All branches today')}</span>
            <b>{rupee(total)}</b>
            <span className="muted small">{t('{n} customers', { n: rows.reduce((n, r) => n + r.customers, 0) })}</span>
          </div>
          <ul className="action-list">
            {rows.map((r) => (
              <li key={r.id}>
                <button onClick={() => { store.switchBranch(r.id); toast(t('Opened {b}', { b: r.area || r.name })); onClose() }}>
                  <span className="action-ic" style={{ background: r.id === store.branchId ? 'var(--accent)' : '#1d1d1f' }}><Icon name="store" size={20} /></span>
                  <span className="grow">
                    <b>{r.area || r.name}</b>
                    <span className="muted small">{t('{n} customers', { n: r.customers })} · {t('{n} chairs', { n: r.chairs })}{r.waiting ? ' · ' + t('{n} waiting', { n: r.waiting }) : ''}</span>
                  </span>
                  <span className="row-end">
                    <b>{rupee(r.total)}</b>
                    {r.id === store.branchId && <span className="chip st-confirmed">{t('Open now')}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {rows.length >= (PLANS[store.tenant.plan]?.branches || 1) ? (
            <p className="note"><Icon name="lock" size={15} /> {t('Your {plan} plan has {n} branch. Ask for the Multi-branch plan to add more.', { plan: t(PLANS[store.tenant.plan]?.name || ''), n: PLANS[store.tenant.plan]?.branches || 1 })}</p>
          ) : (
            <button className="btn btn-soft wide-btn" onClick={() => setAdding(true)}><Icon name="plus" size={18} /> {t('Add branch')}</button>
          )}
        </>
      ) : (
        <>
          <div className="fsec">
            <label className="field"><span>{t('Shop name')}</span><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
            <label className="field"><span>{t('Branch name or area')}</span><input value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} placeholder={t('e.g. Bus stand')} autoFocus /></label>
            <label className="field"><span>{t('Branch phone')}<em className="opt">{t('optional')}</em></span><input inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
          </div>
          <p className="muted small">{t('Services and prices are copied from this branch. Add barbers after.')}</p>
          <div className="act-grid">
            <button className="btn btn-soft" onClick={() => setAdding(false)}>{t('Back')}</button>
            <button className="btn btn-primary" disabled={!f.area.trim()} onClick={add}><Icon name="check" size={18} /> {t('Add branch')}</button>
          </div>
        </>
      )}
    </Sheet>
  )
}

// Owner's Today: one line per branch.
export function AllBranchesCard() {
  const store = useStore()
  const { t } = useLang()
  const rows = useBranchTotals()
  if (rows.length < 2) return null
  const total = rows.reduce((n, r) => n + r.total, 0)
  const max = Math.max(1, ...rows.map((r) => r.total))
  return (
    <section className="group">
      <div className="group-hd"><h2>{t('All branches')}</h2><span className="muted small">{rupee(total)} {t('today')}</span></div>
      <ul className="card list">
        {rows.map((r) => (
          <li key={r.id}>
            <button className="row" onClick={() => store.switchBranch(r.id)}>
              <span className="sq-ic" style={{ background: r.id === store.branchId ? 'var(--accent)' : '#1d1d1f' }}><Icon name="store" size={16} /></span>
              <span className="grow">
                <b>{r.area || r.name}</b>
                <span className="meter"><i style={{ width: (r.total / max) * 100 + '%' }} /></span>
                <span className="muted small">{t('{n} customers', { n: r.customers })} · {t('This month')} {rupee(r.month)}</span>
              </span>
              <b className="price">{rupee(r.total)}</b>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
