import { Navigate, Route, Routes } from 'react-router-dom'
import { Allow, RequireAuth } from './auth'
import Website from './pages/Website'
import Book from './pages/Book'
import Login from './pages/Login'
import Layout from './app/Layout'
import Today from './app/Today'
import Calendar from './app/Calendar'
import Customers from './app/Customers'
import Reminders from './app/Reminders'
import Settings from './app/Settings'
import DayBook from './app/DayBook'
import Staff from './app/Staff'
import Stock from './app/Stock'
import Reports from './app/Reports'
import More from './app/More'
import Me from './pages/Me'
import Admin from './pages/Admin'
import MyWork from './app/Work'
import { ServicesView } from './app/Settings'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Website />} />
      <Route path="/book" element={<Book />} />
      <Route path="/login" element={<Login />} />
      <Route path="/me" element={<Me />} />
      <Route path="/admin" element={<Admin />} />
      <Route
        path="/app"
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route index element={<Today />} />
        <Route path="calendar" element={<Allow area="calendar"><Calendar /></Allow>} />
        <Route path="customers" element={<Allow area="customers"><Customers /></Allow>} />
        <Route path="daybook" element={<Allow area="daybook"><DayBook /></Allow>} />
        <Route path="staff" element={<Allow area="staff"><Staff /></Allow>} />
        <Route path="stock" element={<Allow area="stock"><Stock /></Allow>} />
        <Route path="reminders" element={<Allow area="reminders"><Reminders /></Allow>} />
        <Route path="reports" element={<Allow area="reports"><Reports /></Allow>} />
        <Route path="work" element={<Allow area="work"><MyWork /></Allow>} />
        <Route path="services" element={<Allow area="services"><ServicesView /></Allow>} />
        <Route path="settings" element={<Allow area="settings"><Settings /></Allow>} />
        <Route path="more" element={<More />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
