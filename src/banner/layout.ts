import type { BannerSize, Campaign, Rect, SizeSettings } from '../types'

/**
 * Ürün alanının hesaplanması: laptop görsellerinin, fiyat etiketlerinin ve
 * özellik listelerinin konumları. Önizleme, export ve görsel küçültme aynı
 * hesabı kullanır.
 */

/** Laptop görsel kutusunun en/boy oranı (yükseklik / genişlik) */
export const LAPTOP_RATIO = 0.65

export interface ProductSlot {
  index: number
  img: Rect
  z: number
  /** etiketin alt-orta noktası */
  tag: { x: number; y: number } | null
  features: Rect | null
}

export function settingsFor(c: Campaign, size: BannerSize): SizeSettings {
  return { ...size.defaults, ...c.sizeSettings?.[size.id] }
}

/** Etiketin (rozet + fiyat kutusu) yaklaşık yüksekliği */
export const tagHeight = (f: { badge: number; price: number }) => f.badge * 1.45 + f.price * 1.4

export const featureLines = (c: Campaign) =>
  Math.max(0, ...c.products.map((p) => p.features.filter((f) => f.trim()).slice(0, 3).length))

export function layoutProducts(size: BannerSize, c: Campaign, s: SizeSettings): ProductSlot[] {
  const L = size.products
  const a = L.area
  const n = Math.min(3, c.products.length)
  if (!n) return []
  const tagH = s.showTags ? tagHeight(L.fonts) : 0
  const lines = s.showFeatures ? featureLines(c) : 0
  const featH = lines ? lines * L.fonts.feature * 1.3 + 4 : 0
  const gap = L.gap + s.gap

  // etiket laptopun üstünde ortalanır; tagDrop kadar laptopun üzerine biner
  const tagAbove = Math.max(0, tagH - L.tagDrop - s.tagOffset)
  const tagAt = (img: Rect) =>
    s.showTags ? { x: img.x + img.w / 2, y: img.y + L.tagDrop + s.tagOffset } : null

  if (L.arrange === 'col') {
    // özellik listesi laptopun 3px altında başlar
    const featBlock = featH ? featH + 3 : 0
    let w = L.laptopW
    let h = w * LAPTOP_RATIO
    const maxH = (a.h - gap * (n - 1)) / n - featBlock - tagAbove
    if (h > maxH) {
      h = Math.max(10, maxH)
      w = h / LAPTOP_RATIO
    }
    // laptoplar yatayda ortalı, sabit aralıkla dizilir; grup alanda dikey ortalanır
    const itemH = tagAbove + h + featBlock
    const top0 = a.y + (a.h - (itemH * n + gap * (n - 1))) / 2
    return Array.from({ length: n }, (_, i) => {
      const top = top0 + i * (itemH + gap)
      const img = { x: a.x + (a.w - w) / 2, y: top + tagAbove, w, h }
      return {
        index: i,
        img,
        z: 1,
        tag: tagAt(img),
        features: lines ? { x: img.x, y: img.y + h + 3, w, h: featH } : null,
      }
    })
  }

  // row: ortadaki önde ve büyük, yanlar arkada
  const scales = n === 3 ? [L.sideScale, 1, L.sideScale] : Array(n).fill(1)
  // Kullanıcı aralığı eksiye çektikçe açılan genişlik ortadaki laptopa eklenir:
  // toplam genişlik aynı kalır, ortadaki orantılı büyür.
  // Büyüme alanın yüksekliğiyle sınırlı; alçak banner'larda grup küçülmesin.
  const maxMainW = (a.h - featH - tagAbove) / LAPTOP_RATIO
  const boost = n === 3 ? Math.min(Math.max(0, -s.gap) * 2, Math.max(0, maxMainW - L.laptopW)) : 0
  const base = scales.map((k, i) => L.laptopW * k + (i === 1 ? boost : 0))
  const sum = base.reduce((t, w) => t + w, 0)
  const mainW = Math.max(...base)
  const fitW = (a.w - gap * (n - 1)) / sum
  const fitH = (a.h - featH - tagAbove) / (mainW * LAPTOP_RATIO)
  const f = Math.max(0.1, Math.min(1, fitW, fitH))
  const ws = base.map((w) => w * f)
  const total = sum * f + gap * (n - 1)
  // etiket + laptop + özellikler bloğu alanda dikey ortalanır
  const content = tagAbove + mainW * f * LAPTOP_RATIO + featH
  const bottom = a.y + (a.h + content) / 2 - featH
  let x = a.x + (a.w - total) / 2
  const mid = (n - 1) / 2

  return ws.map((w, i) => {
    const h = w * LAPTOP_RATIO
    // arkadaki laptoplar biraz yukarıda durur (derinlik hissi)
    const lift = (1 - scales[i]) * h * 0.25
    const img = { x, y: bottom - h - lift, w, h }
    const overlap = Math.min(0, gap)
    const slot: ProductSlot = {
      index: i,
      img,
      z: 10 - Math.round(Math.abs(i - mid) * 2) + (n === 2 ? i : 0),
      tag: tagAt(img),
      features: lines ? { x: x - overlap / 2, y: bottom + 3, w: w + overlap, h: featH } : null,
    }
    x += w + gap
    return slot
  })
}
