import { useState } from 'react'
import { supabase } from '../database/supabaseClient'
import { FiUserPlus, FiUsers, FiStar, FiUser, FiTrash2, FiMail } from 'react-icons/fi'
import Avatar from '../components/Avatar'
import { useRpc } from './useRpc'

// Owner only: staff are added by the owner, never by self sign-up. Customers do not appear here.
export default function StaffPage({ user }) {
  const { data, error, reload } = useRpc('dash_list_staff')
  const { data: invites, reload: reloadInvites } = useRpc('dash_list_invites')
  const [email, setEmail] = useState('')
  const [note, setNote] = useState('')

  const team = (data ?? []).filter((u) => u.role !== 'customer')

  async function add(e) {
    e.preventDefault()
    const { data: msg, error: err } = await supabase.rpc('dash_add_staff', { p_email: email })
    setNote(err ? err.message : msg)
    if (!err) setEmail('')
    reload(); reloadInvites()
  }
  async function removeStaff(u) {
    if (!window.confirm(`Remove staff access for ${u.name || u.email}? They stay on as a customer.`)) return
    const { error: err } = await supabase.rpc('dash_set_role', { p_user: u.user_id, p_role: 'customer' })
    setNote(err ? err.message : `${u.name || u.email} is no longer staff.`)
    reload()
  }
  async function cancelInvite(em) {
    await supabase.rpc('dash_remove_invite', { p_email: em }); reloadInvites()
  }

  return (
    <div>
      <h2 className="page-title">Staff</h2>
      <p className="note">Only you can add staff. Enter their email: if they already have an account they become staff now, otherwise they become staff the first time they sign up with that email.</p>
      {(error || note) && <div className={'note' + (error ? ' err' : '')}>{error || note}</div>}
      <form className="panel" onSubmit={add}><h3><FiUserPlus style={{ verticalAlign: '-2px', marginRight: 8 }} />Add a staff member</h3>
        <div className="ev"><FiMail size={18} /><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="staff@example.com" style={{ flex: 1 }} />
          <button className="btn primary" type="submit"><FiUserPlus style={{ verticalAlign: '-2px', marginRight: 6 }} />Add staff</button></div></form>
      <div className="panel"><h3><FiUsers style={{ verticalAlign: '-2px', marginRight: 8 }} />Your team</h3><table className="table">
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th></th></tr></thead>
        <tbody>
          {team.map((u) => (
            <tr key={u.user_id}>
              <td><span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <Avatar path={u.avatar_path} name={u.name || u.email} size={36} />{u.name || '-'}</span></td>
              <td>{u.email}</td>
              <td><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                {u.role === 'owner' ? <FiStar size={15} /> : <FiUser size={15} />}{u.role}</span></td>
              <td>{u.role === 'staff' && u.user_id !== user.id && <button className="btn" onClick={() => removeStaff(u)}><FiTrash2 style={{ verticalAlign: '-2px', marginRight: 6 }} />Remove</button>}</td></tr>
          ))}
        </tbody>
      </table></div>
      {(invites ?? []).length > 0 && (
        <div className="panel"><h3>Waiting for sign-up</h3>
          {invites.map((i) => <div key={i.email} className="ev"><span style={{ flex: 1 }}>{i.email}</span>
            <button className="btn" onClick={() => cancelInvite(i.email)}>Cancel</button></div>)}
        </div>
      )}
    </div>
  )
}
