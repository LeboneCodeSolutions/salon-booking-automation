import { useEffect, useState } from 'react'
import { supabase } from '../database/supabaseClient'
import CustomerChat from './CustomerChat'
import PhoneLink from '../components/PhoneLink'
import { stars } from '../dashboard/ReviewsPage'
import { NETWORKS } from '../dashboard/ProfilePage'
import '../components/chat.css'

// Customer navigation: Chat, Profile, WhatsApp, Log out, plus the salon's social buttons
export default function CustomerApp({ user }) {
  const [page, setPage] = useState('chat')
  const [social, setSocial] = useState({})
  useEffect(() => {
    supabase.rpc('get_social_links').then(({ data }) => setSocial(data ?? {}))
  }, [])
  const shown = NETWORKS.filter(([id]) => social[id])  // no link saved = no button

  return (
    <div>
      <nav className="sidenav topnav" aria-label="Customer menu">
        {[['chat', 'Chat'], ['profile', 'Profile'], ['whatsapp', 'WhatsApp'], ['reviews', 'Reviews']].map(([id, label]) => (
          <button key={id} className={'navbtn' + (page === id ? ' active' : '')} onClick={() => setPage(id)}>{label}</button>
        ))}
        <button className="navbtn" onClick={() => supabase.auth.signOut()}>Log out</button>
      </nav>
      {shown.length > 0 && (
        <div className="social">
          {shown.map(([id, label]) => <a key={id} href={social[id]} target="_blank" rel="noopener noreferrer">{label}</a>)}
        </div>
      )}
      {page === 'chat' && <CustomerChat />}
      {page === 'profile' && <MyProfile user={user} />}
      {page === 'reviews' && <Reviews />}
      {page === 'whatsapp' && (
        <div className="panel"><h3>Chat with Nomalanga on WhatsApp</h3>
          <PhoneLink userId={user.id} /></div>
      )}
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
