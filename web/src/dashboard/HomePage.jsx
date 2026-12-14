import { describe, fmtDateTime } from './people'
import { useRpc } from './useRpc'

const KIND_LABEL = { error: 'Error', booking: 'Booking', cancel: 'Cancelled', handover: 'Needs human' }

// Personal home page: today at a glance
export default function HomePage({ data, user, role }) {
  const { convs, people, events, lastSync } = data
  const { data: bookings } = useRpc('dash_list_bookings', {}, 10000)
  const upcoming = (bookings ?? []).filter((b) => b.status === 'confirmed' && new Date(b.starts_at) > new Date())
    .sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at)).slice(0, 5)
  const manual = convs.filter((c) => !c.bot_enabled)
  const name = people[user.id]?.full_name || user.email

  return (
    <div>
      <h2 className="page-title">Welcome, {name}</h2>
      <div className="live-note">● Live · refreshes every 3 s{lastSync ? ` · last update ${lastSync.toLocaleTimeString()}` : ''}</div>
      <div className="kpis">
        <div className="kpi peach"><span>Chats</span><b>{convs.length}</b></div>
        <div className="kpi stone"><span>Need a person (bot off)</span><b>{manual.length}</b></div>
        <div className="kpi lilac"><span>Upcoming bookings</span><b>{upcoming.length}</b></div>
        <div className="kpi sage"><span>Errors logged</span><b>{events.filter((e) => e.kind === 'error').length}</b></div>
      </div>
      <div className="two">
        <div className="panel">
          <h3>Next bookings</h3>
          {upcoming.length === 0 && <div className="note">No upcoming bookings.</div>}
          {upcoming.map((b) => (
            <div key={b.id} className="ev">
              <b>{fmtDateTime(b.starts_at)}</b><span style={{ flex: 1 }}>{b.service} · {b.client_name} <small className="ref">{b.client_ref}</small></span>
            </div>
          ))}
        </div>
        <div className="panel">
          <h3>Waiting for a person</h3>
          {manual.length === 0 && <div className="note">Nobody is waiting. Nomalanga is handling every chat.</div>}
          {manual.map((c) => { const d = describe(c, people); return <div key={c.id} className="ev">{d.name} <small className="ref">{d.ref}</small></div> })}
        </div>
      </div>
      <div className="panel">
        <h3>Recent activity ({role})</h3>
        {events.slice(0, 6).map((e) => (
          <div key={e.id} className="ev"><span className={'tag kind-' + e.kind}>{KIND_LABEL[e.kind]}</span><span style={{ flex: 1 }}>{e.message}</span></div>
        ))}
        {events.length === 0 && <div className="note">Nothing yet.</div>}
      </div>
    </div>
  )
}
