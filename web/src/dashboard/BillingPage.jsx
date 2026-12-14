import { supabase } from '../database/supabaseClient'
import { fmtDateTime, money } from './people'
import { useRpc } from './useRpc'

// Outstanding payments: confirmed bookings whose deposit has not been paid yet
export default function BillingPage() {
  const { data, error, reload } = useRpc('dash_list_billing', {}, 5000)
  const rows = data ?? []
  const total = rows.reduce((sum, r) => sum + Number(r.deposit_amount || 0), 0)

  async function mark(id, deposit) {
    await supabase.rpc('dash_set_booking', { p_id: id, p_status: null, p_deposit: deposit })
    reload()
  }

  return (
    <div>
      <h2 className="page-title">Billing</h2>
      <div className="kpis">
        <div className="kpi"><span>Outstanding deposits</span><b>{rows.length}</b></div>
        <div className="kpi"><span>Amount owed</span><b>{money(total)}</b></div>
        <div className="kpi"><span>Overdue (appointment passed)</span><b>{rows.filter((r) => r.overdue).length}</b></div>
      </div>
      {error && <div className="note err">{error}</div>}
      <div className="panel"><table className="table">
        <thead><tr><th>Client</th><th>Booking</th><th>Price</th><th>Deposit owed</th><th></th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>{r.client_name} <small className="ref">{r.client_ref}</small></td>
              <td>{r.service}<br /><small className="ref">{fmtDateTime(r.starts_at)}{r.overdue ? ' · overdue' : ''}</small></td>
              <td>{money(r.price_zar)}</td><td>{money(r.deposit_amount)}</td>
              <td><button className="btn" onClick={() => mark(r.id, 'paid')}>Mark paid</button>{' '}
                  <button className="btn" onClick={() => mark(r.id, 'waived')}>Waive</button></td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan="5" className="note">Nothing outstanding.</td></tr>}
        </tbody>
      </table></div>
    </div>
  )
}
