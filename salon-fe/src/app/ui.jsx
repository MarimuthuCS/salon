import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from '../Icon'
import { useLang } from '../i18n'
import { initials } from '../lib'

// Bottom sheet on phones, centred dialog on larger screens.
export function Sheet({ open, onClose, title, children, footer, wide = false }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.classList.add('no-scroll')
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.classList.remove('no-scroll')
    }
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className="sheet-wrap" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={'sheet' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label={title}>
        <div className="sheet-hd">
          <span className="grab" aria-hidden="true" />
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <Icon name="x" />
          </button>
        </div>
        <div className="sheet-bd">{children}</div>
        {footer && <div className="sheet-ft">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

// toast('Saved') from anywhere; <Toaster/> in the layout shows it.
export function toast(msg) {
  window.dispatchEvent(new CustomEvent('salon-toast', { detail: msg }))
}

export function Toaster() {
  const [msg, setMsg] = useState(null)
  useEffect(() => {
    let timer
    const on = (e) => {
      setMsg(e.detail)
      clearTimeout(timer)
      timer = setTimeout(() => setMsg(null), 2800)
    }
    window.addEventListener('salon-toast', on)
    return () => {
      window.removeEventListener('salon-toast', on)
      clearTimeout(timer)
    }
  }, [])
  if (!msg) return null
  return (
    <div className="toast" role="status">
      <Icon name="check" size={18} /> {msg}
    </div>
  )
}

const TONES = ['#b5577b', '#3f7f8c', '#c08a3e', '#6b5aa6', '#4f7a4a', '#a4553a']
export function Avatar({ name, size = 40, color }) {
  let h = 0
  for (const ch of name || '') h = (h * 31 + ch.charCodeAt(0)) >>> 0
  const bg = color || TONES[h % TONES.length]
  return (
    <span className="avatar" style={{ width: size, height: size, background: bg, fontSize: size * 0.38 }}>
      {initials(name)}
    </span>
  )
}

export const STATUS = {
  booked: 'Booked',
  confirmed: 'Confirmed',
  waiting: 'Waiting',
  inchair: 'In chair',
  done: 'Completed',
  noshow: 'No-show',
  cancelled: 'Cancelled',
}

export function StatusChip({ appt }) {
  const { t } = useLang()
  const k = appt.status
  return <span className={'chip st-' + k}>{t(STATUS[k])}</span>
}

export function Empty({ icon = 'sparkle', title, text, children }) {
  return (
    <div className="empty">
      <span className="empty-ic">
        <Icon name={icon} size={22} />
      </span>
      <b>{title}</b>
      {text && <p>{text}</p>}
      {children}
    </div>
  )
}
