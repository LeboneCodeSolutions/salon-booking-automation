import { useState } from 'react'
import { supabase } from '../database/supabaseClient'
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
      <form className="panel" onSubmit={add}><h3>Add a staff member</h3>
        <div className="ev"><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="staff@example.com" style={{ flex: 1 }} />
          <button className="btn primary" type="submit">Add staff</button></div></form>
      <div className="panel"><h3>Your team</h3><table className="table">
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th></th></tr></thead>
        <tbody>
          {team.map((u) => (
            <tr key={u.user_id}><td>{u.name || '-'}</td><td>{u.email}</td><td>{u.role}</td>
              <td>{u.role === 'staff' && u.user_id !== user.id && <button className="btn" onClick={() => removeStaff(u)}>Remove</button>}</td></tr>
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
