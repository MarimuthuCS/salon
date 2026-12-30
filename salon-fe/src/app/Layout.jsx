import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import Icon from '../Icon'
import { useAuth } from '../auth'
import { LangSwitch, useLang } from '../i18n'
import { todayStr } from '../lib'
import { useStore } from '../store'
import { BranchSheet } from './Branches'
import { SheetsProvider, useSheets } from './sheets'
import { Toaster } from './ui'

const SIDE = [
  [
    { to: '/app', end: true, icon: 'home', label: 'Today', area: 'today' },
    { to: '/app/work', icon: 'receipt', label: 'My work', area: 'work' },
    { to: '/app/calendar', icon: 'calendar', label: 'Calendar', area: 'calendar' },
    { to: '/app/customers', icon: 'user', label: 'Customers', area: 'customers' },
  ],
  [
    { to: '/app/daybook', icon: 'book', label: 'Day book', area: 'daybook' },
    { to: '/app/services', icon: 'scissors', label: 'Services & prices', area: 'services' },
    { to: '/app/staff', icon: 'users', label: 'Staff', area: 'staff' },
    { to: '/app/stock', icon: 'box', label: 'Stock', badge: 'stock', area: 'stock' },
    { to: '/app/reminders', icon: 'whatsapp', label: 'Reminders', badge: 'remind', area: 'reminders' },
    { to: '/app/reports', icon: 'chart', label: 'Reports', area: 'reports' },
  ],
  [{ to: '/app/settings', icon: 'settings', label: 'Settings', area: 'settings' }],
]
export const ROLE_LABEL = { owner: 'Owner', counter: 'Shared counter phone', staff: 'Barber' }

export function UserAvatar({ user, staff, size = 32 }) {
  const color = user.role === 'owner' ? '#1d1d1f' : user.role === 'counter' ? '#0071e3' : staff?.color || '#8e8e93'
  return <span className="avatar" style={{ width: size, height: size, background: color, fontSize: size * 0.4 }}>{user.role === 'counter' ? <Icon name="receipt" size={size * 0.5} /> : user.name[0]}</span>
}

const MORE_PATHS = ['/app/more', '/app/services', '/app/daybook', '/app/staff', '/app/stock', '/app/reminders', '/app/reports', '/app/settings']

function Shell() {
  const { t } = useLang()
  const { user, logout, can } = useAuth()
  const store = useStore()
  const me = user.staffId ? store.staffById[user.staffId] : null
  const { openActions } = useSheets()
  const loc = useLocation()
  const T = todayStr()
  const badges = {
    remind: !can('reminders') ? 0 : store.appts.filter((a) => a.date === T && a.status === 'booked' && !a.remindedAt).length + store.dueForVisit.length,
    stock: can('stock') ? store.lowStock.length : 0,
  }
  const moreActive = MORE_PATHS.some((p) => loc.pathname.startsWith(p))
  const [branchOpen, setBranchOpen] = useState(false)
  const isOwner = user.role === 'owner'
  // Staff and counter phones always open their own branch.
  useEffect(() => {
    if (user.tenantId && user.tenantId !== store.tenantId) store.switchTenant(user.tenantId)
    else if (user.branchId && user.branchId !== store.branchId) store.switchBranch(user.branchId)
  }, [user.tenantId, user.branchId, store.tenantId, store.branchId]) // eslint-disable-line react-hooks/exhaustive-deps
  const branchLabel = store.branch.area || store.salon.area
  const BranchBtn = ({ cls }) =>
    isOwner ? (
      <button className={'branch-pill ' + cls} onClick={() => setBranchOpen(true)}>
        <Icon name="store" size={12} /> <span>{branchLabel}</span> <Icon name="chevR" size={12} className="rot90" />
      </button>
    ) : (
      <small className={cls}>{branchLabel}</small>
    )

  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">
          <Link to="/app" className="shop-badge md">{store.salon.name.slice(0, 1)}</Link>
          <span className="brand-txt">
            <b>{store.salon.name}</b>
            <BranchBtn cls="" />
          </span>
        </div>
        <button className="btn btn-primary side-new" onClick={openActions}>
          <Icon name="plus" size={18} /> {t('New')}
        </button>
        <nav className="side-nav">
          {SIDE.map((g) => g.filter((n) => can(n.area))).filter((g) => g.length).map((g, i) => (
            <div key={i} className="side-group">
              {g.map((n) => (
                <NavLink key={n.to} to={n.to} end={n.end}>
                  <Icon name={n.to === '/app' && user.role === 'staff' ? 'scissors' : n.icon} size={19} /> <span>{n.to === '/app' && user.role === 'staff' ? t('My chair') : n.label === 'Customers' && user.role === 'staff' ? t('My customers') : t(n.label)}</span>
                  {n.badge && badges[n.badge] > 0 && <i className="badge">{badges[n.badge]}</i>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="side-foot">
          <LangSwitch />
          <div className="side-user">
            <UserAvatar user={user} staff={me} />
            <span className="grow"><b>{t(user.name)}</b><small>{t(ROLE_LABEL[user.role])}</small></span>
            <button className="icon-btn sm" onClick={logout} aria-label={t('Log out')} title={t('Log out')}><Icon name="logout" size={16} /></button>
          </div>
        </div>
      </aside>

      <header className="topbar">
        <div className="brand sm">
          <Link to="/app" className="shop-badge md">{store.salon.name.slice(0, 1)}</Link>
          <span className="brand-txt">
            <b>{store.salon.name}</b>
            <BranchBtn cls="" />
          </span>
        </div>
        <LangSwitch />
        <Link to="/app/more" className="top-user" aria-label={t(user.name)}><UserAvatar user={user} staff={me} size={30} /></Link>
      </header>

      <main className="main">
        <Outlet />
      </main>

      <nav className="tabbar">
        <NavLink to="/app" end><Icon name={user.role === 'staff' ? 'scissors' : 'home'} size={23} /><span>{user.role === 'staff' ? t('My chair') : t('Today')}</span></NavLink>
        {user.role === 'staff' ? (
          <NavLink to="/app/work"><Icon name="receipt" size={23} /><span>{t('My work')}</span></NavLink>
        ) : (
          <NavLink to="/app/calendar"><Icon name="calendar" size={23} /><span>{t('Calendar')}</span></NavLink>
        )}
        <button className="fab" onClick={openActions} aria-label={t('New')}><Icon name="plus" size={26} stroke={2.2} /></button>
        {user.role === 'staff' && <NavLink to="/app/calendar"><Icon name="calendar" size={23} /><span>{t('Calendar')}</span></NavLink>}
        <NavLink to="/app/customers"><Icon name="user" size={23} /><span>{user.role === 'staff' ? t('My customers') : t('Customers')}</span></NavLink>
        {user.role !== 'staff' && <NavLink to="/app/more" className={moreActive ? 'active' : ''}>
          <Icon name="grid" size={23} /><span>{t('More')}</span>
          {badges.remind + badges.stock > 0 && <i className="badge">{badges.remind + badges.stock}</i>}
        </NavLink>}
      </nav>
      {branchOpen && <BranchSheet onClose={() => setBranchOpen(false)} />}
      <Toaster />
    </div>
  )
}

export default function Layout() {
  return (
    <SheetsProvider>
      <Shell />
    </SheetsProvider>
  )
}
