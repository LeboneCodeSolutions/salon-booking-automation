import { useEffect, useState } from 'react'
import { supabase } from '../database/supabaseClient'
import { useBusiness, BrandMark } from '../components/useBusiness.jsx'
import Avatar from '../components/Avatar'
import { useRpc } from './useRpc'

export const NETWORKS = [
  ['facebook', 'Facebook'], ['instagram', 'Instagram'], ['tiktok', 'TikTok'],
  ['x', 'X (Twitter)'], ['youtube', 'YouTube'], ['website', 'Website'],
]

// Profile (name), account (password) and, for the owner, the social media links shown to customers
export default function ProfilePage({ user, role, data }) {
  const biz = useBusiness()
  const [bizName, setBizName] = useState('')
  useEffect(() => { setBizName(biz.name) }, [biz.name])
  const mine = data.people[user.id]
  const [name, setName] = useState('')
  const [pw, setPw] = useState('')
  const [note, setNote] = useState('')
  const { data: social, reload } = useRpc('get_social_links')
  const [links, setLinks] = useState({})
  useEffect(() => { setName(mine?.full_name ?? '') }, [mine?.full_name])
  useEffect(() => { if (social) setLinks(social) }, [social])

  async function pickPhoto(e) {
    const file = e.target.files?.[0]; e.target.value = ''
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setNote('Use a JPG, PNG or WebP picture.'); return }
    if (file.size > 2 * 1024 * 1024) { setNote('Picture is too big. Keep it under 2 MB.'); return }
    const path = `${user.id}/avatar-${Date.now()}.${file.type.split('/')[1]}`
    const up = await supabase.storage.from('avatars').upload(path, file, { contentType: file.type })
    if (up.error) { setNote(up.error.message); return }
    const { error } = await supabase.rpc('set_my_avatar', { p_path: path })
    if (error) { setNote(error.message); return }
    if (mine?.avatar_path) await supabase.storage.from('avatars').remove([mine.avatar_path])
    setNote('Profile picture updated.')
  }
  async function removePhoto() {
    if (mine?.avatar_path) await supabase.storage.from('avatars').remove([mine.avatar_path])
    await supabase.rpc('set_my_avatar', { p_path: null }); setNote('Profile picture removed.')
  }
  async function saveBusiness(e) {
    e.preventDefault()
    const { error } = await supabase.rpc('dash_set_business', { p_name: bizName })
    setNote(error ? error.message : 'Business name saved.')
    if (!error) window.dispatchEvent(new Event('business-changed'))
  }
  async function pickLogo(e) {
    const file = e.target.files?.[0]; e.target.value = ''
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setNote('Use a JPG, PNG or WebP logo.'); return }
    if (file.size > 2 * 1024 * 1024) { setNote('Logo is too big. Keep it under 2 MB.'); return }
    const path = `logo-${Date.now()}.${file.type.split('/')[1]}`
    const up = await supabase.storage.from('branding').upload(path, file, { contentType: file.type })
    if (up.error) { setNote(up.error.message); return }
    const { error } = await supabase.rpc('dash_set_business', { p_name: bizName || biz.name, p_logo_path: path })
    setNote(error ? error.message : 'Logo updated.')
    window.dispatchEvent(new Event('business-changed'))
  }
  async function removeLogo() {
    await supabase.rpc('dash_set_business', { p_name: bizName || biz.name, p_clear_logo: true })
    window.dispatchEvent(new Event('business-changed')); setNote('Logo removed.')
  }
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
          <div className="ev"><Avatar path={mine?.avatar_path} name={name || user.email} size={72} />
            <span><label className="btn" style={{ display: 'inline-block', margin: 0 }}>Upload picture
              <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pickPhoto} /></label>
              {mine?.avatar_path && <button className="btn" type="button" onClick={removePhoto}>Remove</button>}
              <br /><small className="ref">JPG, PNG or WebP, up to 2 MB</small></span></div>
          <label>Your name<input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required /></label>
          <p className="note">{user.email} · {role}</p>
          <button className="btn primary" type="submit">Save</button></form>
        <form className="panel" onSubmit={savePw}><h3>Account</h3>
          <label>New password<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></label>
          <button className="btn primary" type="submit">Change password</button></form>
      </div>
      {role === 'owner' && (
        <form className="panel" onSubmit={saveBusiness}><h3>Business profile (shown to everyone)</h3>
          <div className="ev"><BrandMark biz={biz} size={64} />
            <span><label className="btn" style={{ display: 'inline-block', margin: 0 }}>Upload logo
              <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pickLogo} /></label>
              {biz.logoUrl && <button className="btn" type="button" onClick={removeLogo}>Remove logo</button>}
              <br /><small className="ref">JPG, PNG or WebP, up to 2 MB</small></span></div>
          <label>Business name<input value={bizName} onChange={(e) => setBizName(e.target.value)} maxLength={80} required /></label>
          <button className="btn primary" type="submit">Save business name</button></form>
      )}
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
