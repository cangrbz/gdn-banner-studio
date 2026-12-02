import type { BannerSize, SizeSet, SizeSettings } from '../types'

/**
 * GDN set boyutları ve her boyutun yerleşimi.
 *
 * Tüm değerler piksel cinsindendir. Yeni boyut eklemek ya da bir boyutun
 * yerleşimini değiştirmek için sadece bu dosyayı düzenlemek yeterli.
 *
 * Kompozisyon: üstte (ya da solda) logo, başlık ve alt metin; ürün alanında
 * laptoplar ve üzerlerine binen fiyat etiketleri; altta çerçeveli buton.
 *
 * Boşluk kuralı:
 *  - Üst ve alt kenar payı eşit; logo ve buton kenara yapışmaz.
 *  - Logo → başlık → alt metin tek blok gibi sıkı aralıklarla dizilir.
 *  - Kalan alan metin bloğu, ürünler ve buton arasında eşit paylaşılır.
 *    Ürün grubu kendi alanında dikey ortalandığı için alan, metin bloğunun
 *    altından butonun üstüne kadar uzanır.
 */
const ROW_TAGS: SizeSettings = {
  gap: 0,
  tagOffset: 0,
  showTags: true,
  showFeatures: false,
  mainSize: 100,
  sideSize: 100,
  sideY: 0,
  bgScale: 100,
  bgX: 0,
  bgY: 0,
  headLines: 0,
  headFont: 0,
  subLines: 0,
  subFont: 0,
}

const GDN: BannerSize[] = [
  {
    id: '300x250',
    set: 'GDN',
    width: 300,
    height: 250,
    label: 'Medium Rectangle',
    // kenar payı 10
    logo: { x: 125, y: 10, w: 50, h: 24 },
    logoMode: 'icon',
    headline: { x: 10, y: 40, w: 280, h: 34, font: 20, align: 'center' },
    sub: { x: 10, y: 63, w: 280, h: 15, font: 11, align: 'center', gap: 2 },
    textFlow: true,
    products: {
      area: { x: 6, y: 81, w: 288, h: 125 },
      arrange: 'row',
      laptopW: 118,
      sideScale: 0.82,
      gap: -14,
      tagDrop: 4,
      fonts: { badge: 6, price: 13, feature: 8 },
    },
    cta: { x: 98, y: 210, w: 104, h: 30, font: 11 },
    single: { mode: 'side', imgFrac: 0.55, tagScale: 1.6, promoH: 64 },
    defaults: ROW_TAGS,
  },
  {
    id: '336x280',
    set: 'GDN',
    width: 336,
    height: 280,
    label: 'Large Rectangle',
    // kenar payı 11
    logo: { x: 139, y: 11, w: 58, h: 27 },
    logoMode: 'icon',
    headline: { x: 10, y: 44, w: 316, h: 38, font: 22, align: 'center' },
    sub: { x: 10, y: 70, w: 316, h: 16, font: 12, align: 'center', gap: 3 },
    textFlow: true,
    products: {
      area: { x: 6, y: 89, w: 324, h: 144 },
      arrange: 'row',
      laptopW: 132,
      sideScale: 0.82,
      gap: -16,
      tagDrop: 4,
      fonts: { badge: 6.5, price: 14.5, feature: 8.5 },
    },
    cta: { x: 112, y: 237, w: 112, h: 32, font: 11.5 },
    single: { mode: 'side', imgFrac: 0.55, tagScale: 1.6, promoH: 76 },
    defaults: ROW_TAGS,
  },
  {
    id: '160x600',
    set: 'GDN',
    width: 160,
    height: 600,
    label: 'Wide Skyscraper',
    // kenar payı 16
    logo: { x: 25, y: 16, w: 110, h: 56 },
    logoMode: 'stacked',
    headline: { x: 10, y: 84, w: 140, h: 84, font: 26, align: 'center' },
    sub: { x: 10, y: 136, w: 140, h: 32, font: 12, align: 'center', gap: 6 },
    textFlow: true,
    textGap: 12,
    products: {
      area: { x: 0, y: 176, w: 160, h: 360 },
      arrange: 'col',
      laptopW: 128,
      sideScale: 1,
      gap: 16,
      tagDrop: 6,
      fonts: { badge: 5.5, price: 12.5, feature: 8.5 },
    },
    cta: { x: 16, y: 544, w: 128, h: 40, font: 11 },
    single: { mode: 'stack', laptopW: 140, tagScale: 1.3, promoH: 92 },
    defaults: ROW_TAGS,
  },
  {
    id: '300x600',
    set: 'GDN',
    width: 300,
    height: 600,
    label: 'Half Page',
    // kenar payı 20
    logo: { x: 87, y: 20, w: 126, h: 78 },
    logoMode: 'stacked',
    headline: { x: 14, y: 114, w: 272, h: 110, font: 40, align: 'center' },
    sub: { x: 14, y: 194, w: 272, h: 38, font: 14, align: 'center', gap: 8 },
    textFlow: true,
    products: {
      area: { x: 4, y: 217, w: 292, h: 309 },
      arrange: 'row',
      laptopW: 150,
      sideScale: 0.75,
      gap: -41,
      tagDrop: 4,
      fonts: { badge: 7, price: 15.5, feature: 10 },
    },
    cta: { x: 74, y: 532, w: 152, h: 48, font: 14 },
    single: { mode: 'stack', laptopW: 220, tagScale: 1.4, promoH: 80 },
    defaults: { ...ROW_TAGS, showFeatures: true },
  },
  {
    id: '300x1050',
    set: 'GDN',
    width: 300,
    height: 1050,
    label: 'Portrait',
    // kenar payı 26
    logo: { x: 85, y: 26, w: 130, h: 90 },
    logoMode: 'stacked',
    headline: { x: 14, y: 134, w: 272, h: 150, font: 44, align: 'center' },
    sub: { x: 14, y: 222, w: 272, h: 40, font: 15, align: 'center', gap: 10 },
    textFlow: true,
    textGap: 22,
    products: {
      area: { x: 10, y: 262, w: 280, h: 678 },
      arrange: 'col',
      laptopW: 225,
      sideScale: 1,
      gap: 10,
      tagDrop: 12,
      fonts: { badge: 8, price: 20, feature: 12 },
    },
    cta: { x: 52, y: 958, w: 196, h: 66, font: 18 },
    single: { mode: 'stack', laptopW: 266, tagScale: 1.4, promoH: 170 },
    defaults: { ...ROW_TAGS, showFeatures: true },
  },
  {
    id: '320x50',
    set: 'GDN',
    width: 320,
    height: 50,
    label: 'Mobile Banner',
    logo: { x: 5, y: 7, w: 30, h: 36 },
    logoMode: 'icon',
    headline: { x: 41, y: 5, w: 84, h: 40, font: 13, align: 'left' },
    sub: null,
    textFlow: false,
    products: {
      area: { x: 128, y: 2, w: 122, h: 46 },
      arrange: 'row',
      laptopW: 62,
      sideScale: 0.8,
      gap: -8,
      tagDrop: 2,
      fonts: { badge: 4, price: 7, feature: 6 },
    },
    cta: { x: 254, y: 14, w: 61, h: 22, font: 8 },
    single: { mode: 'side', imgFrac: 0.5, tagScale: 1, promoH: 22, defaults: { showTags: true } },
    defaults: { ...ROW_TAGS, showTags: false },
  },
  {
    id: '728x90',
    set: 'GDN',
    width: 728,
    height: 90,
    label: 'Leaderboard',
    // dikeyde her öğe ortalı; logo sadece göz ikonu, başlık hemen yanında
    logo: { x: 12, y: 17, w: 66, h: 56 },
    logoMode: 'icon',
    headline: { x: 90, y: 12, w: 168, h: 66, font: 24, align: 'left' },
    sub: null,
    textFlow: false,
    products: {
      area: { x: 268, y: 3, w: 330, h: 84 },
      arrange: 'row',
      laptopW: 96,
      sideScale: 0.82,
      gap: -12,
      tagDrop: 4,
      fonts: { badge: 5, price: 10.5, feature: 7 },
    },
    cta: { x: 606, y: 27, w: 108, h: 36, font: 11.5 },
    single: { mode: 'side', imgFrac: 0.36, tagScale: 1.4, promoH: 66, promoBeside: true },
    defaults: ROW_TAGS,
  },
  {
    id: '970x250',
    set: 'GDN',
    width: 970,
    height: 250,
    label: 'Billboard',
    // sol sütun (logo, başlık, buton) dikeyde ortalı, kenar payı 18
    logo: { x: 26, y: 18, w: 230, h: 56 },
    logoMode: 'full',
    headline: { x: 26, y: 88, w: 380, h: 88, font: 44, align: 'left' },
    sub: null,
    textFlow: false,
    products: {
      area: { x: 420, y: 12, w: 536, h: 226 },
      arrange: 'row',
      laptopW: 230,
      sideScale: 0.74,
      gap: -10,
      tagDrop: 4,
      fonts: { badge: 10, price: 22, feature: 11 },
    },
    cta: { x: 26, y: 190, w: 140, h: 42, font: 13 },
    single: { mode: 'side', imgFrac: 0.5, tagScale: 1.4, promoH: 120 },
    defaults: ROW_TAGS,
  },
]

// ---------- SM ve PMAX (PNG) ----------
//
// Bu boyutlar oranlarına göre iki şablondan üretilir; değerler banner genişliği /
// yüksekliğiyle orantılıdır. Tek bir boyutu elle ayarlamak gerekirse şablonun
// döndürdüğü nesne üzerinde değişiklik yapılabilir.

interface PngSizeOptions {
  id: string
  set: SizeSet
  width: number
  height: number
  label: string
  logo: boolean
  cta: boolean
  /** platformun kendi öğeleri için boş bırakılacak üst / alt alan (ör. story) */
  safeTop?: number
  safeBottom?: number
}

const r = (v: number) => Math.round(v)

/** Kare ve dikey boyutlar: logo → başlık → alt metin → ürünler → buton, alt alta */
function verticalSize(o: PngSizeOptions): BannerSize {
  const W = o.width
  const m = r(W * 0.06)
  const top = (o.safeTop ?? 0) + m
  const bottom = o.height - (o.safeBottom ?? 0) - m
  // güvenli alan çıkarıldıktan sonra içerik alanının oranı
  const tall = (bottom - top + 2 * m) / W >= 1.4
  const portrait = (bottom - top + 2 * m) / W >= 1.15

  let y = top
  let logo: BannerSize['logo'] = null
  if (o.logo) {
    const lw = r(W * (tall ? 0.34 : 0.42))
    const lh = r(tall ? W * 0.24 : lw / 3.9)
    logo = { x: r((W - lw) / 2), y, w: lw, h: lh }
    y += lh + r(W * 0.035)
  }
  const headFont = r(W * (tall ? 0.095 : 0.085))
  const headH = r(headFont * 1.04 * (tall ? 3 : 2))
  const headline = { x: m, y, w: W - 2 * m, h: headH, font: headFont, align: 'center' as const }
  const subFont = r(W * 0.034)
  const subGap = r(W * 0.012)
  const subH = r(subFont * 1.25 * 2)
  const sub = { x: m, y: y + headH + subGap, w: W - 2 * m, h: subH, font: subFont, align: 'center' as const, gap: subGap }

  const ctaH = r(W * 0.085)
  const ctaW = r(W * 0.44)
  const cta = o.cta ? { x: r((W - ctaW) / 2), y: bottom - ctaH, w: ctaW, h: ctaH, font: r(W * 0.034) } : null
  const areaTop = sub.y + subH + r(W * 0.03)
  const areaBottom = cta ? cta.y - r(W * 0.04) : bottom

  return {
    id: o.id,
    set: o.set,
    width: W,
    height: o.height,
    label: o.label,
    logo,
    logoMode: tall ? 'stacked' : 'full',
    headline,
    sub,
    textFlow: true,
    textGap: r(W * 0.03),
    spread: true,
    products: {
      area: { x: r(W * 0.02), y: areaTop, w: r(W * 0.96), h: areaBottom - areaTop },
      arrange: 'row',
      laptopW: r(W * 0.44),
      sideScale: 0.8,
      gap: -r(W * 0.06),
      tagDrop: r(W * 0.012),
      fonts: { badge: r(W * 0.02), price: r(W * 0.045), feature: r(W * 0.024) },
    },
    cta,
    single: portrait
      ? { mode: 'stack', laptopW: r(W * 0.7), tagScale: 1.4, promoH: r(W * 0.24) }
      : { mode: 'side', imgFrac: 0.55, tagScale: 1.5, promoH: r(W * 0.22) },
    defaults: ROW_TAGS,
  }
}

/** Yatay boyutlar: solda logo, başlık, alt metin ve buton; sağda ürünler */
function horizontalSize(o: PngSizeOptions): BannerSize {
  const W = o.width
  const H = o.height
  const m = r(H * 0.08)
  const colW = r(W * 0.38)
  let y = m
  let logo: BannerSize['logo'] = null
  if (o.logo) {
    const lh = r(H * 0.13)
    logo = { x: m, y, w: Math.min(colW, r(lh * 3.9)), h: lh }
    y += lh + r(H * 0.06)
  }
  const ctaH = r(H * 0.12)
  const cta = o.cta ? { x: m, y: H - m - ctaH, w: r(colW * 0.55), h: ctaH, font: r(H * 0.045) } : null
  const textBottom = cta ? cta.y - r(H * 0.06) : H - m
  const subFont = r(H * 0.04)
  const subH = r(subFont * 1.25 * 2)
  const subGap = r(H * 0.03)
  let headH = textBottom - y - subH - subGap
  // logo ve buton yoksa başlık + alt metin bloğu (gerçek yüksekliğiyle) dikeyde ortalanır
  const textCenter = !o.logo && !o.cta
  if (textCenter) {
    headH = r(H * 0.42)
    y = r((H - headH - subGap - subH) / 2)
  }
  return {
    id: o.id,
    set: o.set,
    width: W,
    height: H,
    label: o.label,
    logo,
    logoMode: 'full',
    headline: { x: m, y, w: colW - m, h: headH, font: r(H * 0.11), align: 'left' },
    sub: { x: m, y: y + headH + subGap, w: colW - m, h: subH, font: subFont, align: 'left', gap: subGap },
    textFlow: false,
    textCenter,
    products: {
      area: { x: r(W * 0.42), y: r(m * 0.6), w: r(W * 0.58 - m * 0.6), h: r(H - m * 1.2) },
      arrange: 'row',
      laptopW: r(W * 0.25),
      sideScale: 0.78,
      gap: -r(W * 0.012),
      tagDrop: r(H * 0.012),
      fonts: { badge: r(H * 0.025), price: r(H * 0.05), feature: r(H * 0.028) },
    },
    cta,
    single: { mode: 'side', imgFrac: 0.5, tagScale: 1.4, promoH: r(H * 0.35) },
    defaults: ROW_TAGS,
  }
}

const png = (o: PngSizeOptions) => (o.width / o.height > 1.5 ? horizontalSize(o) : verticalSize(o))

/** Fiyat etiketi yazılarını (model, fiyat) verilen oranda küçültür */
const withTagFonts = (size: BannerSize, k: number): BannerSize => ({
  ...size,
  products: { ...size.products, fonts: { ...size.products.fonts, badge: r(size.products.fonts.badge * k), price: r(size.products.fonts.price * k) } },
})

/**
 * Sosyal medya: logo ve buton yok. Story'de üstte profil adı / ilerleme çubuğu, altta
 * platformun butonu (bağlantı, affiliate vb.) için boşluk bırakılır: üst ~%13 (250 px),
 * alt %20 (384 px). Kaynaklar Story için 250 px civarı, Meta 9:16 için alt %20–35 öneriyor.
 */
const SM: BannerSize[] = [
  png({ id: 'sm-1080x1080', set: 'SM', width: 1080, height: 1080, label: 'Kare', logo: false, cta: false }),
  withTagFonts(png({ id: 'sm-1080x1350', set: 'SM', width: 1080, height: 1350, label: 'Dikey 4:5', logo: false, cta: false }), 0.8),
  png({ id: 'sm-1080x1920', set: 'SM', width: 1080, height: 1920, label: 'Story', logo: false, cta: false, safeTop: 250, safeBottom: 384 }),
  png({ id: 'sm-1200x628', set: 'SM', width: 1200, height: 628, label: 'Yatay', logo: false, cta: false }),
]

/**
 * 300×250'nin düzeni: sadece ikon logo, tek satır başlık, yan yana büyük ve iç içe
 * geçmiş üç laptop, altta buton; tek üründe laptop solda, fiyat ve rozet sağda.
 */
function rectangleStyle(size: BannerSize): BannerSize {
  const W = size.width
  const iw = r(W * 0.14)
  const ih = r(iw / 1.18)
  const logo = size.logo ? { x: r((W - iw) / 2), y: size.logo.y, w: iw, h: ih } : null
  // başlık logonun hemen altında, tek satıra göre sınırlı yükseklik
  const headY = (logo ? logo.y + logo.h : size.headline.y) + r(W * 0.035)
  const headH = r(size.headline.font * 1.04 * 1.1)
  return {
    ...size,
    logo,
    logoMode: 'icon',
    headline: { ...size.headline, y: headY, h: headH },
    products: { ...size.products, laptopW: r(W * 0.5), gap: -r(W * 0.14) },
    single: { mode: 'side', imgFrac: 0.55, tagScale: 1.5, promoH: r(W * 0.24) },
  }
}

/** Performance Max: logo ve buton var */
const PMAX: BannerSize[] = [
  rectangleStyle(png({ id: 'pmax-960x1200', set: 'PMAX', width: 960, height: 1200, label: 'Dikey 4:5', logo: true, cta: true })),
  png({ id: 'pmax-1080x1080', set: 'PMAX', width: 1080, height: 1080, label: 'Kare', logo: true, cta: true }),
  png({ id: 'pmax-1080x1920', set: 'PMAX', width: 1080, height: 1920, label: 'Dikey 9:16', logo: true, cta: true }),
  png({ id: 'pmax-1200x628', set: 'PMAX', width: 1200, height: 628, label: 'Yatay', logo: true, cta: true }),
]

export const SIZES: BannerSize[] = [...GDN, ...SM, ...PMAX]

export const SETS: { id: SizeSet; label: string; hint: string }[] = [
  { id: 'GDN', label: 'GDN', hint: 'HTML5 (ZIP) + PNG' },
  { id: 'SM', label: 'SM', hint: 'Sosyal medya · PNG · logo ve buton yok' },
  { id: 'PMAX', label: 'PMAX', hint: 'Performance Max · PNG' },
]

/** Dosya adlarında kullanılan ebat, ör. "1080x1920" */
export const sizeDims = (s: BannerSize) => `${s.width}x${s.height}`

export const getSize = (id: string) => SIZES.find((s) => s.id === id)!
