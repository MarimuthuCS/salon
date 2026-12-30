import { useEffect, useRef, useState } from 'react'
import { COPYRIGHT } from '../Credit.jsx'
import { Link } from 'react-router-dom'
import Icon from '../Icon'
import { LangSwitch, useLang } from '../i18n'
import { rupee, waLink } from '../lib'
import './site.css'

// Your own sales number: change this before showing the site to salon owners.
import { PROVIDER } from '../provider'
const SALES_PHONE = PROVIDER.phone // Marimuthu (super admin) — sales WhatsApp

const PROBLEMS = [
  ['pen', 'Bills written by hand', 'Mistakes, missing pages, no record of who paid what.', 'A bill in 10 seconds, sent to the customer on WhatsApp.'],
  ['wallet', 'Cash never matches at night', 'Nobody knows if the drawer is short, or why.', 'The day book tells you what should be in the drawer.'],
  ['users', 'Commission fights on the 30th', 'Hours with a calculator, and still arguments.', 'Every service is tagged to a stylist. Commission is ready any day.'],
  ['clock', 'Walk-ins wait, then walk out', 'Nobody knows who is next or which stylist is free.', 'A live queue shows who is waiting and who is free next.'],
  ['calendar', 'No-shows leave chairs empty', 'The slot is lost and can’t be filled at the last minute.', 'A WhatsApp reminder goes 2 hours before every visit.'],
  ['gift', 'Regulars quietly stop coming', 'Nobody notices until they are gone.', 'A “time for your next visit” offer after 30 days.'],
  ['box', 'Products vanish from the shelf', 'Stock runs out mid-service, or goes missing.', 'Stock drops with every sale, with low-stock alerts.'],
  ['book', 'Customer details lost in a register', 'Hair colour formula, allergies, preferences — forgotten.', 'Every visit, note and colour formula in one place.'],
  ['phone', 'Owner can’t see the salon from home', 'You find out about the day only the next morning.', 'A day summary on WhatsApp the moment you close.'],
]

const FEATURES = [
  { id: 'queue', screen: 'today', eyebrow: 'Queue', title: 'Walk-ins. Sorted.', text: 'See who is in the chair, who is waiting, and which stylist is free next. No shouting across the salon.' },
  { id: 'bill', screen: 'bill', eyebrow: 'Billing', title: 'A bill in ten seconds.', text: 'Tap the services, tap UPI, done. The customer gets the bill on WhatsApp. You get a record forever.' },
  { id: 'daybook', screen: 'daybook', eyebrow: 'Day book', title: 'Cash that adds up. Every night.', text: 'Opening cash, cash sales, expenses — the app shows what should be in the drawer. Count it, close the day, and send yourself the summary.' },
  { id: 'staff', screen: 'staff', eyebrow: 'Staff', title: 'Commission, calculated.', text: 'Each service is tagged to the stylist who did it, with attendance alongside. On the 30th, the numbers are already done.' },
  { id: 'remind', screen: 'chat', eyebrow: 'WhatsApp', title: 'They’ll remember. So you don’t have to.', text: 'A reminder 2 hours before each visit, and a “time for your next trim” offer when regulars go quiet.' },
]

const BENTO = [
  ['link', 'Online booking link', 'Customers book from WhatsApp or Instagram. No app to install.', 'wide'],
  ['star', 'Colour formulas & notes', 'Know every customer before they sit down.'],
  ['box', 'Low-stock alerts', 'Order before you run out.'],
  ['chart', 'Reports', 'Sales per day, top services, best stylist, profit.', 'tall'],
  ['receipt', 'GST bills', 'Add your GSTIN when a customer asks.'],
  ['globe', 'English & தமிழ்', 'Switch with one tap. Messages too.'],
  ['sparkle', 'Google reviews', 'Ask happy customers to rate you, right in the bill.'],
  ['phone', 'Any phone', 'Android, iPhone or computer.', 'wide'],
]

const COMPARE = [
  ['Writing bills', 'Pen and bill book', 'Tap, tap, WhatsApp'],
  ['Cash at night', 'Count and hope', 'Shows the difference'],
  ['Staff commission', 'Calculator on the 30th', 'Always up to date'],
  ['Walk-in queue', 'Shout “who’s next?”', 'Live queue'],
  ['Reminders', 'Call one by one', 'WhatsApp, automatic'],
  ['Stock', 'Find out when it’s empty', 'Low-stock alert'],
]

const FAQ = [
  ['Do my customers need to install an app?', 'No. They get a link and WhatsApp messages. Only you and your staff use the app, on any phone or computer.'],
  ['Does it work in Tamil?', 'Yes. The app, the booking page and the WhatsApp messages all switch between English and Tamil.'],
  ['How long does setup take?', 'One day. We add your services, prices and staff, and give you your booking link.'],
  ['Are WhatsApp messages included?', 'Starter opens WhatsApp with each message ready to send. Pro sends them automatically through the WhatsApp Business API; Meta’s per-message charges are billed at cost.'],
]

function useReveal() {
  const ref = useRef(null)
  useEffect(() => {
    const els = ref.current?.querySelectorAll('.reveal') || []
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))),
      { threshold: 0.15 },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
  return ref
}

export default function Website() {
  const { t } = useLang()
  const [solid, setSolid] = useState(false)
  const [menu, setMenu] = useState(false)
  const [bill, setBill] = useState(600)
  const [miss, setMiss] = useState(6)
  const root = useReveal()

  useEffect(() => {
    const on = () => setSolid(window.scrollY > 10)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  const saved = Math.round(miss * 0.5 * 4.3 * bill)
  const salesMsg = t('Hi, I saw Salon Manager and would like a demo for my salon.')

  return (
    <div className="w" ref={root}>
      <header className={'w-nav' + (solid || menu ? ' solid' : '')}>
        <div className="w-wrap w-nav-in">
          <Link to="/" className="w-logo">
            <img src={import.meta.env.BASE_URL + 'icon.svg'} alt="" width="26" height="26" />
            <b>Salon Manager</b>
          </Link>
          <nav className={'w-links' + (menu ? ' open' : '')} onClick={() => setMenu(false)}>
            <a href="#problems">{t('Problems')}</a>
            <a href="#features">{t('Features')}</a>
            <a href="#pricing">{t('Pricing')}</a>
            <a href="#faq">{t('Questions')}</a>
            <Link to="/login">{t('Log in')}</Link>
          </nav>
          <LangSwitch />
          <Link to="/login" className="btn btn-accent btn-sm w-nav-cta">{t('Try the demo')}</Link>
          <button className="w-burger" onClick={() => setMenu(!menu)} aria-label="Menu" aria-expanded={menu}>
            <Icon name={menu ? 'x' : 'menu'} size={22} />
          </button>
        </div>
      </header>

      {/* Hero */}
      <section className="w-hero">
        <div className="w-wrap">
          <p className="w-eyebrow reveal">Salon Manager</p>
          <h1 className="reveal">
            {t('Your salon.')}
            <span className="grad">{t('Without the notebook.')}</span>
          </h1>
          <p className="w-lead reveal">{t('Queue, billing, cash book, staff commission, stock and WhatsApp reminders. One beautiful app, made for Indian salons and parlours.')}</p>
          <div className="w-cta reveal">
            <Link to="/login" className="btn btn-accent btn-lg">{t('Try the free demo')}</Link>
            <a href="#problems" className="w-more">{t('See what it fixes')} <Icon name="chevR" size={18} /></a>
          </div>
          <p className="w-fine reveal">{t('No card needed')} · {t('Works on any phone')} · English & தமிழ்</p>
        </div>
        <div className="w-devices reveal">
          <Phone kind="bill" className="hero-side left" />
          <Phone kind="today" className="hero-main" />
          <Phone kind="chat" className="hero-side right" />
        </div>
      </section>

      <div className="w-strip" aria-hidden="true">
        <div className="w-strip-in">
          {[0, 1].map((k) => (
            <span key={k}>
              {['Queue', 'Billing', 'Day book', 'Commission', 'Attendance', 'Stock', 'WhatsApp reminders', 'Online booking', 'Reports', 'GST bills', 'Customer notes'].map((x) => (
                <i key={x}>{t(x)}</i>
              ))}
            </span>
          ))}
        </div>
      </div>

      {/* Problems */}
      <section className="w-sec" id="problems">
        <div className="w-wrap">
          <h2 className="w-h2 reveal">{t('Every salon owner knows these.')}</h2>
          <p className="w-sub reveal">{t('The everyday problems of running a salon on paper — and how each one gets fixed.')}</p>
          <div className="w-problems">
            {PROBLEMS.map(([ic, h, p, fix]) => (
              <article key={h} className="w-prob reveal">
                <span className="w-prob-ic"><Icon name={ic} size={20} /></span>
                <h3>{t(h)}</h3>
                <p>{t(p)}</p>
                <div className="w-fix"><Icon name="check" size={16} stroke={2.4} /> {t(fix)}</div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Feature showcases */}
      <div id="features">
        {FEATURES.map((f, i) => (
          <section key={f.id} className={'w-feature' + (i % 2 ? ' flip' : '') + (f.id === 'daybook' ? ' dark' : '')}>
            <div className="w-wrap w-feature-in">
              <div className="w-feature-copy reveal">
                <p className="w-eyebrow">{t(f.eyebrow)}</p>
                <h2>{t(f.title)}</h2>
                <p>{t(f.text)}</p>
              </div>
              <div className="w-feature-art reveal">
                <Phone kind={f.screen} className="solo" />
              </div>
            </div>
          </section>
        ))}
      </div>

      {/* Bento */}
      <section className="w-sec">
        <div className="w-wrap">
          <h2 className="w-h2 reveal">{t('And everything else a salon needs.')}</h2>
          <div className="w-bento">
            {BENTO.map(([ic, h, p, size]) => (
              <div key={h} className={'w-bx reveal ' + (size || '')}>
                <span className="w-bx-ic"><Icon name={ic} size={24} /></span>
                <h3>{t(h)}</h3>
                <p>{t(p)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Compare */}
      <section className="w-sec alt">
        <div className="w-wrap w-narrow">
          <h2 className="w-h2 reveal">{t('The notebook vs Salon Manager')}</h2>
          <div className="w-compare reveal">
            <div className="w-cmp-hd"><span /><b>{t('Notebook')}</b><b>Salon Manager</b></div>
            {COMPARE.map(([k, a, b]) => (
              <div key={k} className="w-cmp-row">
                <span>{t(k)}</span>
                <span className="no"><Icon name="x" size={14} stroke={2.4} /> {t(a)}</span>
                <span className="yes"><Icon name="check" size={14} stroke={2.4} /> {t(b)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Calculator */}
      <section className="w-sec black">
        <div className="w-wrap w-calc">
          <div className="reveal">
            <h2 className="w-h2">{t('What do no-shows cost you?')}</h2>
            <label className="w-range">
              <span>{t('Average bill')} <b>{rupee(bill)}</b></span>
              <input type="range" min="150" max="3000" step="50" value={bill} onChange={(e) => setBill(+e.target.value)} />
            </label>
            <label className="w-range">
              <span>{t('No-shows per week')} <b>{miss}</b></span>
              <input type="range" min="1" max="30" value={miss} onChange={(e) => setMiss(+e.target.value)} />
            </label>
          </div>
          <div className="w-calc-out reveal">
            <span>{t('If reminders save half of them, you earn back')}</span>
            <b className="grad">{rupee(saved)}</b>
            <span>{t('every month')}</span>
            <small>{t('Starter costs {p}/month — that is about {n} saved appointments.', { p: '₹999', n: Math.max(1, Math.ceil(999 / bill)) })}</small>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="w-sec" id="pricing">
        <div className="w-wrap">
          <h2 className="w-h2 reveal">{t('Simple monthly plans')}</h2>
          <p className="w-sub reveal">{t('No setup fee. Cancel any month.')}</p>
          <div className="w-plans">
            <div className="w-plan reveal">
              <h3>Starter</h3>
              <p className="muted">{t('For a single salon or parlour.')}</p>
              <div className="w-price">₹999<span>/{t('month')}</span></div>
              <a className="btn btn-soft btn-lg" href={waLink(SALES_PHONE, salesMsg)} target="_blank" rel="noopener">{t('Get Starter')}</a>
              <ul>
                {['Queue & bookings', 'Billing with WhatsApp bills', 'Day book & cash closing', 'Customer history', 'Up to 3 staff', 'English & Tamil'].map((x) => (
                  <li key={x}><Icon name="check" size={16} /> {t(x)}</li>
                ))}
              </ul>
            </div>
            <div className="w-plan best reveal">
              <span className="w-best">{t('Most popular')}</span>
              <h3>Pro</h3>
              <p className="muted">{t('For busy salons and spas.')}</p>
              <div className="w-price">₹2,499<span>/{t('month')}</span></div>
              <a className="btn btn-accent btn-lg" href={waLink(SALES_PHONE, salesMsg)} target="_blank" rel="noopener">{t('Get Pro')}</a>
              <ul>
                {['Everything in Starter', 'Unlimited staff & commission', 'Stock & reports', 'Automatic WhatsApp sending', 'Win-back offer campaigns', 'GST bills'].map((x) => (
                  <li key={x}><Icon name="check" size={16} /> {t(x)}</li>
                ))}
              </ul>
            </div>
          </div>
          <p className="muted small center">{t('WhatsApp Business API message charges from Meta are extra on Pro.')}</p>
        </div>
      </section>

      <section className="w-sec alt" id="faq">
        <div className="w-wrap w-narrow">
          <h2 className="w-h2 reveal">{t('Questions owners ask')}</h2>
          {FAQ.map(([q, a]) => (
            <details key={q} className="w-faq">
              <summary>{t(q)}<Icon name="plus" size={18} /></summary>
              <p>{t(a)}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="w-final">
        <div className="w-wrap">
          <h2 className="reveal">{t('Close the notebook.')}<span className="grad">{t('Open Salon Manager.')}</span></h2>
          <div className="w-cta center reveal">
            <Link to="/login" className="btn btn-accent btn-lg">{t('Try the free demo')}</Link>
            <a href={waLink(SALES_PHONE, salesMsg)} target="_blank" rel="noopener" className="w-more light"><Icon name="whatsapp" size={18} /> {t('Talk to us on WhatsApp')}</a>
          </div>
        </div>
      </section>

      <footer className="w-foot">
        <div className="w-wrap">
          <span>{COPYRIGHT} · All rights reserved</span>
          <span>{t('Built for Indian salons, parlours and spas')}</span>
        </div>
      </footer>

      <div className="w-mbar">
        <Link to="/login" className="btn btn-accent">{t('Try the demo')}</Link>
        <a href={waLink(SALES_PHONE, salesMsg)} target="_blank" rel="noopener" className="btn btn-wa"><Icon name="whatsapp" size={18} /> WhatsApp</a>
      </div>
    </div>
  )
}

/* ---------- Phone mock-ups showing the real app screens ---------- */

function Phone({ kind, className = '' }) {
  return (
    <div className={'w-phone ' + className}>
      <div className="w-phone-in">
        <div className="m-status"><b>9:41</b><span className="m-island" /><i /></div>
        <Screen kind={kind} />
      </div>
    </div>
  )
}

function Screen({ kind }) {
  const { t } = useLang()
  if (kind === 'today')
    return (
      <div className="m-screen">
        <p className="m-date">{t('Today')}</p>
        <h4 className="m-title">{t('Good evening')}</h4>
        <div className="m-money">
          <span>{t('Collected today')}</span>
          <b>₹12,480</b>
          <small><i style={{ background: '#64d2ff' }} /> UPI ₹8,930 &nbsp; <i style={{ background: '#30d158' }} /> {t('Cash')} ₹3,550</small>
        </div>
        <p className="m-h">{t('In the salon now')}</p>
        <div className="m-list">
          <div className="m-row"><span className="m-ring" style={{ '--c': '#c2577f', '--p': 0.7 }}><i style={{ background: '#c2577f' }}>LR</i></span><span className="m-grow"><b>Lakshmi R</b><small>{t('Hair spa')} · Priya</small></span><em className="m-chip p">{t('{n} min left', { n: 12 })}</em></div>
          <div className="m-row"><span className="m-ring" style={{ '--c': '#2f7f8f', '--p': 0.35 }}><i style={{ background: '#2f7f8f' }}>RK</i></span><span className="m-grow"><b>Rahul K</b><small>{t('Haircut')} · Arun</small></span><em className="m-chip p">{t('{n} min left', { n: 20 })}</em></div>
          <div className="m-row"><span className="m-token">1</span><span className="m-grow"><b>Bala M</b><small>{t('Haircut')} + {t('Beard trim')}</small></span><em className="m-chip o">{t('Waiting {n} min', { n: 6 })}</em></div>
          <div className="m-row"><span className="m-token">2</span><span className="m-grow"><b>Divya S</b><small>{t('Threading')}</small></span><em className="m-chip o">{t('Waiting {n} min', { n: 2 })}</em></div>
        </div>
        <div className="m-tabs"><i className="on" /><i /><b>+</b><i /><i /></div>
      </div>
    )
  if (kind === 'bill')
    return (
      <div className="m-screen">
        <h4 className="m-title sm">{t('New bill')}</h4>
        <div className="m-list">
          <div className="m-row"><span className="m-grow"><b>{t('Hair colour')}</b><small>{t('by {name}', { name: 'Priya' })}</small></span><b>₹1,500</b></div>
          <div className="m-row"><span className="m-grow"><b>{t('Haircut')}</b><small>{t('by {name}', { name: 'Priya' })}</small></span><b>₹450</b></div>
          <div className="m-row"><span className="m-grow"><b>{t('Hair serum')}</b><small>{t('Product')}</small></span><b>₹450</b></div>
        </div>
        <div className="m-list m-totals">
          <div><span>{t('Subtotal')}</span><span>₹2,400</span></div>
          <div><span>{t('Discount')} 10%</span><span>− ₹240</span></div>
          <div className="g"><span>{t('Total')}</span><span>₹2,160</span></div>
        </div>
        <div className="m-pay"><span className="on">UPI</span><span>{t('Cash')}</span><span>{t('Card')}</span></div>
        <div className="m-btn">{t('Save bill')}</div>
      </div>
    )
  if (kind === 'daybook')
    return (
      <div className="m-screen">
        <h4 className="m-title sm">{t('Day book')}</h4>
        <div className="m-tiles">
          <div><span>{t('Sales')}</span><b>₹14,250</b></div>
          <div><span>{t('Cash')}</span><b>₹4,100</b></div>
          <div><span>UPI</span><b>₹10,150</b></div>
          <div><span>{t('Expenses')}</span><b className="neg">− ₹460</b></div>
        </div>
        <div className="m-list m-totals">
          <div><span>{t('Opening cash')}</span><span>₹2,000</span></div>
          <div><span>+ {t('Cash sales')}</span><span>₹4,100</span></div>
          <div><span>− {t('Expenses')}</span><span>₹460</span></div>
          <div className="g"><span>{t('Should be in drawer')}</span><span>₹5,640</span></div>
        </div>
        <div className="m-ok"><Icon name="check" size={16} stroke={2.6} /> {t('Matches. Well done!')}</div>
        <div className="m-btn wa"><Icon name="whatsapp" size={14} /> {t('Send summary to owner')}</div>
      </div>
    )
  if (kind === 'staff')
    return (
      <div className="m-screen">
        <h4 className="m-title sm">{t('Staff')}</h4>
        {[['Priya', '#c2577f', 8940, 30, 0.95], ['Arun', '#2f7f8f', 6210, 25, 0.7], ['Divya', '#c08a3e', 5480, 30, 0.6], ['Hari', '#6b5aa6', 3320, 20, 0.4]].map(([n, c, v, p, w]) => (
          <div key={n} className="m-staff">
            <i style={{ background: c }}>{n[0]}</i>
            <span className="m-grow">
              <b>{n}</b>
              <small>{t('{n}% commission', { n: p })}</small>
              <em className="m-bar"><u style={{ width: w * 100 + '%', background: c }} /></em>
            </span>
            <b>{rupee(v)}</b>
          </div>
        ))}
      </div>
    )
  return (
    <div className="m-screen chat">
      <div className="m-wa-hd"><i>G</i><span><b>Glow Studio</b><small>{t('online')}</small></span></div>
      <div className="m-chat">
        <div className="m-msg">{t('Hi Lakshmi, a reminder from Glow Studio: your Hair spa is today at 4:30 PM with Priya. Reply YES to confirm.')}<i>2:30 PM</i></div>
        <div className="m-msg out">YES 👍<i>2:31 PM</i></div>
        <div className="m-msg">{t('Confirmed! See you at 4:30.')}<i>2:31 PM</i></div>
        <div className="m-day">{t('30 days later')}</div>
        <div className="m-msg offer"><b><Icon name="gift" size={12} /> 10% off</b>{t('Time for your next Hair spa? Book this week and get 10% off.')}<i>10:00 AM</i></div>
      </div>
    </div>
  )
}
