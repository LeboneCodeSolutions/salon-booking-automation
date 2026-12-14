import { useState } from 'react'
import { FiArrowDownRight, FiArrowUpRight, FiClock, FiMinus, FiPlus } from 'react-icons/fi'
import { supabase } from '../database/supabaseClient'
import { fmtDateTime, money } from './people'
import { useRpc } from './useRpc'

// Percent change from `from` to `to`; null when it cannot be worked out
const change = (from, to) => (from == null || Number(from) === 0 || to == null ? null : ((Number(to) - Number(from)) / Number(from)) * 100)

// 420 minutes -> "7 hours", 90 -> "1 h 30 min"
const hours = (m) => { const h = Math.floor(m / 60), r = m % 60
  return h === 0 ? `${r} min` : r === 0 ? `${h} ${h === 1 ? 'hour' : 'hours'}` : `${h} h ${r} min` }

function Badge({ pct, label }) {
  if (pct == null) return <span className="pct none">{label ?? 'No previous price'}</span>
  if (Math.abs(pct) < 0.05) return <span className="pct flat"><FiMinus size={14} /> No change</span>
  const up = pct > 0
  return <span className={'pct ' + (up ? 'good' : 'bad')}>{up ? <FiArrowUpRight size={14} /> : <FiArrowDownRight size={14} />}
    {up ? '+' : ''}{pct.toFixed(1)}%</span>
}

// Owner only: one card per hairstyle with the current price, the previous price and the effect of a new price
export default function PricingPage() {
  const { data, error, reload } = useRpc('dash_list_prices')
  const [edit, setEdit] = useState({})
  const [note, setNote] = useState('')
  const [adding, setAdding] = useState(false)
  const [nu, setNu] = useState({ name: '', price: '', hours: '', description: '' })

  async function addStyle(e) {
    e.preventDefault()
    const { error: err } = await supabase.rpc('dash_add_hairstyle', {
      p_name: nu.name, p_price: Number(nu.price), p_hours: Number(nu.hours), p_description: nu.description || null })
    if (err) { setNote(err.message); return }
    setNote(`${nu.name.trim()} added at ${money(Number(nu.price))}. Nomalanga can book it now.`)
    setNu({ name: '', price: '', hours: '', description: '' }); setAdding(false); reload()
  }

  async function save(kind, item) {
    const key = kind + ':' + item.id
    const price = Number(edit[key])
    if (edit[key] === '' || !Number.isFinite(price) || price < 0) { setNote('Enter a price of 0 or more.'); return }
    const { error: err } = await supabase.rpc('dash_set_price', { p_kind: kind, p_id: item.id, p_price: price })
    if (err) { setNote(err.message); return }
    setNote(`${item.name} is now ${money(price)}.`)
    setEdit(({ [key]: _gone, ...rest }) => rest)
    reload()
  }

  const cards = (kind, rows) => (
    <div className="price-grid">
      {(rows ?? []).map((r) => {
        const key = kind + ':' + r.id
        const typed = edit[key]
        const draft = typed !== undefined && typed !== '' ? Number(typed) : null
        return (
          <div key={key} className="price-card">
            <div className="price-top"><b>{r.name}</b></div>
            {r.duration_minutes > 0 && <div className="price-time"><FiClock size={12} /> Estimated time: {hours(r.duration_minutes)}</div>}
            <div className="price-now">{money(r.price_zar)}</div>
            <div className="price-prev">
              <span>Previous: {r.previous_price != null ? money(r.previous_price) : '-'}</span>
              <Badge pct={change(r.previous_price, r.price_zar)} />
            </div>
            {r.changed_at && <small className="ref">Changed {fmtDateTime(r.changed_at)}</small>}
            <div className="price-edit">
              <input type="number" min="0" step="10" placeholder="New price" value={typed ?? ''} onChange={(e) => setEdit({ ...edit, [key]: e.target.value })} />
              <button className="btn primary" disabled={draft == null || draft === Number(r.price_zar)} onClick={() => save(kind, r)}>Update</button>
            </div>
            {draft != null && draft !== Number(r.price_zar) && (
              <div className="price-preview">New price vs now: <Badge pct={change(r.price_zar, draft)} label="-" /></div>
            )}
          </div>
        )
      })}
    </div>
  )

  return (
    <div>
      <h2 className="page-title">Update salon pricing</h2>
      <p className="note">Green means the price went up, red means it went down. Nomalanga quotes the new price straight away.</p>
      {(error || note) && <div className={'note' + (error ? ' err' : '')}>{error || note}</div>}
      <div className="price-head">
        <h3 className="section-title">Hairstyles</h3>
        <button className="btn primary" onClick={() => setAdding(!adding)}><FiPlus style={{ verticalAlign: '-2px', marginRight: 6 }} />{adding ? 'Close' : 'Add hairstyle'}</button>
      </div>
      {adding && (
        <form className="panel price-add" onSubmit={addStyle}>
          <input required maxLength={80} placeholder="Hairstyle name, e.g. Knotless braids" value={nu.name} onChange={(e) => setNu({ ...nu, name: e.target.value })} />
          <input required type="number" min="0" step="10" placeholder="Price (R)" value={nu.price} onChange={(e) => setNu({ ...nu, price: e.target.value })} />
          <input required type="number" min="0.5" max="12" step="0.5" placeholder="Estimated time (hours)" value={nu.hours} onChange={(e) => setNu({ ...nu, hours: e.target.value })} />
          <input placeholder="Short description (optional)" value={nu.description} onChange={(e) => setNu({ ...nu, description: e.target.value })} />
          <button className="btn primary" type="submit">Save hairstyle</button>
        </form>
      )}
      {cards('hairstyle', data?.hairstyles)}
    </div>
  )
}
