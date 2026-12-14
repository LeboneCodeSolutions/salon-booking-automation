// Helpers for showing a customer as "Name · C-0001" and for searching the chat list

export const pad = (n) => String(n).padStart(4, '0')

// conv = a web_conversations row, people = { [user_id]: customer_profiles row }
export function describe(conv, people) {
  const p = people[conv.customer_id]
  return {
    name: p?.full_name || 'Customer',
    ref: p?.customer_no ? 'C-' + pad(p.customer_no) : conv.customer_id.slice(0, 6),
    phone: p?.phone_verified ? p.phone : null,
  }
}

// true when any field contains the search text (case-insensitive); empty search matches everything
export function matchesQuery(query, ...fields) {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return fields.some((f) => String(f ?? '').toLowerCase().includes(q))
}

export const fmtDateTime = (iso) =>
  new Date(iso).toLocaleString('en-ZA', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export const money = (n) => (n == null ? '-' : 'R' + Number(n).toLocaleString('en-ZA'))
