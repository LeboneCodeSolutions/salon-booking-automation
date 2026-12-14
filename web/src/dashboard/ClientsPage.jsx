import { useState } from 'react'
import { fmtDateTime, matchesQuery } from './people'
import { useRpc } from './useRpc'

// "Client accounts": every existing and potential client, searchable by name or ID
export default function ClientsPage({ initialQuery = '' }) {
  const { data, error } = useRpc('dash_list_clients', {}, 5000)
  const [query, setQuery] = useState(initialQuery)
  const [filter, setFilter] = useState('all')

  const rows = (data ?? []).filter((c) =>
    (filter === 'all' || c.status.toLowerCase() === filter) && matchesQuery(query, c.name, c.ref, c.phone))

  return (
    <div>
      <h2 className="page-title">Client accounts</h2>
      <div className="tabs">
        {[['all', 'All'], ['existing', 'Existing'], ['potential', 'Potential']].map(([id, label]) =>
          <button key={id} className={'tab' + (filter === id ? ' active' : '')} onClick={() => setFilter(id)}>{label}</button>)}
        <input className="grow-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, ID or phone" />
      </div>
      {error && <div className="note err">{error}</div>}
      <div className="panel"><table className="table">
        <thead><tr><th>Name</th><th>ID</th><th>Status</th><th>Channel</th><th>Phone</th><th>Bookings</th><th>Last booking</th></tr></thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.id}>
              <td>{c.name}</td><td>{c.ref}</td>
              <td><span className={'tag ' + (c.status === 'Existing' ? 'on' : 'off')}>{c.status}</span></td>
              <td>{c.channel}</td><td>{c.phone ? '+' + c.phone : '-'}</td><td>{c.bookings}</td>
              <td>{c.last_booking_at ? fmtDateTime(c.last_booking_at) : '-'}</td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan="7" className="note">No clients match.</td></tr>}
        </tbody>
      </table></div>
    </div>
  )
}
