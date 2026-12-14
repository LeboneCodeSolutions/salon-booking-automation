import { useEffect, useState } from 'react'
import { supabase } from '../database/supabaseClient'

// Salon name and logo that the owner sets under Profile. Refreshes when the owner saves.
export function useBusiness() {
  const [biz, setBiz] = useState({ name: 'African Hair Salon Studio', logoUrl: null })
  useEffect(() => {
    let alive = true
    const load = () => supabase.rpc('get_business').then(({ data }) => {
      if (!alive || !data) return
      setBiz({ name: data.name || 'African Hair Salon Studio',
        logoUrl: data.logo_path ? supabase.storage.from('branding').getPublicUrl(data.logo_path).data.publicUrl : null })
    })
    load()
    window.addEventListener('business-changed', load)
    return () => { alive = false; window.removeEventListener('business-changed', load) }
  }, [])
  return biz
}

export function BrandMark({ biz, size = 34 }) {
  return biz.logoUrl
    ? <img className="logo" src={biz.logoUrl} alt="" style={{ width: size, height: size, objectFit: 'cover' }} />
    : <div className="logo" style={{ width: size, height: size }}>{biz.name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()}</div>
}
