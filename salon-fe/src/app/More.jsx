import { Link } from 'react-router-dom'
import Icon from '../Icon'
import { useAuth } from '../auth'
import { LangSwitch, useLang } from '../i18n'
import { rupee, todayStr } from '../lib'
import { useStore } from '../store'
import { copyLink } from './Today'
import { ROLE_LABEL, UserAvatar } from './Layout'

export default function More() {
  const store = useStore()
  const { t } = useLang()
  const { logout, can, user } = useAuth()
  const T = todayStr()
  const todaySales = store.sumBills(store.bills.filter((b) => b.date === T)).total
  const groups = [
    [
      ['/app/services', 'scissors', 'purple', 'Services & prices', t('{n} services', { n: store.services.length })],
      ['/app/daybook', 'book', 'blue', 'Day book', store.closings[T] ? t('Closed') : rupee(todaySales)],
      ['/app/staff', 'users', 'purple', 'Staff', t('Commission & attendance')],
      ['/app/stock', 'box', 'orange', 'Stock', store.lowStock.length ? t('{n} running low', { n: store.lowStock.length }) : ''],
    ],
    [
      ['/app/reminders', 'whatsapp', 'green', 'Reminders', ''],
      ['/app/reports', 'chart', 'pink', 'Reports', ''],
      ['/app/settings', 'settings', 'gray', 'Settings', ''],
    ],
  ].map((g) => g.filter(([to]) => can(to.split('/')[2]))).filter((g) => g.length)
  const me = user.staffId ? store.staffById[user.staffId] : null
  return (
    <div className="page narrow">
      <header className="large-title"><h1>{t('More')}</h1></header>
      <div className="card me-card">
        <UserAvatar user={user} staff={me} size={52} />
        <div className="grow">
          <b>{t(user.name)}</b>
          <span className="muted small">{t(ROLE_LABEL[user.role])}{me?.chair ? ' · ' + t('Chair {n}', { n: me.chair }) : ''}</span>
        </div>
      </div>
      {groups.map((g, i) => (
        <ul key={i} className="card list">
          {g.map(([to, ic, tone, l, d]) => (
            <li key={to}>
              <Link to={to} className="row">
                <span className={'sq-ic ' + tone}><Icon name={ic} size={18} /></span>
                <span className="grow"><b>{t(l)}</b></span>
                {d && <span className="muted small">{d}</span>}
                <Icon name="chevR" size={18} className="muted" />
              </Link>
            </li>
          ))}
        </ul>
      ))}
      <ul className="card list">
        {can('reminders') && <li>
          <button className="row" onClick={() => copyLink(t)}>
            <span className="sq-ic blue"><Icon name="link" size={18} /></span>
            <span className="grow"><b>{t('Copy booking link')}</b></span>
          </button>
        </li>}
        <li>
          <div className="row">
            <span className="sq-ic gray"><Icon name="globe" size={18} /></span>
            <span className="grow"><b>{t('Language')}</b></span>
            <LangSwitch />
          </div>
        </li>
        <li>
          <button className="row" onClick={logout}>
            <span className="sq-ic red"><Icon name="logout" size={18} /></span>
            <span className="grow"><b className="danger-text">{t('Switch user / Log out')}</b></span>
          </button>
        </li>
      </ul>
    </div>
  )
}
