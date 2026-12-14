import { fmtDateTime } from './people'
import { useRpc } from './useRpc'

// Confirmed bookings grouped by day, from today onwards
export default function CalendarPage() {
  const { data, error } = useRpc('dash_list_bookings', {}, 10000)
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const days = {}
  ;(data ?? []).filter((b) => b.status === 'confirmed' && new Date(b.starts_at) >= today)
    .sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at))
    .forEach((b) => {
      const k = new Date(b.starts_at).toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long' })
      ;(days[k] ||= []).push(b)
    })
  const keys = Object.keys(days)
  return (
    <div>
      <h2 className="page-title">Calendar</h2>
      {error && <div className="note err">{error}</div>}
      {keys.length === 0 && <div className="note">No upcoming confirmed bookings.</div>}
      {keys.map((k) => (
        <div className="panel" key={k}><h3>{k}</h3>
          {days[k].map((b) => (
            <div className="ev" key={b.id}><b>{fmtDateTime(b.starts_at).split(', ').pop()}</b>
              <span style={{ flex: 1 }}>{b.service} · {b.client_name} <small className="ref">{b.client_ref}</small></span></div>
          ))}
        </div>
      ))}
    </div>
  )
}
