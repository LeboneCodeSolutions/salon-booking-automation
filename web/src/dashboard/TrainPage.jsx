import { useEffect, useState } from 'react'
import { supabase } from '../database/supabaseClient'
import { useRpc } from './useRpc'

// Owner only: extra instructions that Nomalanga reads before every reply
export default function TrainPage() {
  const { data, error } = useRpc('dash_get_agent_notes')
  const [text, setText] = useState('')
  const [note, setNote] = useState('')
  useEffect(() => { if (data != null) setText(data) }, [data])

  async function save() {
    const { error: err } = await supabase.rpc('dash_set_agent_notes', { p_text: text })
    setNote(err ? err.message : 'Saved. Nomalanga uses this from her next reply.')
  }

  return (
    <div>
      <h2 className="page-title">Train Nomalanga</h2>
      <p className="note">Write rules in plain words: tone, policies, what to say about deposits or lateness. Do not put passwords or private customer details here.</p>
      {(error || note) && <div className={'note' + (error ? ' err' : '')}>{error || note}</div>}
      <textarea className="train" rows="14" maxLength={6000} value={text} onChange={(e) => setText(e.target.value)} />
      <div><small className="ref">{text.length}/6000</small> <button className="btn primary" onClick={save}>Save instructions</button></div>
    </div>
  )
}
