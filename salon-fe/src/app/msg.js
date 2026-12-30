// WhatsApp message texts. The prototype opens WhatsApp with the text filled in;
// sending automatically needs the WhatsApp Business API in the full version.
import { addDays, daysBetween, fill, fmtDate, fmtTime, rupee, todayStr } from '../lib'

const T = {
  en: {
    reminder:
      'Hi {name}, a reminder from {salon}: your {service} appointment is {when} at {time} with {staff}. Reply YES to confirm, or call {phone} to change the time.',
    winback:
      'Hi {name}, it has been {days} days since your last visit to {salon}. Time for your next {service}? Book this week and get {offer}% off: {link}',
    booked: 'Hi {name}, your {service} at {salon} is booked for {when} at {time}. See you soon! To change it, call {phone}.',
    thanks: 'Thank you for visiting {salon}, {name}! We hope you loved your {service}. Book your next visit any time: {link}',
    bill: '{salon}\nBill {no} · {date}\n{lines}\nTotal: {total} ({pay})\n\nThank you, {name}! See you again.',
    review: 'Liked your visit? Please rate us: {link}',
    today: 'today',
    tomorrow: 'tomorrow',
  },
  ta: {
    reminder:
      'வணக்கம் {name}, {salon} நினைவூட்டல்: உங்கள் {service} முன்பதிவு {when} {time} மணிக்கு {staff} உடன். உறுதிசெய்ய YES என பதில் அனுப்புங்கள், நேரத்தை மாற்ற {phone} அழைக்கவும்.',
    winback:
      'வணக்கம் {name}, {salon}-க்கு நீங்கள் கடைசியாக வந்து {days} நாட்கள் ஆகின்றன. அடுத்த {service} செய்ய நேரம் வந்துவிட்டது! இந்த வாரம் முன்பதிவு செய்தால் {offer}% தள்ளுபடி: {link}',
    booked: 'வணக்கம் {name}, {salon}-ல் உங்கள் {service} {when} {time} மணிக்கு முன்பதிவு ஆகிவிட்டது. விரைவில் சந்திப்போம்! மாற்ற {phone} அழைக்கவும்.',
    thanks: '{salon}-க்கு வந்ததற்கு நன்றி {name}! உங்கள் {service} பிடித்திருக்கும் என நம்புகிறோம். அடுத்த முன்பதிவு: {link}',
    bill: '{salon}\nபில் {no} · {date}\n{lines}\nமொத்தம்: {total} ({pay})\n\nநன்றி {name}! மீண்டும் வருக.',
    review: 'உங்கள் அனுபவம் பிடித்ததா? எங்களை மதிப்பிடுங்கள்: {link}',
    today: 'இன்று',
    tomorrow: 'நாளை',
  },
}

// Each branch has its own link: customers who open it book at that branch.
export const bookingLink = (bid) => {
  const tid = localStorage.getItem('salon-tenant') || 'g1'
  return window.location.origin + import.meta.env.BASE_URL + `book?s=${tid}&b=` + (bid || localStorage.getItem('salon-branch-' + tid) || 'b1')
}

function when(date, lang) {
  const t = T[lang] || T.en
  if (date === todayStr()) return t.today
  if (date === addDays(todayStr(), 1)) return t.tomorrow
  return fmtDate(date, lang, { weekday: 'long', day: 'numeric', month: 'short' })
}

function base(store, appt, lang) {
  const c = store.custById[appt.custId]
  return {
    name: c?.name.split(' ')[0] || '',
    salon: store.salon.name,
    service: appt.serviceIds.map((id) => store.svcName(id, lang)).join(' + '),
    when: when(appt.date, lang),
    time: fmtTime(appt.start),
    staff: store.staffById[appt.staffId]?.name || '',
    phone: store.salon.phone,
    link: bookingLink(),
  }
}

export const apptText = (kind, store, appt, lang) => fill((T[lang] || T.en)[kind], base(store, appt, lang))

export function winbackText(store, cust, lang) {
  const st = store.stats[cust.id]
  const last = store.appts
    .filter((a) => a.custId === cust.id && a.status === 'done')
    .sort((a, b) => (a.date < b.date ? 1 : -1))[0]
  return fill((T[lang] || T.en).winback, {
    name: cust.name.split(' ')[0],
    salon: store.salon.name,
    days: st.last ? daysBetween(st.last, todayStr()) : '',
    service: last ? store.svcName(last.serviceIds[0], lang) : '',
    offer: store.salon.offer,
    link: bookingLink(),
  })
}

export function billText(store, b, lang) {
  const t = T[lang] || T.en
  const c = b.custId ? store.custById[b.custId] : null
  const lines = b.items
    .map((i) => `• ${(i.kind === 'svc' ? store.svcName(i.ref, lang) : store.prodName(i.ref, lang)) || i.name}${i.qty > 1 ? ' × ' + i.qty : ''}  ${rupee(i.price * i.qty)}`)
    .join('\n')
  const pay = Object.entries(b.pay).filter(([, v]) => v).map(([k]) => k.toUpperCase()).join(' + ')
  let out = fill(t.bill, {
    salon: store.salon.name,
    no: store.billNo(b),
    date: fmtDate(b.date, lang),
    lines: (b.discount ? lines + `\n• Discount  − ${rupee(b.discount)}` : lines),
    total: rupee(b.total),
    pay,
    name: c ? c.name.split(' ')[0] : '',
  })
  if (store.salon.reviewLink) out += '\n' + fill(t.review, { link: store.salon.reviewLink })
  return out
}
