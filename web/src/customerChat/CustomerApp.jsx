import { useEffect, useState } from 'react'
import { supabase } from '../database/supabaseClient'
import CustomerChat from './CustomerChat'
import PhoneLink from '../components/PhoneLink'
import { stars } from '../dashboard/ReviewsPage'
import { fmtDateTime, money } from '../dashboard/people'
import { NETWORKS } from '../dashboard/ProfilePage'
import { FiUser, FiMessageCircle, FiSmartphone, FiCalendar, FiStar, FiHelpCircle, FiLogOut } from 'react-icons/fi'
import { FaWhatsapp } from 'react-icons/fa'
import { useUnread } from '../components/useUnread.js'
import { useBusiness, BrandMark } from '../components/useBusiness.jsx'
import '../components/chat.css'

// Customer navigation: Chat, Profile, WhatsApp, Log out, plus the salon's social buttons
export default function CustomerApp({ user, page, setPage }) {
  const [social, setSocial] = useState({})
  useEffect(() => {
    supabase.rpc('get_social_links').then(({ data }) => setSocial(data ?? {}))
  }, [])
  const shown = NETWORKS.filter(([id]) => social[id])  // no link saved = no button

  const biz = useBusiness()
  const [convId, setConvId] = useState(null)
  useEffect(() => {
    supabase.from('web_conversations').select('id').eq('customer_id', user.id).limit(1).maybeSingle().then(({ data }) => setConvId(data?.id ?? null))
  }, [user.id])
  const unread = useUnread({ key: 'customer-' + user.id, scope: convId, fromSenders: ['bot', 'staff'], active: page === 'chat' })
  const items = [['chat', 'Chat', FiMessageCircle], ['whatsapp', 'WhatsApp', FiSmartphone], ['bookings', 'My bookings', FiCalendar],
    ['reviews', 'Reviews', FiStar], ['tutorial', 'How it works', FiHelpCircle]]

  return (
    <div className="dash-shell">
      <nav className="sidenav" aria-label="Customer menu">
        <div className="brand side-brand"><BrandMark biz={biz} /><b>{biz.name}</b></div>
        <div className="navgroup"><div className="navtitle">Menu</div>
          {items.map(([id, label, Icon]) => (
            <button key={id} className={'navbtn' + (page === id ? ' active' : '')} onClick={() => setPage(id)}><Icon size={16} style={{ marginRight: 10, verticalAlign: 'text-bottom' }} />{label}{id === 'chat' && unread > 0 && <span className="badge">{unread}</span>}</button>
          ))}
        </div>
        <div className="navgroup"><div className="navtitle">Other</div>
          <button className="navbtn" onClick={() => supabase.auth.signOut()}><FiLogOut size={16} style={{ marginRight: 10, verticalAlign: 'text-bottom' }} />Log out</button></div>
      </nav>
      <div className="dash-right">
        <header className="dash-top">
          <div className="social" style={{ margin: 0 }}>
            {shown.map(([id, label]) => <a key={id} href={social[id]} target="_blank" rel="noopener noreferrer">{label}</a>)}
          </div>
          <button className={'profile-icon' + (page === 'profile' ? ' active' : '')} style={{ marginLeft: 'auto' }} onClick={() => setPage('profile')} aria-label="My profile" title="My profile"><FiUser size={20} /></button>
        </header>
        <main className="dash-main">
          {page === 'chat' && <CustomerChat />}
          {page === 'profile' && <MyProfile user={user} />}
          {page === 'bookings' && <MyBookings />}
          {page === 'tutorial' && <Tutorial go={setPage} />}
          {page === 'reviews' && <Reviews />}
          {page === 'whatsapp' && (
            <div className="panel"><h3>Chat with Nomalanga on WhatsApp</h3>
              <PhoneLink userId={user.id} /></div>
          )}
        </main>
      </div>
    </div>
  )
}

function MyProfile({ user }) {
  const [f, setF] = useState({ first: '', last: '', dob: '' })
  const [id, setId] = useState('')
  const [note, setNote] = useState('')
  useEffect(() => {
    supabase.rpc('get_my_profile').then(({ data }) => {
      if (!data) return
      setF({ first: data.first_name ?? '', last: data.last_name ?? '', dob: data.date_of_birth ?? '' })
      setId('C-' + String(data.customer_no).padStart(4, '0'))
    })
  }, [])
  async function save(e) {
    e.preventDefault()
    const { error } = await supabase.rpc('update_my_profile_full', { p_first: f.first, p_last: f.last, p_dob: f.dob || null })
    setNote(error ? error.message : 'Saved. Nomalanga will use your name.')
  }
  return (
    <form className="panel" onSubmit={save}>
      <h3>My profile {id && <small className="ref">· ID {id}</small>}</h3>
      <label>First name<input value={f.first} onChange={(e) => setF({ ...f, first: e.target.value })} required maxLength={60} /></label>
      <label>Surname<input value={f.last} onChange={(e) => setF({ ...f, last: e.target.value })} maxLength={60} /></label>
      <label>Date of birth<input type="date" value={f.dob} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setF({ ...f, dob: e.target.value })} /></label>
      <p className="note">{user.email}</p>
      {note && <div className="note">{note}</div>}
      <button className="btn primary" type="submit">Save</button>
    </form>
  )
}

function Reviews() {
  const [list, setList] = useState([])
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [note, setNote] = useState('')
  const load = () => supabase.rpc('get_public_reviews').then(({ data }) => setList(data ?? []))
  useEffect(() => { load() }, [])
  async function submit(e) {
    e.preventDefault()
    const { data: u } = await supabase.auth.getUser()
    const { error } = await supabase.from('reviews').insert({ customer_id: u.user.id, rating, comment: comment.trim() })
    if (error) { setNote(error.message); return }
    setComment(''); setNote('Thank you for your review!'); load()
  }
  return (
    <div>
      <form className="panel" onSubmit={submit}>
        <h3>Write a review</h3>
        <label>Rating
          <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{stars(n)} ({n})</option>)}
          </select></label>
        <label>Your review<textarea className="train" rows="4" maxLength={500} required value={comment} onChange={(e) => setComment(e.target.value)} /></label>
        {note && <div className="note">{note}</div>}
        <button className="btn primary" type="submit">Post review</button>
      </form>
      <div className="panel"><h3>What others say</h3>
        {list.length === 0 && <div className="note">No reviews yet. Be the first.</div>}
        {list.map((r) => <div key={r.id} className="ev"><span>{stars(r.rating)}</span><span style={{ flex: 1 }}>{r.comment}<br /><small className="ref">{r.name}</small></span></div>)}
      </div>
    </div>
  )
}

function MyBookings() {
  const [rows, setRows] = useState(null)
  useEffect(() => { supabase.rpc('get_my_bookings').then(({ data }) => setRows(data ?? [])) }, [])
  const now = new Date()
  const part = (list, title) => (
    <div className="panel"><h3>{title}</h3>
      {list.length === 0 && <div className="note">None.</div>}
      {list.map((b) => (
        <div key={b.id} className="ev"><b>{fmtDateTime(b.starts_at)}</b>
          <span style={{ flex: 1 }}>{b.service} {b.price_zar ? '· ' + money(b.price_zar) : ''}
            <br /><small className="ref">{b.status === 'cancelled' ? 'Cancelled' : 'Deposit ' + b.deposit_status}</small></span></div>
      ))}
    </div>
  )
  if (!rows) return <p className="note">Loading...</p>
  const upcoming = rows.filter((b) => b.status === 'confirmed' && new Date(b.starts_at) >= now)
  return <div>{part(upcoming, 'Upcoming bookings')}{part(rows.filter((b) => !upcoming.includes(b)), 'Past and cancelled')}</div>
}

function Tutorial({ go }) {
  const steps = [
    ['Chat with Nomalanga', 'Open the Chat tab and say hello. Tell her the hairstyle, day and time you want, for example "Knotless braids on Saturday at 8am". She checks the prices and free times and books you in.'],
    ['Send photos, videos or voice', 'Use the paperclip to send a photo of the style you want, or the microphone to record a voice message. Tap the microphone again to send.'],
    ['Need a person?', 'Nomalanga is an AI assistant. A team member can take over the chat at any time and their replies show as "Team".'],
    ['Fill in your profile', 'Open Profile and add your name, surname and date of birth so Nomalanga knows who she is talking to.'],
    ['Link your WhatsApp', 'Open the WhatsApp tab and enter your WhatsApp number. You get a short code. Tap "Open WhatsApp" and send the message "LINK" plus your code from that number. The page updates by itself when it works.'],
    ['Chat anywhere', 'After linking, the web chat and WhatsApp are one conversation, so your bookings follow you. Logging out of the website does not unlink WhatsApp.'],
    ['Your bookings and reviews', 'My bookings shows upcoming and past appointments. After your visit, leave a rating in Reviews.'],
  ]
  return (
    <div className="panel"><h3>How to use this website</h3>
      <ol className="tutorial-steps">{steps.map(([t, d]) => <li key={t}><b>{t}.</b> {d}</li>)}</ol>
      <div className="cta-center">
        <button type="button" className="btn-whatsapp" onClick={() => { go('whatsapp'); window.scrollTo({ top: 0 }) }}>
          <FaWhatsapp size={22} /> Link my WhatsApp now
        </button>
      </div>
    </div>
  )
}
