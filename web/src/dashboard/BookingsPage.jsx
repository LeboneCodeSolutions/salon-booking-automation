import { useState } from 'react'
import { supabase } from '../database/supabaseClient'
import { fmtDateTime, matchesQuery, money } from './people'
import { useRpc } from './useRpc'

const TABS = [['confirmed', 'Confirmed'], ['potential', 'Potential'], ['cancelled', 'Cancelled']]

// Confirmed / potential / cancelled bookings. Staff can mark deposits and cancel.
export default function BookingsPage() {
  const { data: bookings, error, reload } = useRpc('dash_list_bookings', {}, 5000)
  const { data: clients } = useRpc('dash_list_clients', {}, 10000)
  const { data: sheetUrl } = useRpc('dash_bookings_sheet_url')
  const [tab, setTab] = useState('confirmed')
  const [query, setQuery] = useState('')
  const [note, setNote] = useState('')

  async function change(id, status, deposit) {
    setNote('')
    const { error: err } = await supabase.rpc('dash_set_booking', { p_id: id, p_status: status ?? null, p_deposit: deposit ?? null })
    if (err) setNote(err.message); else reload()
  }
  function cancel(b) {
    if (window.confirm(`Cancel ${b.service} for ${b.client_name} on ${fmtDateTime(b.starts_at)}?`)) change(b.id, 'cancelled')
  }

  const list = (bookings ?? []).filter((b) => b.status === tab && matchesQuery(query, b.client_name, b.client_ref, b.service))
  const potential = (clients ?? []).filter((c) => c.status === 'Potential' && matchesQuery(query, c.name, c.ref, c.phone))

  return (
    <div>
      <div className="page-head">
        <h2 className="page-title">Bookings</h2>
        {sheetUrl
          ? <a className="btn primary" href={sheetUrl} target="_blank" rel="noreferrer">View all bookings (Google Sheet)</a>
          : <button className="btn" disabled title="The shared spreadsheet is not linked yet">View all bookings</button>}
      </div>
      <div className="tabs">
        {TABS.map(([id, label]) => <button key={id} className={'tab' + (tab === id ? ' active' : '')} onClick={() => setTab(id)}>{label}</button>)}
        <input className="grow-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search client name, ID or style" />
      </div>
      {(error || note) && <div className="note err">{error || note}</div>}
      <p className="note">Confirmed bookings are added to the shared Google Sheet automatically.</p>

      {tab !== 'potential' && (
        <div className="panel"><table className="table">
          <thead><tr><th>When</th><th>Client</th><th>Style</th><th>Price</th><th>Deposit</th><th></th></tr></thead>
          <tbody>
            {list.map((b) => (
              <tr key={b.id}>
                <td>{fmtDateTime(b.starts_at)}</td>
                <td>{b.client_name} <small className="ref">{b.client_ref}</small></td>
                <td>{b.service}</td>
                <td>{money(b.price_zar)}</td>
                <td>
                  <select value={b.deposit_status} onChange={(e) => change(b.id, null, e.target.value)} disabled={b.status !== 'confirmed'}>
                    <option value="pending">Pending {money(b.deposit_amount)}</option><option value="paid">Paid</option><option value="waived">Waived</option>
                  </select>
                </td>
                <td>{b.status === 'confirmed' && <button className="btn" onClick={() => cancel(b)}>Cancel</button>}</td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan="6" className="note">No {tab} bookings.</td></tr>}
          </tbody>
        </table></div>
      )}

      {tab === 'potential' && (
        <div className="panel"><table className="table">
          <thead><tr><th>Client</th><th>Channel</th><th>Phone</th><th>Chatting since</th></tr></thead>
          <tbody>
            {potential.map((c) => (
              <tr key={c.id}><td>{c.name} <small className="ref">{c.ref}</small></td><td>{c.channel}</td><td>{c.phone ? '+' + c.phone : '-'}</td><td>{fmtDateTime(c.since)}</td></tr>
            ))}
            {potential.length === 0 && <tr><td colSpan="4" className="note">No potential bookings. Everyone who chatted has booked.</td></tr>}
          </tbody>
        </table></div>
      )}
    </div>
  )
}
