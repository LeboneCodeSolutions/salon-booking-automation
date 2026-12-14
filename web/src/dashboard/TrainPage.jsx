import { useEffect, useState } from 'react'
import { FiPlus, FiX } from 'react-icons/fi'
import { supabase } from '../database/supabaseClient'
import { useRpc } from './useRpc'

const TONES = ['Warm, friendly and professional. Short and sweet.', 'Playful and cheerful, with a little humour.', 'Calm, polished and formal.', 'Casual and chatty, like a friend.']
const EMPTY = { name: '', age: '', culture: '', role: '', tone: '', languages: '', greeting: '', quotes: [] }

// Owner only: give Nomalanga an identity and a way of speaking. The answers are turned into her instructions.
export default function TrainPage() {
  const { data, error } = useRpc('dash_get_agent_profile')
  const [p, setP] = useState(EMPTY)
  const [rules, setRules] = useState('')
  const [quote, setQuote] = useState('')
  const [note, setNote] = useState('')
  useEffect(() => {
    if (data) { const { rules: r, ...rest } = data; setP({ ...EMPTY, ...rest }); setRules(r ?? '') }
  }, [data])

  const set = (k) => (e) => setP({ ...p, [k]: e.target.value })
  function addQuote() {
    const q = quote.trim(); if (!q) return
    setP({ ...p, quotes: [...p.quotes, q] }); setQuote('')
  }
  async function save(e) {
    e.preventDefault()
    const { error: err } = await supabase.rpc('dash_set_agent_profile', { p_data: p, p_rules: rules })
    setNote(err ? err.message : `Saved. ${p.name} uses this from her next reply.`)
  }

  return (
    <form className="train-page" onSubmit={save}>
      <h2 className="page-title">Train {p.name || 'Nomalanga'}</h2>
      <p className="note">Describe who she is in plain words. She stays an AI assistant, and she tells customers so if they sincerely ask.</p>
      {(error || note) && <div className={'note' + (error ? ' err' : '')}>{error || note}</div>}

      <div className="two">
        <div className="panel pad"><h3>Who she is</h3>
          <label>Name<input value={p.name} onChange={set('name')} maxLength={60} required /></label>
          <label>Age<input value={p.age} onChange={set('age')} maxLength={20} placeholder="e.g. 28" /></label>
          <label>Culture and identity<textarea rows="3" value={p.culture} onChange={set('culture')} maxLength={500} placeholder="e.g. Proudly South African, with Zulu and Xhosa roots" /></label>
          <label>Job role<textarea rows="2" value={p.role} onChange={set('role')} maxLength={500} placeholder="e.g. Salon assistant and booking coordinator" /></label>
        </div>
        <div className="panel pad"><h3>How she talks</h3>
          <label>Tone<select value={TONES.includes(p.tone) ? p.tone : ''} onChange={(e) => e.target.value && setP({ ...p, tone: e.target.value })}>
            <option value="">Custom (edit below)</option>{TONES.map((t) => <option key={t}>{t}</option>)}</select>
            <textarea rows="2" value={p.tone} onChange={set('tone')} maxLength={500} /></label>
          <label>Languages and style of speech<textarea rows="2" value={p.languages} onChange={set('languages')} maxLength={500} placeholder="e.g. English with light isiZulu greetings" /></label>
          <label>First hello<textarea rows="3" value={p.greeting} onChange={set('greeting')} maxLength={500} /></label>
        </div>
      </div>

      <div className="panel pad"><h3>Her favourite quotes</h3>
        <p className="note">She uses these now and then, never in every message.</p>
        <div className="quotes">
          {p.quotes.map((q, i) => <span key={i} className="quote">{q}<button type="button" aria-label="Remove quote" onClick={() => setP({ ...p, quotes: p.quotes.filter((_, j) => j !== i) })}><FiX size={14} /></button></span>)}
        </div>
        <div className="ev"><input value={quote} onChange={(e) => setQuote(e.target.value)} maxLength={200} placeholder="Add a quote or catchphrase" style={{ flex: 1 }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addQuote() } }} />
          <button type="button" className="btn" onClick={addQuote}><FiPlus size={14} /> Add</button></div>
      </div>

      <details className="panel pad"><summary>Salon rules she follows (advanced)</summary>
        <p className="note">Specialities, hours, lengths and booking rules. Do not put passwords or private customer details here.</p>
        <textarea className="train" rows="10" maxLength={6000} value={rules} onChange={(e) => setRules(e.target.value)} />
        <small className="ref">{rules.length}/6000</small>
      </details>

      <button className="btn primary save-agent" type="submit">Save {p.name || 'Nomalanga'}</button>
    </form>
  )
}
