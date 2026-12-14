import { useEffect, useState } from 'react'
import { supabase } from '../database/supabaseClient'

// Counts messages that arrived since the person last had the chat open.
// scope: a conversation id (customer side) or null (staff: every conversation).
// fromSenders: which senders count as "new for me". active: true while the chat page is open.
export function useUnread({ key, scope, fromSenders, active }) {
  const storeKey = 'chat-seen-' + key
  const read = () => { try { return Number(localStorage.getItem(storeKey) || 0) } catch { return 0 } }
  const [count, setCount] = useState(0)

  useEffect(() => {
    let alive = true
    async function check() {
      let q = supabase.from('web_messages').select('id', { count: 'exact' }).in('sender', fromSenders).order('id', { ascending: false }).limit(1)
      if (scope) q = q.eq('conversation_id', scope)
      const { data, count: n } = await q
      if (!alive || !data) return
      const newest = data[0]?.id ?? 0
      let first = false
      try { first = localStorage.getItem(storeKey) === null } catch { /* ignore */ }
      if (active || first) {   // first visit on this device: start counting from now                         
        try { localStorage.setItem(storeKey, String(newest)) } catch { /* ignore */ }
        setCount(0); return
      }
      let u = supabase.from('web_messages').select('id', { count: 'exact', head: true }).in('sender', fromSenders).gt('id', read())
      if (scope) u = u.eq('conversation_id', scope)
      const res = await u
      if (alive) setCount(res.count ?? (n ? 0 : 0))
    }
    check()
    const t = setInterval(check, 4000)
    return () => { alive = false; clearInterval(t) }
  }, [storeKey, scope, active, fromSenders.join(',')])  // eslint-disable-line react-hooks/exhaustive-deps

  return count
}
