import { useState } from 'react'
import { supabase } from '../database/supabaseClient'
import { money } from './people'
import { useRpc } from './useRpc'

// Owner only: edit service and hairstyle prices
export default function PricingPage() {
  const { data, error, reload } = useRpc('dash_list_prices')
  const [edit, setEdit] = useState({})   // `${kind}:${id}` -> typed value
  const [note, setNote] = useState('')

  async function save(kind, item) {
    const key = kind + ':' + item.id
    const price = Number(edit[key])
    if (!Number.isFinite(price) || price < 0) { setNote('Enter a price of 0 or more.'); return }
    const { error: err } = await supabase.rpc('dash_set_price', { p_kind: kind, p_id: item.id, p_price: price })
    if (err) { setNote(err.message); return }
    setNote(`Saved ${item.name}: ${money(price)}`)
    setEdit(({ [key]: _gone, ...rest }) => rest)
    reload()
  }

  function table(kind, rows) {
    return (
      <div className="panel"><h3>{kind === 'service' ? 'Services' : 'Hairstyles'}</h3>
        <table className="table"><thead><tr><th>Name</th><th>Price (R)</th><th></th></tr></thead><tbody>
          {(rows ?? []).map((r) => {
            const key = kind + ':' + r.id
            return (
              <tr key={key}><td>{r.name}</td>
                <td><input type="number" min="0" step="10" value={edit[key] ?? r.price_zar ?? ''}
                  onChange={(e) => setEdit({ ...edit, [key]: e.target.value })} /></td>
                <td><button className="btn" disabled={edit[key] === undefined} onClick={() => save(kind, r)}>Save</button></td></tr>
            )
          })}
        </tbody></table></div>
    )
  }

  return (
    <div>
      <h2 className="page-title">Update salon pricing</h2>
      <p className="note">Nomalanga quotes these prices to customers straight away.</p>
      {(error || note) && <div className={'note' + (error ? ' err' : '')}>{error || note}</div>}
      {table('service', data?.services)}
      {table('hairstyle', data?.hairstyles)}
    </div>
  )
}
