import { useEffect, useState } from 'react'
import { supabase } from '../database/supabaseClient'
import Attachment from '../components/Attachment'
import { describe, matchesQuery } from './people'
import { POLL_MS } from './useDashboardData'

// Chat list (with search by customer name or ID) and the open conversation
export default function ChatsPage({ data }) {
  const { convs, people, toggleBot } = data
  const [sel, setSel] = useState(null)
  const [msgs, setMsgs] = useState([])
  const [reply, setReply] = useState('')
  const [note, setNote] = useState('')
  const [query, setQuery] = useState('')

  const shown = convs.filter((c) => {
    const d = describe(c, people)
    return matchesQuery(query, d.name, d.ref, d.phone, c.id)
  })
  const selId = sel ?? shown[0]?.id ?? null   // open the first chat until one is picked
  const current = convs.find((c) => c.id === selId)
  const who = current ? describe(current, people) : null

  // messages of the open chat: live updates plus the 3-second refresh
  useEffect(() => {
    if (!selId) return
    let alive = true
    async function load() {
      const { data: m } = await supabase.from('web_messages').select('*').eq('conversation_id', selId).order('id')
      if (alive && m) setMsgs(m)
    }
    load()
    const timer = setInterval(load, POLL_MS)
    const ch = supabase.channel('thread-' + selId)
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'web_messages', filter: `conversation_id=eq.${selId}` }, load)
      .subscribe()
    return () => { alive = false; clearInterval(timer); supabase.removeChannel(ch) }
  }, [selId])

  async function sendReply(e) {
    e.preventDefault()
    const body = reply.trim()
    if (!body || !selId) return
    setReply(''); setNote('')
    const { data: saved, error } = await supabase.from('web_messages')
      .insert({ conversation_id: selId, sender: 'staff', body }).select().single()
    if (error) setNote(error.message)
    else setMsgs((cur) => (cur.some((x) => x.id === saved.id) ? cur : [...cur, saved]))
  }

  async function toggle(c) { setNote(await toggleBot(c)) }

  return (
    <div className="dash">
      <div className="panel">
        <h3>Chats ({shown.length})</h3>
        <div className="search">
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by customer name or ID" aria-label="Search chats" />
        </div>
        {convs.length === 0 && <div className="note">No chats yet. Sign in as the customer and send a message.</div>}
        {convs.length > 0 && shown.length === 0 && <div className="note">No chat matches "{query}".</div>}
        {shown.map((c) => {
          const d = describe(c, people)
          return (
            <div key={c.id} className={'row' + (c.id === selId ? ' sel' : '')} onClick={() => setSel(c.id)}>
              <span className="grow">{d.name}<small className="ref"> · {d.ref}</small></span>
              <span className={'tag ' + (c.bot_enabled ? 'on' : 'off')}>{c.bot_enabled ? 'Bot on' : 'Manual'}</span>
              <button className="btn" onClick={(e) => { e.stopPropagation(); toggle(c) }}>
                {c.bot_enabled ? 'Turn off' : 'Turn on'}
              </button>
            </div>
          )
        })}
      </div>

      <div className="panel">
        <h3>
          {who ? <>Chat with {who.name} <small className="ref">· ID {who.ref}{who.phone ? ` · +${who.phone}` : ''}</small></> : 'Select a chat'}
          {current && !current.bot_enabled && ' · Nomalanga is off, you reply'}
        </h3>
        <div className="thread">
          {msgs.map((m) => (
            <div key={m.id} className={'bubble ' + m.sender + (m.is_notice ? ' notice' : '')}>
              {m.attachment_path && <Attachment path={m.attachment_path} type={m.attachment_type} />}
              {m.body}
              <small>{m.sender === 'bot' ? 'Nomalanga (AI)' : m.sender}</small>
            </div>
          ))}
        </div>
        {note && <div className="note err">{note}</div>}
        <form className="composer" onSubmit={sendReply}>
          <input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Reply as the team" maxLength={1000} disabled={!selId} />
          <button className="btn primary" type="submit" disabled={!selId}>Send</button>
        </form>
      </div>
    </div>
  )
}
