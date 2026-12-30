// Copyright line shown in the website footer, sign-in page and Settings.
export const OWNER = 'Marimuthu'
export const COPYRIGHT = `© {year} Marimuthu · Salon Manager`.replace('{year}', new Date().getFullYear())

export default function Credit({ className = '' }) {
  return <p className={`credit ${className}`}>{COPYRIGHT} · All rights reserved</p>
}
