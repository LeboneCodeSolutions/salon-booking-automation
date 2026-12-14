import { useState } from 'react'
import { matchesQuery, money } from './people'
import { useRpc } from './useRpc'

const COLORS = ['peach', 'mint', 'lilac', 'butter', 'sky']
const DAY = 86400000
const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x }
const sameDay = (a, b) => startOfDay(a).getTime() === startOfDay(b).getTime()
const hm = (iso) => new Date(iso).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit', hour12: false })
const mondayOf = (d) => { const x = startOfDay(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x }

function statusOf(b) {
  if (b.status === 'cancelled') return 'Cancelled'
  if (new Date(b.ends_at || b.starts_at) < new Date()) return 'Completed'
  return b.deposit_status === 'paid' ? 'Paid' : 'Booked'
}

// Schedule: day / week / month views with search and filters; days without bookings are marked available
export default function CalendarPage() {
  const { data, error } = useRpc('dash_list_bookings', {}, 10000)
  const [view, setView] = useState('week')
  const [anchor, setAnchor] = useState(startOfDay(new Date()))
  const [query, setQuery] = useState('')
  const [service, setService] = useState('')
  const [status, setStatus] = useState('')

  const all = data ?? []
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

  const services = [...new Set(all.map((b) => b.service))].sort()
  const list = all.filter((b) => (!service || b.service === service) && (!status || statusOf(b) === status)
    && matchesQuery(query, b.client_name, b.client_ref, b.service))
  const colorOf = (b) => COLORS[[...b.id].reduce((n, c) => n + c.charCodeAt(0), 0) % COLORS.length]
  const on = (d) => list.filter((b) => sameDay(b.starts_at, d)).sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at))

  function move(dir) {
    const d = new Date(anchor)
    if (view === 'day') d.setDate(d.getDate() + dir)
    else if (view === 'week') d.setDate(d.getDate() + 7 * dir)
    else d.setMonth(d.getMonth() + dir, 1)
    setAnchor(d)
  }

  let days, title
  if (view === 'day') { days = [anchor]; title = anchor.toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) }
  else if (view === 'week') {
    const m = mondayOf(anchor); days = Array.from({ length: 7 }, (_, i) => new Date(m.getTime() + i * DAY))
    title = `${days[0].getDate()} - ${days[6].getDate()} ${days[6].toLocaleDateString('en-ZA', { month: 'long', year: 'numeric' })}`
  } else {
    const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1); const m = mondayOf(first)
    days = Array.from({ length: 42 }, (_, i) => new Date(m.getTime() + i * DAY))
    title = anchor.toLocaleDateString('en-ZA', { month: 'long', year: 'numeric' })
  }

  const { data: lim } = useRpc('dash_day_limits', { p_from: iso(days[0]), p_to: iso(days[days.length - 1]) }, 15000)
  const use = (d) => lim?.days?.[iso(d)] ?? { bookings: 0, long_am: 0, long_pm: 0 }

  const card = (b) => (
    <div key={b.id} className={'sch-card ' + colorOf(b)}>
      <div className="sch-time">{hm(b.starts_at)} - {hm(b.ends_at || b.starts_at)}</div>
      <div className="sch-client"><span className="avatar sm">{b.client_name.slice(0, 1)}</span>{b.client_name}<small className="ref"> {b.client_ref}</small></div>
      <div className="sch-lab">Service</div><div>{b.service}</div>
      <div className="sch-lab">Price</div><div>{money(b.price_zar)}</div>
      <span className="sch-status">{statusOf(b)}</span>
    </div>
  )
  const chip = (b) => (
    <div key={b.id} className={'sch-chip ' + colorOf(b)}><span className="avatar xs">{b.client_name.slice(0, 1)}</span>
      <span>{hm(b.starts_at)}<br />{b.service}</span></div>
  )

  return (
    <div className="schedule">
      <div className="sch-head">
        <h2 className="page-title">Schedule</h2>
        <div className="sch-range"><button onClick={() => move(-1)} aria-label="Previous">‹</button><b>{title}</b><button onClick={() => move(1)} aria-label="Next">›</button></div>
        <div className="seg">{['day', 'week', 'month'].map((v) => <button key={v} className={view === v ? 'on' : ''} onClick={() => setView(v)}>{v[0].toUpperCase() + v.slice(1)}</button>)}
          <button onClick={() => setAnchor(startOfDay(new Date()))}>Today</button></div>
      </div>
      <div className="sch-filters">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search client or style" />
        <select value={service} onChange={(e) => setService(e.target.value)}><option value="">Service</option>{services.map((s) => <option key={s}>{s}</option>)}</select>
        <select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Status</option>{['Booked', 'Paid', 'Completed', 'Cancelled'].map((s) => <option key={s}>{s}</option>)}</select>
      </div>
      {lim && <div className="sch-rules">House rules: up to {lim.capacity} bookings at the same time. Styles over {lim.long_hours} hours: only {lim.long_per_half} in the morning (start before 12:00) and {lim.long_per_half} in the afternoon each day. Everything else can be booked throughout the day.</div>}
      {error && <div className="note err">{error}</div>}

      {view !== 'month' && (
        <div className={'sch-week d' + days.length}>
          {days.map((d) => { const items = on(d); return (
            <div key={+d} className="sch-col">
              <div className={'sch-dayhead' + (sameDay(d, new Date()) ? ' today' : '')}>{d.toLocaleDateString('en-ZA', { weekday: 'short', day: 'numeric' })}</div>
              {lim && <div className="sch-load">Long styles: morning {use(d).long_am}/{lim.long_per_half} · afternoon {use(d).long_pm}/{lim.long_per_half}<br />{use(d).bookings} booked today</div>}
              {items.map(card)}
              {items.length === 0 && <div className="sch-free">Available</div>}
            </div>) })}
        </div>
      )}

      {view === 'month' && (
        <div className="sch-month">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((n) => <div key={n} className="sch-dow">{n}</div>)}
          {days.map((d) => { const items = on(d); const out = d.getMonth() !== anchor.getMonth(); return (
            <div key={+d} className={'sch-cell' + (out ? ' out' : '') + (sameDay(d, new Date()) ? ' today' : '')}>
              <span className="sch-num">{d.getDate()}{lim && use(d).long_am + use(d).long_pm > 0 && <small className="ref"> long {use(d).long_am}/{lim.long_per_half} · {use(d).long_pm}/{lim.long_per_half}</small>}</span>
              {items.slice(0, 3).map(chip)}
              {items.length > 3 && <small className="ref">+{items.length - 3} more</small>}
            </div>) })}
        </div>
      )}
    </div>
  )
}
