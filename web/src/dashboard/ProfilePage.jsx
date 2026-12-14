import { useEffect, useState } from 'react'
import { supabase } from '../database/supabaseClient'
import { useRpc } from './useRpc'

export const NETWORKS = [
  ['facebook', 'Facebook'], ['instagram', 'Instagram'], ['tiktok', 'TikTok'],
  ['x', 'X (Twitter)'], ['youtube', 'YouTube'], ['website', 'Website'],
]

// Profile (name), account (password) and, for the owner, the social media links shown to customers
export default function ProfilePage({ user, role, data }) {
  const mine = data.people[user.id]
  const [name, setName] = useState('')
  const [pw, setPw] = useState('')
  const [note, setNote] = useState('')
  const { data: social, reload } = useRpc('get_social_links')
  const [links, setLinks] = useState({})
  useEffect(() => { setName(mine?.full_name ?? '') }, [mine?.full_name])
  useEffect(() => { if (social) setLinks(social) }, [social])

  async function saveName(e) {
    e.preventDefault()
    const { error } = await supabase.rpc('update_my_profile', { p_name: name })
    setNote(error ? error.message : 'Name saved.')
  }
  async function savePw(e) {
    e.preventDefault()
    if (pw.length < 8) { setNote('Use at least 8 characters.'); return }
    const { error } = await supabase.auth.updateUser({ password: pw })
    setNote(error ? error.message : 'Password changed.'); if (!error) setPw('')
  }
  async function saveLinks(e) {
    e.preventDefault()
    for (const [id] of NETWORKS) {
      const { error } = await supabase.rpc('dash_set_social', { p_network: id, p_url: links[id] ?? '' })
      if (error) { setNote(`${id}: ${error.message}`); return }
    }
    setNote('Social links saved. Customers only see the ones you filled in.'); reload()
  }

  return (
    <div>
      <h2 className="page-title">Profile and account</h2>
      {note && <div className="note">{note}</div>}
      <div className="two">
        <form className="panel" onSubmit={saveName}><h3>Profile</h3>
          <label>Your name<input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required /></label>
          <p className="note">{user.email} · {role}</p>
          <button className="btn primary" type="submit">Save</button></form>
        <form className="panel" onSubmit={savePw}><h3>Account</h3>
          <label>New password<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></label>
          <button className="btn primary" type="submit">Change password</button></form>
      </div>
      {role === 'owner' && (
        <form className="panel" onSubmit={saveLinks}><h3>Social media links (shown to customers)</h3>
          <p className="note">Paste the full link starting with https://. Leave a box empty and that button is hidden from customers.</p>
          {NETWORKS.map(([id, label]) => (
            <label key={id}>{label}
              <input type="url" placeholder="https://" value={links[id] ?? ''} onChange={(e) => setLinks({ ...links, [id]: e.target.value })} /></label>
          ))}
          <button className="btn primary" type="submit">Save links</button></form>
      )}
    </div>
  )
}
