import { useEffect, useState } from 'react'
import { FiCheckCircle, FiX } from 'react-icons/fi'
import { supabase } from '../database/supabaseClient'

// digits only, e.g. 27821234567 (used for the wa.me link)
const SALON_WA = (import.meta.env.VITE_SALON_WHATSAPP || '').replace(/\D/g, '')

export default function PhoneLink({ userId }) {
  const [profile, setProfile] = useState(null)
  const [phone, setPhone] = useState('')
  const [pending, setPending] = useState(null) // { phone, code }
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const HIDE_KEY = 'phonelink-hidden-' + userId
  const [hidden, setHidden] = useState(() => {
    try { return localStorage.getItem(HIDE_KEY) === '1' } catch { return false }
  })
  function hide() {
    setHidden(true)
    try { localStorage.setItem(HIDE_KEY, '1') } catch { /* ignore */ }
  }
  function show() {
    setHidden(false)
    try { localStorage.removeItem(HIDE_KEY) } catch { /* ignore */ }
  }

  async function load() {
    const { data } = await supabase.from('customer_profiles').select('*').eq('user_id', userId).maybeSingle()
    setProfile(data)
  }

  useEffect(() => {
    load()
    // while a link is pending, check every 3 s whether the WhatsApp code arrived
    const t = setInterval(load, 3000)
    return () => clearInterval(t)
  }, [userId])

  async function start(e) {
    e.preventDefault()
    setBusy(true); setMsg('')
    const { data, error } = await supabase.rpc('request_phone_link', { p_phone: phone })
    setBusy(false)
    if (error) return setMsg(error.message)
    setPending(data)
    load()
  }

  async function unlink() {
    await supabase.rpc('unlink_phone')
    setPending(null); setPhone(''); load()
  }

  const verified = profile?.phone_verified
  const code = pending?.code
  const waHref = SALON_WA && code ? `https://wa.me/${SALON_WA}?text=${encodeURIComponent('LINK ' + code)}` : null

  if (verified) {
    return (
      <div className="phone-link ok">
        <FiCheckCircle size={16} style={{ verticalAlign: 'text-bottom' }} /> WhatsApp linked (+{profile.phone}). Chat here or on WhatsApp — it is the same conversation.
        <button className="btn" type="button" onClick={unlink}>Unlink</button>
      </div>
    )
  }

  if (hidden && !code) {
    return (
      <div className="phone-link-mini">
        <button className="btn" type="button" onClick={show}>Link WhatsApp</button>
      </div>
    )
  }

  return (
    <div className="phone-link">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <b>Chat on WhatsApp too</b>
        {!code && <button className="btn" type="button" onClick={hide} aria-label="Remove this message"><FiX size={14} style={{ verticalAlign: 'text-bottom' }} /> Remove</button>}
      </div>
      <p className="hint">You can link your WhatsApp number and chat wherever you prefer: here on the web or on WhatsApp. It is the same conversation, so your bookings and history follow you.</p>
      {!code ? (
        <form onSubmit={start}>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} required
            placeholder="Your WhatsApp number, e.g. 082 000 0000" inputMode="tel" />
          <button className="btn" disabled={busy}>Link</button>
        </form>
      ) : (
        <div>
          <p>To prove this number is yours, send this exact message from WhatsApp
            (+{pending.phone}) to the salon within 15 minutes:</p>
          <p className="code">LINK {code}</p>
          {waHref && <a className="btn" href={waHref} target="_blank" rel="noreferrer">Open WhatsApp</a>}
          <p><small>This page updates by itself once the message arrives.</small></p>
        </div>
      )}
      {msg && <p className="err">{msg}</p>}
    </div>
  )
}
