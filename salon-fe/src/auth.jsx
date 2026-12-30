import { createContext, useContext, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

// Who is using the app on this phone.
//   owner   – everything, including money, staff pay, reports and settings
//   counter – a shared phone at the counter: queue, bookings, billing, day book
//   staff   – a barber on his own phone: his chair, the queue, billing his customers
// Demo only: PINs are checked in the browser. A real version checks them on a server.
const KEY = 'salon-user'
const ACCESS = {
  owner: ['today', 'calendar', 'customers', 'daybook', 'staff', 'stock', 'reminders', 'reports', 'settings', 'services', 'branches'],
  counter: ['today', 'calendar', 'customers', 'daybook', 'stock', 'reminders'],
  staff: ['today', 'calendar', 'customers', 'work'],
}

const Ctx = createContext(null)

function read() {
  try {
    const u = JSON.parse(localStorage.getItem(KEY))
    return u && ACCESS[u.role] ? u : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(read)
  // u = { role, name, staffId?, branchId? }. The phone stays signed in until someone logs out.
  const login = (u) => {
    localStorage.setItem(KEY, JSON.stringify(u))
    setUser(u)
  }
  const logout = () => {
    localStorage.removeItem(KEY)
    setUser(null)
  }
  const can = (area) => !!user && ACCESS[user.role].includes(area)
  return <Ctx.Provider value={{ user, login, logout, can }}>{children}</Ctx.Provider>
}

export const useAuth = () => useContext(Ctx)

export function RequireAuth({ children }) {
  const { user } = useAuth()
  const loc = useLocation()
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />
  return children
}

// Route guard for pages a role may not open.
export function Allow({ area, children }) {
  const { can } = useAuth()
  return can(area) ? children : <Navigate to="/app" replace />
}
