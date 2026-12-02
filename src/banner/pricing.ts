import type { Product } from '../types'

/**
 * Fiyat yardımcıları: Türkçe biçimli fiyatı sayıya çevirme ve indirim oranı.
 * "54.999 TL" → 54999, "54.999,90 TL" → 54999.9
 */
export function parsePrice(s: string): number | null {
  const raw = s.replace(/[^\d.,]/g, '')
  if (!raw) return null
  const normalized = raw.includes(',') ? raw.replace(/\./g, '').replace(',', '.') : raw.replace(/\./g, '')
  const n = Number.parseFloat(normalized)
  return Number.isFinite(n) && n > 0 ? n : null
}

/**
 * Ürünün indirim oranı (%). Elle girilmişse o, yoksa eski ve yeni fiyattan
 * hesaplanır. İndirim yoksa null.
 */
export function discountPercent(p: Product): number | null {
  const manual = Number.parseInt((p.discount ?? '').replace(/[^\d]/g, ''), 10)
  if (Number.isFinite(manual) && manual > 0) return Math.min(99, manual)
  const oldP = parsePrice(p.oldPrice ?? '')
  const newP = parsePrice(p.price)
  if (!oldP || !newP || oldP <= newP) return null
  const pct = Math.round(((oldP - newP) / oldP) * 100)
  return pct > 0 ? pct : null
}

/** Ürünlerden herhangi birinde eski fiyat var mı (etiket yüksekliği için) */
export const anyOldPrice = (products: Product[]) => products.some((p) => (p.oldPrice ?? '').trim())
