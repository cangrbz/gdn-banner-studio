import type { Rect, SizeSettings } from '../types'
import type { ProductSlot } from './layout'

/**
 * Ek rozetin (dışarıdan yüklenen sticker) otomatik yerleşimi.
 *
 * Rozet laptopların üstüne binebilir; tercih öndeki laptopun sağ üst köşesidir. Fiyat
 * etiketleri, kampanya rozetleri, metinler, logo, buton ve partner logoları engel sayılır:
 * aday konumlar sırayla denenir, hiçbiri sığmazsa rozet biraz küçültülüp tekrar denenir.
 * Kullanıcının boyut ve konum ayarı bulunan yerin üstüne uygulanır (rozet merkezinden büyür).
 */

/** rozetin en uzun kenarının, öndeki laptop genişliğine ve banner'ın kısa kenarına oranı */
const BASE_OF_LAPTOP = 0.42
const BASE_OF_BANNER = 0.3
/** sığmazsa denenen küçültmeler */
const SHRINK = [1, 0.88, 0.76, 0.64, 0.54]

/** dikey yayılan yerleşimde ek rozetin boyutu: banner'ın kısa kenarına göre, kullanıcı ölçeğiyle */
const FLOW_OF_BANNER = 0.3
export function flowStickerSize(W: number, H: number, aspect: number, s: SizeSettings): { w: number; h: number } {
  const d = Math.min(W, H) * FLOW_OF_BANNER * (s.stickerSize / 100)
  return aspect >= 1 ? { w: d, h: d / aspect } : { w: d * aspect, h: d }
}

export function stickerRect(
  W: number,
  H: number,
  slots: ProductSlot[],
  obstacles: Rect[],
  aspect: number,
  s: SizeSettings,
): Rect | null {
  if (!slots.length) return null
  const byFront = [...slots].sort((a, b) => b.z - a.z || b.index - a.index)
  const main = byFront[0].img
  const d0 = Math.min(main.w * BASE_OF_LAPTOP, Math.min(W, H) * BASE_OF_BANNER)
  const dims = (d: number) => (aspect >= 1 ? { w: d, h: d / aspect } : { w: d * aspect, h: d })
  const pad = Math.max(2, Math.min(W, H) * 0.012)
  const edge = Math.max(2, Math.min(W, H) * 0.02)

  // aday merkezler (laptop kutusuna göre); önce öndeki laptop, sonra diğerleri
  const candidates = (img: Rect, w: number, h: number) => [
    // sağ üst köşe (köşeye biner)
    { x: img.x + img.w - w * 0.3, y: img.y + h * 0.2 },
    // sağ kenarın biraz dışında, üst yarıda
    { x: img.x + img.w + w * 0.15, y: img.y + img.h * 0.3 },
    // ekranın sağ yarısı
    { x: img.x + img.w * 0.72, y: img.y + img.h * 0.42 },
    // sol üst köşe
    { x: img.x + w * 0.3, y: img.y + h * 0.2 },
    // sağ alt köşe
    { x: img.x + img.w - w * 0.3, y: img.y + img.h - h * 0.35 },
    // sol alt köşe
    { x: img.x + w * 0.3, y: img.y + img.h - h * 0.35 },
  ]
  const search = (blocks: Rect[]): Rect | null => {
    const hits = (r: Rect) =>
      r.x < edge ||
      r.y < edge ||
      r.x + r.w > W - edge ||
      r.y + r.h > H - edge ||
      blocks.some((o) => r.x < o.x + o.w + pad && r.x + r.w > o.x - pad && r.y < o.y + o.h + pad && r.y + r.h > o.y - pad)
    for (const k of SHRINK) {
      const { w, h } = dims(d0 * k)
      for (const sl of byFront) {
        for (const c of candidates(sl.img, w, h)) {
          const r = { x: c.x - w / 2, y: c.y - h / 2, w, h }
          if (!hits(r)) return r
        }
      }
    }
    return null
  }
  let found = search(obstacles)
  if (!found) {
    // hiçbir yere sığmadı: en küçük boyutla öndeki laptopun sağ üst köşesi
    const { w, h } = dims(d0 * SHRINK[SHRINK.length - 1])
    const c = candidates(main, w, h)[0]
    found = { x: c.x - w / 2, y: c.y - h / 2, w, h }
  }

  // kullanıcı ayarı: merkezinden büyüt / küçült, kaydır
  // banner'dan taşmayacak kadar (kısa kenarın %90'ı)
  const k = Math.min(s.stickerSize / 100, (Math.min(W, H) * 0.9) / Math.max(found.w, found.h))
  const cx = found.x + found.w / 2 + s.stickerX
  const cy = found.y + found.h / 2 + s.stickerY
  const w = found.w * k
  const h = found.h * k
  return { x: cx - w / 2, y: cy - h / 2, w, h }
}

/** iki kutu (pad payıyla) çakışıyor mu */
const overlaps = (a: Rect, b: Rect, pad: number) =>
  a.x < b.x + b.w + pad && a.x + a.w > b.x - pad && a.y < b.y + b.h + pad && a.y + a.h > b.y - pad

/**
 * Kampanya rozetleri grubu, üstüne gelen ek rozete ya da (büyütülen / kaydırılan) laptoplara
 * yer açar: aynı sütunda aşağı / yukarı, sonra aynı satırda yana, en az kaydırmayla ve uzağa
 * sıçramadan kayar; yakınında yer yoksa küçülerek tekrar dener. Yer değiştiren grup bulunduğu
 * satırdaki boş aralıkta yatayda ortalanır. Fiyat etiketleri, metin, logo, buton, partner logoları ve
 * banner kenarları da engeldir. Çakışma yoksa rozet yerinde kalır.
 */
export function promoAvoiding(promo: Rect, sticker: Rect | null, products: Rect[], obstacles: Rect[], W: number, H: number): Rect {
  const pad = Math.max(2, Math.min(W, H) * 0.012)
  // laptop kutuları görselin şeffaf kenarlarını da içerir: rozet onlara değebilir, binmemeli
  // birkaç piksellik değme (varsayılan yerleşimlerde olabiliyor) sayılmaz
  const tol = 4
  const hit = (r: Rect, p = pad) => (sticker && overlaps(r, sticker, p)) || products.some((b) => overlaps(r, b, -tol))
  if (!hit(promo, pad * 0.5)) return promo
  const edge = Math.max(2, Math.min(W, H) * 0.02)
  const free = (r: Rect) =>
    r.x >= edge && r.y >= edge && r.x + r.w <= W - edge && r.y + r.h <= H - edge && !hit(r) && !obstacles.some((o) => overlaps(r, o, pad))
  const cx = promo.x + promo.w / 2
  const cy = promo.y + promo.h / 2
  // merkezden en az kayan boş yer: önce dikeyde (aynı sütun), sonra yatayda (aynı satır).
  // Rozet uzağa sıçramaz: kendi boyunun / eninin bir katından fazla kayacaksa küçülmeyi dener.
  const nearest = (k: number, axis: 'y' | 'x'): Rect | null => {
    const w = promo.w * k
    const h = promo.h * k
    const step = Math.max(2, Math.min(w, h) / 6)
    const span = axis === 'y' ? promo.h * 1.2 : promo.w * 0.6
    for (let d = 0; d <= span; d += step) {
      for (const sign of d ? [1, -1] : [1]) {
        const r =
          axis === 'y'
            ? { x: cx - w / 2, y: cy - h / 2 + sign * d, w, h }
            : { x: cx - w / 2 + sign * d, y: cy - h / 2, w, h }
        if (free(r)) return r
      }
    }
    return null
  }
  // yer değiştiren grup, bulunduğu satırdaki boş aralıkta (soldaki ve sağdaki engel / banner
  // kenarı arasında) yatayda ortalanır: ürüne ya da kenara dayalı kalmaz
  const centered = (r: Rect): Rect => {
    const mid = r.x + r.w / 2
    let left = edge
    let right = W - edge
    for (const b of [...(sticker ? [sticker] : []), ...products, ...obstacles]) {
      if (b.y >= r.y + r.h || b.y + b.h <= r.y) continue
      if (b.x + b.w <= mid) left = Math.max(left, b.x + b.w + pad)
      else if (b.x >= mid) right = Math.min(right, b.x - pad)
    }
    if (right - left < r.w) return r
    const c = { ...r, x: (left + right - r.w) / 2 }
    return free(c) ? c : r
  }
  for (const k of [1, 0.92, 0.84, 0.76, 0.68, 0.6, 0.52, 0.44, 0.36]) {
    for (const axis of ['y', 'x'] as const) {
      const r = nearest(k, axis)
      if (r) return centered(r)
    }
  }
  // hiçbir yere sığmadı: yerinde en küçük boyutta
  const w = promo.w * 0.36
  const h = promo.h * 0.36
  return centered({ x: cx - w / 2, y: cy - h / 2, w, h })
}
