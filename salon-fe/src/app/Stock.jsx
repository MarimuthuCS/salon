import { useState } from 'react'
import Icon from '../Icon'
import { useLang } from '../i18n'
import { rupee } from '../lib'
import { useStore } from '../store'
import { Sheet, toast } from './ui'

// Products used in services and sold at the counter, with low-stock warnings.
export default function Stock() {
  const store = useStore()
  const { t, lang } = useLang()
  const [tab, setTab] = useState('all')
  const [edit, setEdit] = useState(null)
  const list = store.products.filter((p) => tab === 'all' || (tab === 'low' ? p.stock <= p.low : p.kind === tab))
  const value = store.products.reduce((n, p) => n + p.stock * (p.cost || 0), 0)

  return (
    <div className="page">
      <header className="large-title row-title">
        <div>
          <span className="eyebrow">{t('Know what is on the shelf')}</span>
          <h1>{t('Stock')}</h1>
        </div>
        <button className="btn btn-primary" onClick={() => setEdit({ name: '', kind: 'sell', stock: 0, low: 2, price: 0, cost: 0 })}><Icon name="plus" size={18} /> <span className="hide-xs">{t('Add product')}</span></button>
      </header>

      <div className="tiles">
        <div className="tile"><span>{t('Products')}</span><b>{store.products.length}</b></div>
        <div className={'tile' + (store.lowStock.length ? ' alert' : '')}><span>{t('Running low')}</span><b>{store.lowStock.length}</b></div>
        <div className="tile"><span>{t('Stock value')}</span><b>{rupee(value)}</b></div>
      </div>

      <div className="seg self-start">
        {[['all', 'All'], ['low', 'Running low'], ['use', 'Used in services'], ['sell', 'For sale']].map(([k, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t(l)}</button>
        ))}
      </div>

      <ul className="card list">
        {list.map((p) => {
          const low = p.stock <= p.low
          return (
            <li key={p.id}>
              <div className="row">
                <span className={'sq-ic ' + (low ? 'orange' : 'gray')}><Icon name="box" size={18} /></span>
                <button className="grow text-left" onClick={() => setEdit(p)}>
                  <b>{store.prodName(p.id, lang)}</b>
                  <span className="muted small">
                    {p.kind === 'sell' ? t('For sale · {amt}', { amt: rupee(p.price) }) : t('Used in services')}
                    {low && <> · <span className="warn-text">{t('Order now')}</span></>}
                  </span>
                </button>
                <div className="stepper">
                  <button onClick={() => store.adjustStock(p.id, -1)} aria-label="−">−</button>
                  <b className={low ? 'warn-text' : ''}>{p.stock}</b>
                  <button onClick={() => store.adjustStock(p.id, 1)} aria-label="+">+</button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      <p className="muted small center">{t('Products sold in a bill are taken off stock automatically.')}</p>
      {edit && <ProductSheet value={edit} onClose={() => setEdit(null)} />}
    </div>
  )
}

function ProductSheet({ value, onClose }) {
  const store = useStore()
  const { t } = useLang()
  const [f, setF] = useState(value)
  const num = (k) => (e) => setF({ ...f, [k]: Number(e.target.value.replace(/\D/g, '')) || 0 })
  const save = () => {
    if (!f.name.trim()) return
    store.saveProduct({ ...f, name: f.name.trim() })
    toast(t('Product saved'))
    onClose()
  }
  return (
    <Sheet open onClose={onClose} title={value.id ? t('Edit product') : t('Add product')} footer={<button className="btn btn-primary" onClick={save}>{t('Save')}</button>}>
      <label className="field"><span>{t('Product name')}</span><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus /></label>
      <div className="seg self-start">
        <button className={f.kind === 'sell' ? 'on' : ''} onClick={() => setF({ ...f, kind: 'sell' })}>{t('For sale')}</button>
        <button className={f.kind === 'use' ? 'on' : ''} onClick={() => setF({ ...f, kind: 'use' })}>{t('Used in services')}</button>
      </div>
      <div className="grid-2 tight">
        <label className="field"><span>{t('In stock')}</span><input inputMode="numeric" value={f.stock} onChange={num('stock')} /></label>
        <label className="field"><span>{t('Warn when below')}</span><input inputMode="numeric" value={f.low} onChange={num('low')} /></label>
        <label className="field"><span>{t('Cost price (₹)')}</span><input inputMode="numeric" value={f.cost || ''} onChange={num('cost')} /></label>
        {f.kind === 'sell' && <label className="field"><span>{t('Selling price (₹)')}</span><input inputMode="numeric" value={f.price || ''} onChange={num('price')} /></label>}
      </div>
    </Sheet>
  )
}
