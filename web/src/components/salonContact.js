// Nomalanga's WhatsApp number, digits only (used for wa.me links).
// Set VITE_SALON_WHATSAPP to override; the default is the salon's current WhatsApp number (+1 555 181 8211).
export const SALON_WA = (import.meta.env.VITE_SALON_WHATSAPP || '15551818211').replace(/\D/g, '')
export const waLink = (text) => `https://wa.me/${SALON_WA}${text ? '?text=' + encodeURIComponent(text) : ''}`
