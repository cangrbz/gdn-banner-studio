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
  logoLayout: 'auto',
}

/** GDN'de (970×250 hariç) Windows logosu tek başına açıkken biraz daha küçük */
const GDN_SOLO_WIN = 0.85

const GDN: BannerSize[] = [
  {
    id: '300x250',
    set: 'GDN',
    width: 300,
    height: 250,
    label: 'Medium Rectangle',
    // kenar payı 10
    logo: { x: 105, y: 10, w: 90, h: 24 },
    logoMode: 'full',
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
    // GDN'de Intel rozeti buton yüksekliğinde (PMAX ile aynı kural)
    partners: { mode: 'cta-row', h: 30, soloK: GDN_SOLO_WIN },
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
    logo: { x: 117, y: 11, w: 102, h: 27 },
    logoMode: 'full',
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
    partners: { mode: 'cta-row', h: 32, soloK: GDN_SOLO_WIN },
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
    // yazı kutuyu dolduracak boyutta (dar banner'da geniş buton + küçük yazı boş görünüyordu)
    cta: { x: 16, y: 546, w: 128, h: 38, font: 13 },
    partners: { mode: 'above-cta', h: 40, soloK: GDN_SOLO_WIN },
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
    logo: { x: 87, y: 20, w: 126, h: 71 },
    logoMode: 'stacked',
    headline: { x: 14, y: 107, w: 272, h: 110, font: 40, align: 'center' },
    sub: { x: 14, y: 187, w: 272, h: 38, font: 14, align: 'center', gap: 8 },
    textFlow: true,
    products: {
      area: { x: 4, y: 210, w: 292, h: 316 },
      arrange: 'row',
      laptopW: 150,
      sideScale: 0.75,
      gap: -41,
      tagDrop: 4,
      fonts: { badge: 7, price: 15.5, feature: 10 },
    },
    cta: { x: 74, y: 532, w: 152, h: 48, font: 14 },
    partners: { mode: 'above-cta', h: 48, soloK: GDN_SOLO_WIN },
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
    // dikey logo kurumsal oranında (ikon yazının ~%45'i genişlikte); yükseklik banner'ın ~%9,5'i
    // (160×600 ve 300×600 ile aynı ağırlıkta)
    logo: { x: 61, y: 26, w: 178, h: 100 },
    logoMode: 'stacked',
    headline: { x: 14, y: 144, w: 272, h: 150, font: 44, align: 'center' },
    sub: { x: 14, y: 232, w: 272, h: 40, font: 15, align: 'center', gap: 10 },
    textFlow: true,
    textGap: 22,
    products: {
      area: { x: 10, y: 272, w: 280, h: 668 },
      arrange: 'col',
      laptopW: 225,
      sideScale: 1,
      gap: 10,
      tagDrop: 12,
      fonts: { badge: 8, price: 20, feature: 12 },
    },
    cta: { x: 52, y: 958, w: 196, h: 66, font: 18 },
    partners: { mode: 'above-cta', h: 66, soloK: GDN_SOLO_WIN },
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
    partners: { mode: 'beside-cta', h: 42 },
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
  // 9:16 boyutlarda (1080×1920) rozetler genişliğe göre daha küçük tutulur

  let y = top
  let logo: BannerSize['logo'] = null
  if (o.logo) {
    const lw = r(W * (tall ? 0.34 : 0.42))
    // dikey logo (9:16) kurumsal oranında: yükseklik ≈ genişliğin %56'sı
    const lh = r(tall ? lw * 0.56 : lw / 3.9)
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

  // 9:16'da buton yüksekliğin ~%6,5'i (kule GDN boyutları gibi); diğerlerinde genişliğe göre
  const ctaH = r(W * (tall ? 0.116 : 0.085))
  const ctaW = r(W * (tall ? 0.56 : 0.44))
  const cta = o.cta ? { x: r((W - ctaW) / 2), y: bottom - ctaH, w: ctaW, h: ctaH, font: r(W * (tall ? 0.046 : 0.034)) } : null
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
    // logo varsa (PMAX): 9:16'da butonun üstünde (tek üründe rozetlerin altında), diğerlerinde logonun karşısında;
    // logo yoksa (SM) sağ alt köşede (story'de güvenli alanın içinde)
    partners: o.logo
      ? o.height / W >= 1.7
        ? { mode: 'above-cta', h: r(o.height * 0.08) } // 300×600'deki gibi: Intel banner yüksekliğinin %8'i
        : { mode: 'cta-row', h: r(W * 0.085) }
      : { mode: 'corner', h: r(W * 0.085), right: m, bottom: (o.safeBottom ?? 0) + m }, // PMAX'teki buton yüksekliği
    single: portrait
      ? { mode: 'stack', laptopW: r(W * 0.7), tagScale: 1.4, promoH: r(W * (o.height / W >= 1.7 ? 0.19 : 0.24)) }
      : { mode: 'side', imgFrac: 0.55, tagScale: 1.5, promoH: r(W * 0.22) },
    defaults: ROW_TAGS,
  }
}

/** Yatay boyutlar: solda logo, başlık, alt metin ve buton; sağda ürünler */
function horizontalSize(o: PngSizeOptions): BannerSize {
  const W = o.width
  const H = o.height
  const m = r(H * 0.08)
  const colW = r(W * 0.43)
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
  const headH = textBottom - y - subH - subGap
  // logo ve buton yoksa (SM) başlık üstte ortalı, ürünler altta tüm genişliğe yayılır
  if (!o.logo && !o.cta) return wideTopSize(o)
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
    // başlık + alt metin, logo ile buton arasında dikey ortalı (alt metin yoksa başlık tek başına)
    textCenter: true,
    products: {
      // ürünler başlık sütununa yakın (büyütülen laptop sağdaki fiyat/rozetlere değmesin)
      area: { x: r(W * 0.44), y: r(m * 0.6), w: r(W * 0.56 - m * 0.6), h: r(H - m * 1.2) },
      arrange: 'row',
      laptopW: r(W * 0.25),
      sideScale: 0.78,
      gap: -r(W * 0.012),
      tagDrop: r(H * 0.012),
      fonts: { badge: r(H * 0.025), price: r(H * 0.05), feature: r(H * 0.028) },
    },
    cta,
    // SM'de (buton yok) köşedeki logolar PMAX'teki buton yüksekliğinde
    partners: o.cta ? { mode: 'cta-row', h: r(H * 0.12) } : { mode: 'corner', h: ctaH, right: m, bottom: m },
    single: { mode: 'side', imgFrac: 0.55, tagScale: 1.4, promoH: r(H * 0.35) },
    defaults: ROW_TAGS,
  }
}

/**
 * Logo ve butonsuz yatay boyut (SM 1200×628): başlık ve alt metin üstte ortalı, ürünler
 * altta tüm genişliğe yayılır; partner logoları sağ alt köşede (ürünler onlara yer bırakır).
 */
function wideTopSize(o: PngSizeOptions): BannerSize {
  const W = o.width
  const H = o.height
  const m = r(H * 0.07)
  const headFont = r(H * 0.1)
  const headH = r(headFont * 1.04 * 2)
  const subFont = r(H * 0.04)
  const subGap = r(H * 0.02)
  const subH = r(subFont * 1.25 * 2)
  const textW = r(W * 0.8)
  const tx = r((W - textW) / 2)
  const partnerH = r(H * 0.12)
  const areaTop = m + headH + subGap + subH + r(H * 0.03)
  // köşedeki logoların yarısından fazlası ürün alanının altında kalır
  const areaBottom = H - m - r(partnerH * 0.6)
  return {
    id: o.id,
    set: o.set,
    width: W,
    height: H,
    label: o.label,
    logo: null,
    logoMode: 'full',
    headline: { x: tx, y: m, w: textW, h: headH, font: headFont, align: 'center' },
    sub: { x: tx, y: m + headH + subGap, w: textW, h: subH, font: subFont, align: 'center', gap: subGap },
    textFlow: true,
    textGap: r(H * 0.04),
    spread: true,
    products: {
      area: { x: r(W * 0.05), y: areaTop, w: r(W * 0.9), h: areaBottom - areaTop },
      arrange: 'row',
      laptopW: r(W * 0.3),
      sideScale: 0.82,
      gap: r(W * 0.01),
      tagDrop: r(H * 0.012),
      fonts: { badge: r(H * 0.025), price: r(H * 0.05), feature: r(H * 0.028) },
    },
    cta: null,
    partners: { mode: 'corner', h: partnerH, right: m, bottom: m },
    single: { mode: 'side', imgFrac: 0.5, tagScale: 1.4, promoH: r(H * 0.3) },
    defaults: ROW_TAGS,
  }
}

const png = (o: PngSizeOptions) => (o.width / o.height > 1.5 ? horizontalSize(o) : verticalSize(o))

/** Fiyat etiketi yazılarını (model, fiyat) verilen oranda küçültür */
const withTagFonts = (size: BannerSize, k: number): BannerSize => ({
  ...size,
  products: { ...size.products, fonts: { ...size.products.fonts, badge: r(size.products.fonts.badge * k), price: r(size.products.fonts.price * k) } },
})

/** Tek ürün yerleşiminin bazı değerlerini değiştirir */
const withSingle = (size: BannerSize, single: Partial<NonNullable<BannerSize['single']>>): BannerSize => ({
  ...size,
  single: size.single && { ...size.single, ...single },
})

/**
 * Sosyal medya: logo ve buton yok. Story'de üstte profil adı / ilerleme çubuğu, altta
 * platformun butonu (bağlantı, affiliate vb.) için boşluk bırakılır: üst ~%13 (250 px),
 * alt %20 (384 px). Kaynaklar Story için 250 px civarı, Meta 9:16 için alt %20–35 öneriyor.
 */
const SM: BannerSize[] = [
  withSingle(
    png({ id: 'sm-1080x1080', set: 'SM', width: 1080, height: 1080, label: 'Kare', logo: false, cta: false }),
    // rozetler açıkken laptop solda, fiyat ve rozetler sağda; rozet yoksa fiyat laptopun üstünde
    { noPromoStack: { laptopW: r(1080 * 0.72), tagScale: 1.3 } },
  ),
  withSingle(
    withTagFonts(png({ id: 'sm-1080x1350', set: 'SM', width: 1080, height: 1350, label: 'Dikey 4:5', logo: false, cta: false }), 0.8),
    // tek üründe rozetler bir tık küçük, laptop daha büyük
    { laptopW: r(1080 * 0.8), promoH: r(1080 * 0.18) },
  ),
  png({ id: 'sm-1080x1920', set: 'SM', width: 1080, height: 1920, label: 'Story', logo: false, cta: false, safeTop: 250, safeBottom: 384 }),
  png({ id: 'sm-1200x628', set: 'SM', width: 1200, height: 628, label: 'Yatay', logo: false, cta: false }),
]

/** Performance Max: logo ve buton var */
const PMAX: BannerSize[] = [
  withSingle(
    png({ id: 'pmax-960x1200', set: 'PMAX', width: 960, height: 1200, label: 'Dikey 4:5', logo: true, cta: true }),
    // tek üründe rozetler ve fiyat etiketi küçük, laptop büyük (SM 1080×1350 gibi)
    { laptopW: r(960 * 0.8), promoH: r(960 * 0.16), tagScale: 1.15 },
  ),
  png({ id: 'pmax-1080x1080', set: 'PMAX', width: 1080, height: 1080, label: 'Kare', logo: true, cta: true }),
  png({ id: 'pmax-1080x1920', set: 'PMAX', width: 1080, height: 1920, label: 'Dikey 9:16', logo: true, cta: true }),
  withSingle(
    png({ id: 'pmax-1200x628', set: 'PMAX', width: 1200, height: 628, label: 'Yatay', logo: true, cta: true }),
    // rozet yoksa fiyat laptopun üstünde, ürün alanında ortalı
    { noPromoStack: { mode: 'over', laptopW: r(1200 * 0.42), tagScale: 1.3 } },
  ),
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
