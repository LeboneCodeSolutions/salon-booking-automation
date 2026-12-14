import { useEffect, useState } from 'react'
import { supabase } from '../database/supabaseClient'

// Calls a Supabase database function (rpc). Optionally repeats every intervalMs.
// reload() fetches again straight away (for example after saving a change).
export function useRpc(fn, args = {}, intervalMs = 0) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)
  const argsKey = JSON.stringify(args)

  useEffect(() => {
    let alive = true
    async function run() {
      const res = await supabase.rpc(fn, JSON.parse(argsKey))
      if (!alive) return
      if (res.error) setError(res.error.message)
      else { setError(''); setData(res.data) }
    }
    run()
    const t = intervalMs ? setInterval(run, intervalMs) : null
    return () => { alive = false; if (t) clearInterval(t) }
  }, [fn, argsKey, intervalMs, tick])

  return { data, error, reload: () => setTick((n) => n + 1) }
}
