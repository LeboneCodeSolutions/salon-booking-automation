import { useEffect, useState } from 'react'
import { supabase } from '../database/supabaseClient'

export default function Attachment({ path, type }) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    let ok = true
    supabase.storage.from('chat-attachments').createSignedUrl(path, 3600)
      .then(({ data }) => { if (ok) setUrl(data?.signedUrl ?? null) })
    return () => { ok = false }
  }, [path])
  if (!url) return <small>Loading attachment…</small>
  const style = { maxWidth: '100%', borderRadius: 8, display: 'block' }
  if (type === 'image') return <img src={url} alt="Attachment" style={style} />
  if (type === 'video') return <video src={url} controls style={style} />
  return <audio src={url} controls style={{ maxWidth: '100%' }} />
}
