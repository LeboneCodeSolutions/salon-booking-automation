import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabaseClient'
import Attachment from './Attachment'
import './chat.css'

const KIND_LABEL = { error: 'Error', booking: 'Booking', cancel: 'Cancelled', handover: 'Needs human' }

export default function Dashboard({ role }) {
  const [convs, setConvs] = useState([])
  const [sel, setSel] = useState(null)
  const [msgs, setMsgs] = useState([])
  const [events, setEvents] = useState([])
  const [toasts, setToasts] = useState([])
  const [reply, setReply] = useState('')
  const [note, setNote] = useState('')
  const [lastSync, setLastSync] = useState(null)
  const selRef = useRef(null)
  const seenEvents = useRef(new Set())
  selRef.current = sel

  // conversations + events: initial load and live updates
  useEffect(() => {
    supabase.from('web_conversations').select('*').order('created_at', { ascending: false })
      .then(({ data }) => { setConvs(data ?? []); if (data?.length) setSel((s) => s ?? data[0].id) })
    supabase.from('web_events').select('*').order('id', { ascending: false }).limit(20)
      .then(({ data }) => { (data ?? []).forEach((x) => seenEvents.current.add(x.id)); setEvents(data ?? []) })

    const ch = supabase.channel('dash')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'web_conversations' }, (p) => {
        if (p.eventType === 'INSERT') setConvs((c) => [p.new, ...c])
        if (p.eventType === 'UPDATE') setConvs((c) => c.map((x) => (x.id === p.new.id ? p.new : x)))
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'web_events' }, (p) => {
        if (seenEvents.current.has(p.new.id)) return
        seenEvents.current.add(p.new.id)
        setEvents((e) => [p.new, ...e].slice(0, 20))
        setToasts((t) => [...t, p.new])
      })
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [])

  // messages of the selected conversation
  useEffect(() => {
    if (!sel) { setMsgs([]); return }
    supabase.from('web_messages').select('*').eq('conversation_id', sel).order('id')
      .then(({ data }) => setMsgs(data ?? []))
    const ch = supabase.channel('thread-' + sel)
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'web_messages', filter: `conversation_id=eq.${sel}` },
        (p) => setMsgs((cur) => (cur.some((x) => x.id === p.new.id) ? cur : [...cur, p.new])))
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [sel])

  // constant 3-second refresh so staff and owner always see the latest chats
  useEffect(() => {
    async function refresh() {
      const [c, e] = await Promise.all([
        supabase.from('web_conversations').select('*').order('created_at', { ascending: false }),
        supabase.from('web_events').select('*').order('id', { ascending: false }).limit(20),
      ])
      if (c.data) setConvs(c.data)
      if (e.data) {
        const fresh = e.data.filter((x) => !seenEvents.current.has(x.id))
        fresh.forEach((x) => seenEvents.current.add(x.id))
        if (fresh.length) setToasts((t) => [...t, ...fresh.reverse()])
        setEvents(e.data)
      }
      if (selRef.current) {
        const m = await supabase.from('web_messages').select('*')
          .eq('conversation_id', selRef.current).order('id')
        if (m.data) setMsgs(m.data)
      }
      setLastSync(new Date())
    }
    const t = setInterval(refresh, 3000)
    return () => clearInterval(t)
  }, [])

  async function toggleBot(c) {
    const { error } = await supabase.from('web_conversations')
      .update({ bot_enabled: !c.bot_enabled }).eq('id', c.id)
    if (error) setNote(error.message)
    else setConvs((all) => all.map((x) => (x.id === c.id ? { ...x, bot_enabled: !c.bot_enabled } : x)))
  }

  async function sendReply(e) {
    e.preventDefault()
    const body = reply.trim()
    if (!body || !sel) return
    setReply(''); setNote('')
    const { data, error } = await supabase.from('web_messages')
      .insert({ conversation_id: sel, sender: 'staff', body }).select().single()
    if (error) setNote(error.message)
    else setMsgs((cur) => (cur.some((x) => x.id === data.id) ? cur : [...cur, data]))
  }

  const needHuman = convs.filter((c) => !c.bot_enabled).length
  const current = convs.find((c) => c.id === sel)

  return (
    <div>
      <div className="toasts">
        {toasts.map((t, i) => (
          <div key={i} className={'toast kind-' + t.kind}>
            <span className={'tag kind-' + t.kind}>{KIND_LABEL[t.kind]}</span>
            <span style={{ flex: 1 }}>{t.message}</span>
            <button className="btn" onClick={() => setToasts((all) => all.filter((_, j) => j !== i))}>Dismiss</button>
          </div>
        ))}
      </div>

      <div className="live-note">● Live · refreshes every 3 s{lastSync ? ` · last update ${lastSync.toLocaleTimeString()}` : ''}</div>
      <div className="kpis">
        <div className="kpi"><span>Chats</span><b>{convs.length}</b></div>
        <div className="kpi"><span>Bot off (human replies)</span><b>{needHuman}</b></div>
        <div className="kpi"><span>Bookings logged</span><b>{events.filter((e) => e.kind === 'booking').length}</b></div>
        <div className="kpi"><span>Errors logged</span><b>{events.filter((e) => e.kind === 'error').length}</b></div>
      </div>

      <div className="dash">
        <div>
          <div className="panel">
            <h3>Chats</h3>
            {convs.length === 0 && <div className="note">No chats yet. Sign in as the customer and send a message.</div>}
            {convs.map((c) => (
              <div key={c.id} className={'row' + (c.id === sel ? ' sel' : '')} onClick={() => setSel(c.id)}>
                <span className="grow">Customer {c.customer_id.slice(0, 6)}</span>
                <span className={'tag ' + (c.bot_enabled ? 'on' : 'off')}>{c.bot_enabled ? 'Bot on' : 'Manual'}</span>
                <button className="btn" onClick={(e) => { e.stopPropagation(); toggleBot(c) }}>
                  {c.bot_enabled ? 'Turn off' : 'Turn on'}
                </button>
              </div>
            ))}
          </div>
          <div className="panel">
            <h3>Activity</h3>
            {events.length === 0 && <div className="note">Nothing yet. Bookings, cancellations, handovers and Make errors show up here.</div>}
            {events.map((e) => (
              <div key={e.id} className="ev">
                <span className={'tag kind-' + e.kind}>{KIND_LABEL[e.kind]}</span>
                <span style={{ flex: 1 }}>{e.message}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <h3>{current ? `Chat with customer ${current.customer_id.slice(0, 6)}` : 'Select a chat'}
            {current && !current.bot_enabled && ' · bot is off, you reply'}</h3>
          <div className="thread">
            {msgs.map((m) => <div key={m.id} className={'bubble ' + m.sender}>{m.attachment_path && <Attachment path={m.attachment_path} type={m.attachment_type} />}{m.body}<small>{m.sender}</small></div>)}
          </div>
          {note && <div className="note err">{note}</div>}
          <form className="composer" onSubmit={sendReply}>
            <input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Reply as the team" maxLength={1000} disabled={!sel} />
            <button className="btn primary" type="submit" disabled={!sel}>Send</button>
          </form>
        </div>
      </div>
    </div>
  )
}
