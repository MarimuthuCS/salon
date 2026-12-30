import { createContext, useContext, useEffect, useState } from 'react'
import ta from './ta'

// English text is the key; Tamil comes from ta.js. Missing Tamil falls back to English.
const Ctx = createContext(null)

export function LangProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('salon-lang') || 'en')
  useEffect(() => {
    localStorage.setItem('salon-lang', lang)
    document.documentElement.lang = lang
    document.documentElement.classList.toggle('lang-ta', lang === 'ta')
  }, [lang])
  const t = (s, vars) => {
    let out = lang === 'ta' ? ta[s] || s : s
    if (vars) out = out.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '')
    return out
  }
  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>
}

export const useLang = () => useContext(Ctx)

export function LangSwitch({ dark = false }) {
  const { lang, setLang } = useLang()
  return (
    <div className={'lang' + (dark ? ' lang-dark' : '')} role="group" aria-label="Language">
      <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>EN</button>
      <button className={lang === 'ta' ? 'on' : ''} onClick={() => setLang('ta')}>தமிழ்</button>
    </div>
  )
}
