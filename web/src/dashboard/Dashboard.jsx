import { useState } from 'react'
import { supabase } from '../database/supabaseClient'
import '../components/chat.css'
import { useDashboardData } from './useDashboardData'
import HomePage from './HomePage'
import ChatsPage from './ChatsPage'
import BookingsPage from './BookingsPage'
import CalendarPage from './CalendarPage'
import ClientsPage from './ClientsPage'
import NotificationsPage from './NotificationsPage'
import ProfilePage from './ProfilePage'
import StaffPage from './StaffPage'
import PricingPage from './PricingPage'
import BillingPage from './BillingPage'
import ReviewsPage from './ReviewsPage'
import TrainPage from './TrainPage'

// Navigation. ownerOnly items are hidden from staff (the database also refuses them).
const NAV = [
  ['home', 'Home'], ['chats', 'Chats'], ['bookings', 'Bookings'], ['calendar', 'Calendar'],
  ['clients', 'Client accounts'], ['billing', 'Billing'], ['reviews', 'Reviews'], ['notifications', 'Notifications'],
  ['staff', 'Staff', true], ['pricing', 'Update pricing', true], ['train', 'Train Nomalanga', true],
  ['profile', 'Profile'],
]

export default function Dashboard({ role, user }) {
  const [page, setPage] = useState('home')
  const data = useDashboardData()
  const items = NAV.filter(([, , ownerOnly]) => !ownerOnly || role === 'owner')
  const badge = data.events.filter((e) => e.kind === 'error' || e.kind === 'handover').length

  let view
  if (page === 'chats') view = <ChatsPage data={data} />
  else if (page === 'bookings') view = <BookingsPage />
  else if (page === 'calendar') view = <CalendarPage />
  else if (page === 'billing') view = <BillingPage />
  else if (page === 'reviews') view = <ReviewsPage />
  else if (page === 'clients') view = <ClientsPage />
  else if (page === 'notifications') view = <NotificationsPage data={data} />
  else if (page === 'profile') view = <ProfilePage user={user} role={role} data={data} />
  else if (page === 'staff' && role === 'owner') view = <StaffPage user={user} />
  else if (page === 'pricing' && role === 'owner') view = <PricingPage />
  else if (page === 'train' && role === 'owner') view = <TrainPage />
  else view = <HomePage data={data} user={user} role={role} />

  return (
    <div className="dash-shell">
      <div className="toasts">
        {data.toasts.map((t, i) => (
          <div key={t.id} className={'toast ' + t.kind} onClick={() => data.dismissToast(i)}>{t.message}</div>
        ))}
      </div>
      <nav className="sidenav" aria-label="Dashboard">
        {items.map(([id, label]) => (
          <button key={id} className={'navbtn' + (page === id ? ' active' : '')} onClick={() => setPage(id)}>
            {label}{id === 'notifications' && badge > 0 && <span className="badge">{badge}</span>}
          </button>
        ))}
        <button className="navbtn" onClick={() => supabase.auth.signOut()}>Log out</button>
      </nav>
      <main className="dash-main">
        {data.error && <div className="note err">{data.error}</div>}
        {view}
      </main>
    </div>
  )
}
