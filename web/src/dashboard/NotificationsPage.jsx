import { useState } from 'react'
import { fmtDateTime } from './people'

const KIND_LABEL = { error: 'Error', booking: 'Booking', cancel: 'Cancelled', handover: 'Needs human' }

// Everything that happened: bookings, cancellations, customers needing a person, AI errors
export default function NotificationsPage({ data }) {
  const [kind, setKind] = useState('all')
  const rows = data.events.filter((e) => kind === 'all' || e.kind === kind)
  return (
    <div>
      <h2 className="page-title">Notifications</h2>
      <div className="tabs">
        <button className={'tab' + (kind === 'all' ? ' active' : '')} onClick={() => setKind('all')}>All</button>
        {Object.entries(KIND_LABEL).map(([k, label]) =>
          <button key={k} className={'tab' + (kind === k ? ' active' : '')} onClick={() => setKind(k)}>{label}</button>)}
      </div>
      <div className="panel">
        {rows.length === 0 && <div className="note">Nothing here yet. Bookings, cancellations, handovers and AI errors show up here live.</div>}
        {rows.map((e) => (
          <div key={e.id} className="ev">
            <span className={'tag kind-' + e.kind}>{KIND_LABEL[e.kind]}</span>
            <span style={{ flex: 1 }}>{e.message}</span>
            <small className="ref">{fmtDateTime(e.created_at)}</small>
          </div>
        ))}
      </div>
    </div>
  )
}
