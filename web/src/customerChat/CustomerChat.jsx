import { useEffect, useRef, useState } from 'react'
import { FiMic, FiPaperclip, FiSquare } from 'react-icons/fi'
import { FaWhatsapp } from 'react-icons/fa'
import { waLink } from '../components/salonContact'
import { supabase } from '../database/supabaseClient'
import Attachment from '../components/Attachment'
import { FiX } from 'react-icons/fi'
import { HOURS } from '../components/salonHours'
import '../components/chat.css'

const MAX_BYTES = 20 * 1024 * 1024

export default function CustomerChat() {
  const [showHint, setShowHint] = useState(() => { try { return localStorage.getItem('nomalanga-hint-dismissed') !== '1' } catch { return true } })
  const dismissHint = () => { setShowHint(false); try { localStorage.setItem('nomalanga-hint-dismissed', '1') } catch { /* ignore */ } }
  const [conv, setConv] = useState(null)
  const [msgs, setMsgs] = useState([])
  const [text, setText] = useState('')
  const [note, setNote] = useState('')
  const [sending, setSending] = useState(false)
  const [secs, setSecs] = useState(null) // null = connected, number = seconds until next reconnect attempt
  const [showHours, setShowHours] = useState(false)
  const [recording, setRecording] = useState(false)
  const pending = useRef([])
  const secsRef = useRef(null)
  const endRef = useRef(null)
  const fileRef = useRef(null)
  const recRef = useRef(null)
  const chunks = useRef([])

  useEffect(() => { secsRef.current = secs }, [secs])

  // ask the secure relay (Supabase Edge Function) to wake the bot in Make
  async function deliver(payload) {
    try {
      const { error } = await supabase.functions.invoke('chat-relay', { body: { message_id: payload.message_id } })
      return !error
    } catch {
      return false
    }
  }

  // while disconnected: count down 10 seconds, then try again
  useEffect(() => {
    if (secs === null) return
    const t = setTimeout(async () => {
      if (secs > 1) { setSecs(secs - 1); return }
      const left = []
      for (const p of pending.current) { if (!(await deliver(p))) left.push(p) }
      pending.current = left
      if (left.length === 0) setSecs(null)
      else setSecs(10)
    }, 1000)
    return () => clearTimeout(t)
  }, [secs])

  // find (or create) this customer's conversation, then load its messages
  useEffect(() => {
    let cancelled = false
    async function init() {
      const { data: { user } } = await supabase.auth.getUser()
      let { data: c } = await supabase
        .from('web_conversations').select('*').eq('customer_id', user.id).maybeSingle()
      if (!c) {
        const res = await supabase
          .from('web_conversations').insert({ customer_id: user.id }).select().single()
        c = res.data
      }
      if (cancelled || !c) return
      setConv(c)
      const { data: m } = await supabase
        .from('web_messages').select('*').eq('conversation_id', c.id).order('id')
      if (!cancelled) setMsgs(m ?? [])
    }
    init()
    return () => { cancelled = true }
  }, [])

  // listen for new messages (bot and staff replies arrive here live)
  useEffect(() => {
    if (!conv) return
    const ch = supabase
      .channel('chat-' + conv.id)
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'web_messages', filter: `conversation_id=eq.${conv.id}` },
        (p) => setMsgs((cur) => (cur.some((x) => x.id === p.new.id) ? cur : [...cur, p.new])))
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [conv])

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs])

  // one function sends text, an uploaded file, or a recorded voice note
  async function sendMessage({ body = '', file = null, kind = null, ext = 'bin', mime = '' }) {
    if (!conv || sending) return
    if (!body && !file) return
    if (file && file.size > MAX_BYTES) { setNote('That file is over 20 MB.'); return }
    setSending(true); setNote('')
    let attachment_path = null
    if (file) {
      attachment_path = `${conv.id}/${crypto.randomUUID()}.${ext}`
      const up = await supabase.storage.from('chat-attachments')
        .upload(attachment_path, file, { contentType: mime || file.type })
      if (up.error) { setNote('Upload failed: ' + up.error.message); setSending(false); return }
    }
    const { data: saved, error } = await supabase.from('web_messages')
      .insert({ conversation_id: conv.id, sender: 'customer', body, attachment_path, attachment_type: kind })
      .select().single()
    if (error) { setNote('Could not send: ' + error.message); setSending(false); return }
    setMsgs((cur) => (cur.some((x) => x.id === saved.id) ? cur : [...cur, saved]))
    // tell Make a new message arrived; Make writes the bot reply into web_messages
    if (conv.bot_enabled !== false) {
      const payload = { conversation_id: conv.id, message_id: saved.id, body, attachment_path, attachment_type: kind }
      if (secsRef.current !== null) pending.current.push(payload)
      else if (!(await deliver(payload))) { pending.current.push(payload); setSecs(10) }
    }
    setSending(false)
  }

  function sendText(e) {
    e.preventDefault()
    const body = text.trim()
    if (!body) return
    setText('')
    sendMessage({ body })
  }

  function pickFile(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    const kind = f.type.startsWith('image/') ? 'image' : f.type.startsWith('video/') ? 'video' : null
    if (!kind) { setNote('Choose an image or a video.'); return }
    const ext = (f.name.split('.').pop() || 'bin').toLowerCase().slice(0, 5)
    sendMessage({ body: text.trim(), file: f, kind, ext, mime: f.type })
    setText('')
  }

  async function toggleRecording() {
    if (recording) { recRef.current?.stop(); return }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const rec = new MediaRecorder(stream)
      chunks.current = []
      rec.ondataavailable = (e) => chunks.current.push(e.data)
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        const mime = (rec.mimeType || 'audio/webm').split(';')[0]
        const blob = new Blob(chunks.current, { type: mime })
        setRecording(false)
        if (blob.size > 0) sendMessage({ file: blob, kind: 'audio', ext: mime.includes('mp4') ? 'm4a' : 'webm', mime })
      }
      rec.start()
      recRef.current = rec
      setRecording(true)
    } catch {
      setNote('Microphone access was blocked. Allow it in your browser to send voice messages.')
    }
  }

  return (
    <div className="chat">
      <div className="chat-head">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <span>African Hair Salon Studio
            <small>Open Monday to Sunday · test chat, no real customer data</small>
          </span>
          <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <a className="btn btn-whatsapp" href={waLink('Hi Nomalanga')} target="_blank" rel="noopener noreferrer">
              <FaWhatsapp size={16} style={{ verticalAlign: '-3px', marginRight: 6 }} />Chat on WhatsApp
            </a>
            <button className="btn" type="button" onClick={() => setShowHours((v) => !v)}>
              {showHours ? 'Hide hours' : 'Opening hours'}
            </button>
          </span>
        </div>
        {showHours && (
          <table className="hours">
            <tbody>
              {HOURS.map((h) => (
                <tr key={h.day}><td>{h.day}</td><td>{h.open} to {h.close}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="msgs">
        {showHint && (
          <div className="nomalanga-hint"><span>You are chatting with Nomalanga, our AI assistant. A team member can take over at any time.</span>
            <button type="button" onClick={dismissHint} aria-label="Dismiss"><FiX size={14} /></button></div>
        )}
        {msgs.length === 0 && <div className="note">Say hi to start. For example: "Knotless braids on Saturday at 8am". You can also send a photo, a video or a voice message.</div>}
        {msgs.map((m) => (
          <div key={m.id} className={'bubble ' + m.sender + (m.is_notice ? ' notice' : '')}>
            {m.attachment_path && <Attachment path={m.attachment_path} type={m.attachment_type} />}
            {m.body}
            {m.sender === 'staff' && <small>Team</small>}
            {m.sender === 'bot' && <small>Nomalanga (AI)</small>}
          </div>
        ))}
        <div ref={endRef} />
      </div>
      {note && <div className="note err">{note}</div>}
      {recording && <div className="note err">Recording… tap the microphone again to send.</div>}
      <form className="composer" onSubmit={sendText}>
        <input ref={fileRef} type="file" accept="image/*,video/*" hidden onChange={pickFile} />
        <button className="btn" type="button" aria-label="Attach an image or video" onClick={() => fileRef.current?.click()} disabled={sending || recording}><FiPaperclip size={18} /></button>
        <button className="btn" type="button" aria-label={recording ? 'Stop and send voice message' : 'Record a voice message'} onClick={toggleRecording} disabled={sending}>{recording ? <FiSquare size={18} /> : <FiMic size={18} />}</button>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message" maxLength={1000} disabled={recording} />
        <button className="btn primary" type="submit" disabled={sending || recording}>Send</button>
      </form>
    </div>
  )
}
