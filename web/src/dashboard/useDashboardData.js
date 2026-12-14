import { useEffect, useRef, useState } from 'react'
import { supabase } from '../database/supabaseClient'

export const POLL_MS = 3000   // staff and owner always see fresh data
const TOAST_MS = 8000

// Shared live data for every dashboard page: chats, customer names, notifications and pop-ups.
// Refreshes every 3 seconds and instantly when Supabase Realtime reports a change.
export function useDashboardData() {
  const [convs, setConvs] = useState([])
  const [people, setPeople] = useState({})
  const [events, setEvents] = useState([])
  const [toasts, setToasts] = useState([])
  const [lastSync, setLastSync] = useState(null)
  const [error, setError] = useState('')
  const seen = useRef(null) // ids of events already shown; null until the first load

  useEffect(() => {
    let alive = true
    async function refresh() {
      const [c, p, e] = await Promise.all([
        supabase.from('web_conversations').select('*').order('created_at', { ascending: false }),
        supabase.from('customer_profiles').select('user_id, full_name, customer_no, phone, phone_verified, avatar_path'),
        supabase.from('web_events').select('*').order('id', { ascending: false }).limit(100),
      ])
      if (!alive) return
      const err = c.error || p.error || e.error
      setError(err ? err.message : '')
      if (c.data) setConvs(c.data)
      if (p.data) setPeople(Object.fromEntries(p.data.map((x) => [x.user_id, x])))
      if (e.data) {
        if (seen.current === null) {
          seen.current = new Set(e.data.map((x) => x.id)) // no pop-ups for old events
        } else {
          const fresh = e.data.filter((x) => !seen.current.has(x.id))
          fresh.forEach((x) => seen.current.add(x.id))
          if (fresh.length) setToasts((t) => [...t, ...fresh.reverse()])
        }
        setEvents(e.data)
      }
      setLastSync(new Date())
    }
    refresh()
    const timer = setInterval(refresh, POLL_MS)
    const ch = supabase.channel('dash')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'web_conversations' }, refresh)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'web_events' }, refresh)
      .subscribe()
    return () => { alive = false; clearInterval(timer); supabase.removeChannel(ch) }
  }, [])

  // pop-ups remove themselves after a few seconds
  useEffect(() => {
    if (toasts.length === 0) return
    const t = setTimeout(() => setToasts((all) => all.slice(1)), TOAST_MS)
    return () => clearTimeout(t)
  }, [toasts])

  async function toggleBot(conv) {
    const { error: err } = await supabase.from('web_conversations')
      .update({ bot_enabled: !conv.bot_enabled }).eq('id', conv.id)
    if (err) return err.message
    setConvs((all) => all.map((x) => (x.id === conv.id ? { ...x, bot_enabled: !conv.bot_enabled } : x)))
    return ''
  }

  const dismissToast = (i) => setToasts((all) => all.filter((_, j) => j !== i))

  return { convs, people, events, toasts, lastSync, error, toggleBot, dismissToast }
}
