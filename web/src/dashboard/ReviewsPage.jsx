import { fmtDateTime } from './people'
import { useRpc } from './useRpc'

export const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n)

// Everything customers have written about the salon
export default function ReviewsPage() {
  const { data, error } = useRpc('dash_list_reviews', {}, 10000)
  const rows = data ?? []
  const avg = rows.length ? (rows.reduce((s, r) => s + r.rating, 0) / rows.length).toFixed(1) : '-'
  return (
    <div>
      <h2 className="page-title">Reviews</h2>
      <div className="kpis"><div className="kpi"><span>Average rating</span><b>{avg}</b></div><div className="kpi"><span>Reviews</span><b>{rows.length}</b></div></div>
      {error && <div className="note err">{error}</div>}
      <div className="panel">
        {rows.length === 0 && <div className="note">No reviews yet.</div>}
        {rows.map((r) => (
          <div key={r.id} className="ev"><span title={r.rating + ' out of 5'}>{stars(r.rating)}</span>
            <span style={{ flex: 1 }}>{r.comment}<br /><small className="ref">{r.name} · {r.ref} · {fmtDateTime(r.created_at)}</small></span></div>
        ))}
      </div>
    </div>
  )
}
