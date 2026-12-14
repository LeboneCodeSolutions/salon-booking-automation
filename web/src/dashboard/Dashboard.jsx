import { useState } from 'react'
import { useUnread } from '../components/useUnread.js'
import { useBusiness, BrandMark } from '../components/useBusiness.jsx'
import Avatar from '../components/Avatar'
import { FiBell } from 'react-icons/fi'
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

// Navigation, in groups. ownerOnly items are hidden from staff (the database also refuses them).
const GROUPS = [
  ['Overview', [['home', 'Dashboard'], ['chats', 'Chats']]],
  ['Bookings', [['bookings', 'Bookings'], ['calendar', 'Calendar'], ['billing', 'Billing']]],
  ['Clients & team', [['clients', 'Client accounts'], ['reviews', 'Reviews'], ['staff', 'Staff', true]]],
  ['Business', [['pricing', 'Update pricing', true], ['train', 'Train Nomalanga', true]]],
]

export default function Dashboard({ role, user }) {
  const [page, setPage] = useState('home')
  const data = useDashboardData()
  const biz = useBusiness()
  const unread = useUnread({ key: 'staff-' + user.id, scope: null, fromSenders: ['customer'], active: page === 'chats' })
  const [find, setFind] = useState('')
  const me = data.people[user.id]?.full_name || user.email
  const badge = data.events.filter((e) => e.kind === 'error' || e.kind === 'handover').length

  let view
  if (page === 'chats') view = <ChatsPage data={data} />
  else if (page === 'bookings') view = <BookingsPage />
  else if (page === 'calendar') view = <CalendarPage />
  else if (page === 'billing') view = <BillingPage />
  else if (page === 'reviews') view = <ReviewsPage />
  else if (page === 'clients') view = <ClientsPage key={find} initialQuery={find} />
  else if (page === 'notifications') view = <NotificationsPage data={data} />
  else if (page === 'profile') view = <ProfilePage user={user} role={role} data={data} />
  else if (page === 'staff' && role === 'owner') view = <StaffPage user={user} />
  else if (page === 'pricing' && role === 'owner') view = <PricingPage />
  else if (page === 'train' && role === 'owner') view = <TrainPage />
  else view = <HomePage data={data} user={user} role={role} />

  function search(e) { e.preventDefault(); if (find.trim()) setPage('clients') }

  return (
    <div className="dash-shell">
      <div className="toasts">
        {data.toasts.map((t, i) => (
          <div key={t.id} className={'toast ' + t.kind} onClick={() => data.dismissToast(i)}>{t.message}</div>
        ))}
      </div>
      <nav className="sidenav" aria-label="Dashboard">
        <div className="brand side-brand"><BrandMark biz={biz} /><b>{biz.name}</b></div>
        {GROUPS.map(([title, all]) => ({ title, items: all.filter(([, , ownerOnly]) => !ownerOnly || role === 'owner') }))
          .filter((g) => g.items.length > 0).map(({ title, items }) => (
          <div key={title} className="navgroup"><div className="navtitle">{title}</div>
            {items.map(([id, label]) => (
              <button key={id} className={'navbtn' + (page === id ? ' active' : '')} onClick={() => setPage(id)}>
                {label}{id === 'chats' && unread > 0 && <span className="badge">{unread}</span>}
              </button>
            ))}
          </div>
        ))}
        <div className="navgroup"><div className="navtitle">Other</div>
          <button className="navbtn" onClick={() => supabase.auth.signOut()}>Log out</button></div>
      </nav>
      <div className="dash-right">
        <header className="dash-top">
          <form className="top-search" onSubmit={search}>
            <input type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Search clients by name or ID" aria-label="Search clients" />
          </form>
          <button className="bell" onClick={() => setPage('notifications')} aria-label="Notifications"><FiBell size={20} />{badge > 0 && <span className="badge">{badge}</span>}</button>
          <button className={"me" + (page === "profile" ? " active" : "")} onClick={() => setPage("profile")} aria-label="My profile"><Avatar path={data.people[user.id]?.avatar_path} name={me} /><span><b>{me}</b><small>{role}</small></span></button>
        </header>
        <main className="dash-main">
          {data.error && <div className="note err">{data.error}</div>}
          {view}
        </main>
      </div>
    </div>
  )
}
