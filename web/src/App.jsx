import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import { Login } from './LoginForm/Login'
import CustomerChat from './CustomerChat'
import Dashboard from './Dashboard'
import './chat.css'

export default function App() {
  const [session, setSession] = useState(null)
  const [role, setRole] = useState(null)
  const [roleChecked, setRoleChecked] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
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
      .then(({ data }) => { setRole(data?.role ?? null); setRoleChecked(true) })
  }, [session])

  if (!session) return <><div className="demo-banner">Demo only: made-up data, no real customers.</div><Login /></>
  if (!roleChecked) return <p>Loading…</p>
  if (!role) return (
    <div className="app-shell">
      <p>This account has no role yet, so there is nothing to show. Ask the admin to assign one.</p>
      <button className="btn" onClick={() => supabase.auth.signOut()}>Sign out</button>
    </div>
  )

  return (
    <div className="app-shell">
      <div className="topbar">
        <div className="brand"><div className="logo">AH</div><div><b>African Hair Salon Studio</b><p>{session.user.email} · {role}</p></div></div>
        <button className="btn" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </div>
      {role === 'customer' ? <CustomerChat /> : <Dashboard role={role} />}
    </div>
  )
}