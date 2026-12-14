import { useEffect, useState } from 'react'
import { supabase } from '../database/supabaseClient'
import { Login } from '../login/Login'
import CustomerApp from '../customerChat/CustomerApp'
import { useBusiness, BrandMark } from '../components/useBusiness.jsx'
import { FiUser } from 'react-icons/fi'
import Dashboard from '../dashboard/Dashboard'
import '../components/chat.css'

export default function App() {
  const biz = useBusiness()
  const [custPage, setCustPage] = useState('chat')
  const [session, setSession] = useState(null)
  const [role, setRole] = useState(null)
  const [roleChecked, setRoleChecked] = useState(false)
  const [recovering, setRecovering] = useState(false)
  const [newPw, setNewPw] = useState('')
  const [pwMsg, setPwMsg] = useState('')

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => { if (event === 'PASSWORD_RECOVERY') setRecovering(true); setSession(s) })
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) { setRole(null); setRoleChecked(false); return }
    setRoleChecked(false)
    supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', session.user.id)
      .single()
      .then(async ({ data }) => {
        let r = data?.role ?? null
        if (r === 'customer') {   // an owner invite turns a confirmed customer into staff
          const { data: claimed } = await supabase.rpc('claim_staff_invite')
          if (claimed) r = 'staff'
        }
        setRole(r); setRoleChecked(true)
      })
  }, [session])

  async function savePassword(e) {
    e.preventDefault()
    if (newPw.length < 8) { setPwMsg('Use at least 8 characters.'); return }
    const { error } = await supabase.auth.updateUser({ password: newPw })
    if (error) setPwMsg(error.message); else { setRecovering(false); setNewPw('') }
  }
  if (recovering && session) return (
    <div className="theme"><div className="wrapper"><form onSubmit={savePassword}>
      <h1>Set a new password</h1>
      {pwMsg && <p>{pwMsg}</p>}
      <label>New password<input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} autoComplete="new-password" required /></label>
      <button type="submit">Save password</button>
    </form></div></div>
  )
  if (!session) return <div className="theme"><div className="demo-banner">Demo only: made-up data, no real customers.</div><Login /></div>
  if (!roleChecked) return <p>Loading…</p>
  if (!role) return (
    <div className="app-shell">
      <p>This account has no role yet, so there is nothing to show. Ask the admin to assign one.</p>
      <button className="btn" onClick={() => supabase.auth.signOut()}>Sign out</button>
    </div>
  )

  if (role !== 'customer') return <div className="theme"><Dashboard role={role} user={session.user} /></div>

  return (
    <div className="theme"><div className="app-shell">
      <div className="topbar">
        <div className="brand"><BrandMark biz={biz} /><div><b>{biz.name}</b><p>{session.user.email} · {role}</p></div></div>
        <button className={'profile-icon' + (custPage === 'profile' ? ' active' : '')} onClick={() => setCustPage('profile')} aria-label="My profile" title="My profile"><FiUser size={20} /></button>
      </div>
      <CustomerApp user={session.user} page={custPage} setPage={setCustPage} />
    </div></div>
  )
}