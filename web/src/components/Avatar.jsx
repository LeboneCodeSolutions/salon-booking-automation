import { supabase } from '../database/supabaseClient'

// Profile picture, or the first letter of the name when there is none
export default function Avatar({ path, name = '?', size = 40 }) {
  const url = path ? supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl : null
  const box = { width: size, height: size, fontSize: size * 0.4 }
  return url
    ? <img className="avatar" src={url} alt="" style={{ ...box, objectFit: 'cover' }} />
    : <span className="avatar" style={box}>{name.slice(0, 1).toUpperCase()}</span>
}
