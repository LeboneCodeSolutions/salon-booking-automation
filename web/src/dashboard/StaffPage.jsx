import { useState } from 'react'
import { supabase } from '../database/supabaseClient'
import { useRpc } from './useRpc'

// Owner only: see everyone with an account and change roles
export default function StaffPage({ user }) {
  const { data, error, reload } = useRpc('dash_list_staff')
  const [note, setNote] = useState('')

  async function setRole(u, role) {
    const { error: err } = await supabase.rpc('dash_set_role', { p_user: u.user_id, p_role: role })
    setNote(err ? err.message : `${u.name || u.email} is now ${role}`)
    reload()
  }

  return (
    <div>
      <h2 className="page-title">Staff</h2>
      <p className="note">Give a person the staff role so they can use this dashboard. You cannot change your own role.</p>
      {(error || note) && <div className={'note' + (error ? ' err' : '')}>{error || note}</div>}
      <div className="panel"><table className="table">
        <thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead>
        <tbody>
          {(data ?? []).map((u) => (
            <tr key={u.user_id}><td>{u.name || '-'}</td><td>{u.email}</td>
              <td><select value={u.role} disabled={u.user_id === user.id} onChange={(e) => setRole(u, e.target.value)}>
                <option value="customer">customer</option><option value="staff">staff</option><option value="owner">owner</option>
              </select></td></tr>
          ))}
        </tbody>
      </table></div>
    </div>
  )
}
