import { useEffect, useState } from 'react'
import { FiSearch, FiSend } from 'react-icons/fi'
import { supabase } from '../database/supabaseClient'
import Attachment from '../components/Attachment'
import Avatar from '../components/Avatar'
import { describe, matchesQuery, fmtDateTime } from './people'
import { POLL_MS } from './useDashboardData'

const FILTERS = [['all', 'All'], ['bot', 'Nomalanga on'], ['manual', 'Needs a person']]

// Two-column chat workspace: searchable list with previews on the left, conversation on the right
export default function ChatsPage({ data }) {
  const { convs, people, toggleBot } = data
  const [sel, setSel] = useState(null)
  const [msgs, setMsgs] = useState([])
  const [last, setLast] = useState({})   // conversation id -> latest message
  const [reply, setReply] = useState('')
  const [note, setNote] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')

  const shown = convs.filter((c) => {
    const d = describe(c, people)
    return (filter === 'all' || (filter === 'bot') === c.bot_enabled) && matchesQuery(query, d.name, d.ref, d.phone, c.id)
  }).sort((a, b) => new Date(last[b.id]?.created_at ?? b.created_at) - new Date(last[a.id]?.created_at ?? a.created_at))
  const selId = sel ?? shown[0]?.id ?? null
  const current = convs.find((c) => c.id === selId)
  const who = current ? describe(current, people) : null
  const avatarOf = (c) => people[c.customer_id]?.avatar_path

  // latest message of every chat, for the list previews
  useEffect(() => {
    let alive = true
    async function load() {
      const { data: rows } = await supabase.from('web_messages').select('id, conversation_id, sender, body, created_at, attachment_type').order('id', { ascending: false }).limit(300)
      if (!alive || !rows) return
      const m = {}; rows.forEach((r) => { if (!m[r.conversation_id]) m[r.conversation_id] = r })
      setLast(m)
    }
    load()
    const t = setInterval(load, POLL_MS)
    return () => { alive = false; clearInterval(t) }
  }, [])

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
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'web_messages', filter: `conversation_id=eq.${selId}` }, load)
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

  const preview = (c) => {
    const m = last[c.id]
    if (!m) return 'No messages yet'
    const who = m.sender === 'customer' ? '' : m.sender === 'bot' ? 'Nomalanga: ' : 'Team: '
    return who + (m.body || (m.attachment_type ? 'Attachment' : ''))
  }

  return (
    <div className="chatws">
      <aside className="chatws-list">
        <div className="chatws-search"><FiSearch size={16} />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by customer name or ID" aria-label="Search chats" /></div>
        <div className="chatws-filters">
          {FILTERS.map(([id, label]) => <button key={id} className={filter === id ? 'on' : ''} onClick={() => setFilter(id)}>{label}</button>)}
        </div>
        <div className="chatws-count">Chats · {shown.length}</div>
        <div className="chatws-items">
          {convs.length === 0 && <div className="note">No chats yet. Sign in as the customer and send a message.</div>}
          {convs.length > 0 && shown.length === 0 && <div className="note">No chat matches.</div>}
          {shown.map((c) => {
            const d = describe(c, people)
            return (
              <button key={c.id} className={'chatws-item' + (c.id === selId ? ' sel' : '')} onClick={() => setSel(c.id)}>
                <Avatar path={avatarOf(c)} name={d.name} size={44} />
                <span className="chatws-meta">
                  <span className="chatws-name">{d.name} <small>{d.ref}</small>
                    <span className={'chip ' + (c.bot_enabled ? 'green' : 'amber')}>{c.bot_enabled ? 'Nomalanga' : 'Needs you'}</span></span>
                  <span className="chatws-prev">{preview(c)}</span>
                </span>
              </button>
            )
          })}
        </div>
      </aside>

      <section className="chatws-main">
        {!current && <div className="note">Select a chat.</div>}
        {current && (
          <>
            <header className="chatws-head">
              <Avatar path={avatarOf(current)} name={who.name} size={56} />
              <div className="chatws-title"><b>{who.name}</b>
                <span><span className="chip gray">ID {who.ref}</span>{who.phone && <span className="chip gray">+{who.phone}</span>}
                  <span className="chip gray">Since {fmtDateTime(current.created_at)}</span></span></div>
              <button className={'btn' + (current.bot_enabled ? '' : ' primary')} onClick={() => toggle(current)}>
                {current.bot_enabled ? 'Take over from Nomalanga' : 'Hand back to Nomalanga'}</button>
            </header>
            <div className="thread">
              {msgs.map((m) => (
                <div key={m.id} className={'bubble ' + m.sender + (m.is_notice ? ' notice' : '')}>
                  {m.attachment_path && <Attachment path={m.attachment_path} type={m.attachment_type} />}
                  {m.body}
                  <small>{m.sender === 'bot' ? 'Nomalanga (AI)' : m.sender} · {fmtDateTime(m.created_at)}</small>
                </div>
              ))}
            </div>
            {note && <div className="note err">{note}</div>}
            <form className="chatws-composer" onSubmit={sendReply}>
              <input value={reply} onChange={(e) => setReply(e.target.value)} placeholder={current.bot_enabled ? 'Reply as the team (Nomalanga is still on)' : 'Reply as the team'} maxLength={1000} />
              <button className="btn primary" type="submit" aria-label="Reply"><FiSend size={16} /> Reply</button>
            </form>
          </>
        )}
      </section>
    </div>
  )
}
