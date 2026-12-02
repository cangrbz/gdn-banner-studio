import type { BannerSize, Campaign, Rect, SingleLayout, SizeSettings } from '../types'
import { getPromo } from './promos'
import { layoutText, textW } from './text'
import { anyOldPrice, discountPercent } from './pricing'

/**
 * Ürün alanının hesaplanması: laptop görsellerinin, fiyat etiketlerinin ve
 * özellik listelerinin konumları. Önizleme, export ve görsel küçültme aynı
 * hesabı kullanır.
 */

/** Laptop görsel kutusunun en/boy oranı (yükseklik / genişlik) */
export const LAPTOP_RATIO = 0.65

/** 3 ürünlü yan yana dizilimde arkadaki (1. ve 3.) laptopların etiket ölçeği */
const SIDE_TAG_SCALE = 0.86

export interface ProductSlot {
  index: number
  img: Rect
  z: number
  /** etiketin alt-orta noktası */
  tag: { x: number; y: number } | null
  /** etiket yazı ölçeği (1 = boyutun etiket fontları) */
  tagScale: number
  features: Rect | null
  /** kampanya rozeti (sadece tek ürünlü yerleşimde) */
  promo: Rect | null
}

/** Boyutun varsayılan ayarları; tek üründe `single.defaults` bunların üstüne yazılır */
export function defaultsFor(c: Campaign, size: BannerSize): SizeSettings {
  return c.products.length === 1 && size.single?.defaults ? { ...size.defaults, ...size.single.defaults } : size.defaults
}

export function settingsFor(c: Campaign, size: BannerSize): SizeSettings {
  return { ...defaultsFor(c, size), ...c.sizeSettings?.[size.id] }
}

/** Boyutun ayarları varsayılandan farklı mı */
export function isCustomized(c: Campaign, size: BannerSize): boolean {
  const s = settingsFor(c, size)
  const d = defaultsFor(c, size)
  return (Object.keys(d) as (keyof SizeSettings)[]).some((k) => s[k] !== d[k])
}

/** Model adı rozetinin, boyutun `fonts.badge` değerine göre büyütme oranı */
export const MODEL_SCALE = 1.2
/** Yeşil kutudaki çizili eski fiyatın yazı boyutu (fiyatın oranı olarak) */
export const OLD_PRICE_SCALE = 0.55
/** İndirim kutusundaki "%17" yazısının boyutu (fiyatın oranı olarak) */
export const DISCOUNT_PCT_SCALE = 0.72

/**
 * Etiketin yaklaşık yüksekliği: model rozeti + fiyat kutusu (eski fiyat varsa iki satır).
 * İndirim kutusu fiyat kutusunun yanında olduğu için yüksekliği değiştirmez.
 * @param withOld herhangi bir üründe eski fiyat varsa true (etiketler aynı hizada kalsın)
 */
export const tagHeight = (f: { badge: number; price: number }, withOld = false) =>
  f.badge * MODEL_SCALE * 1.45 + f.price * 1.4 + (withOld ? f.price * OLD_PRICE_SCALE * 1.05 : 0)

export const featureLines = (c: Campaign) =>
  Math.max(0, ...c.products.map((p) => p.features.filter((f) => f.trim()).slice(0, 3).length))

/**
 * Akışlı boyutlarda ürün alanı metin bloğunun altından `textGap` kadar aşağıda
 * başlar; alt kenar sabit kalır.
 */
export function productsArea(size: BannerSize, c: Campaign, s: SizeSettings): Rect {
  const a = size.products.area
  // yayılan yerleşimde ürün alanı tam olarak plandaki ürün bloğudur
  const plan = c.products.length > 1 ? stackPlan(c, size, s) : null
  if (plan) return { ...a, y: plan.productY, h: plan.productH }
  if (!size.textFlow) return a
  const top = (layoutText(c, size, s).bottom ?? a.y) + (size.textGap ?? 4)
  return { ...a, y: top, h: Math.max(20, a.y + a.h - top) }
}

/**
 * Her laptopun kullanıcı boyut çarpanı. 3 üründe 1 ve 3 ortak (sideSize), ortadaki
 * ayrı (mainSize); 2 üründe 1. sideSize, 2. mainSize; tek üründe mainSize.
 */
export function userScales(n: number, s: SizeSettings): number[] {
  const side = s.sideSize / 100
  const main = s.mainSize / 100
  if (n === 3) return [side, main, side]
  if (n === 2) return [side, main]
  return [main]
}

export function layoutProducts(size: BannerSize, c: Campaign, s: SizeSettings): ProductSlot[] {
  const L = size.products
  const a = productsArea(size, c, s)
  const n = Math.min(3, c.products.length)
  if (!n) return []
  const tagH = s.showTags ? tagHeight(L.fonts, anyOldPrice(c.products)) : 0
  const lines = s.showFeatures ? featureLines(c) : 0
  const featH = lines ? lines * L.fonts.feature * 1.3 + 4 : 0
  const gap = L.gap + s.gap
  const user = userScales(n, s)
  // etiket laptopun üstünde ortalanır; tagDrop kadar laptopun üzerine biner
  const tagAbove = Math.max(0, tagH - L.tagDrop - s.tagOffset)
  const tagAt = (img: Rect) =>
    s.showTags ? { x: img.x + img.w / 2, y: img.y + L.tagDrop + s.tagOffset } : null

  if (n === 1 && size.single) return [layoutSingle(size, c, s, a, size.single, tagH, featH)]

  if (L.arrange === 'col') {
    // özellik listesi laptopun 3px altında başlar
    const featBlock = featH ? featH + 3 : 0
    // varsayılan genişlik alana sığdırılır, kullanıcı ölçeği bunun üstüne uygulanır
    let w0 = L.laptopW
    const maxH = (a.h - gap * (n - 1)) / n - featBlock - tagAbove
    if (w0 * LAPTOP_RATIO > maxH) w0 = Math.max(10, maxH) / LAPTOP_RATIO
    const ws = user.map((k) => w0 * k)
    const itemH = ws.map((w) => tagAbove + w * LAPTOP_RATIO + featBlock)
    // laptoplar yatayda ortalı, sabit aralıkla dizilir; grup alanda dikey ortalanır
    let top = a.y + (a.h - (itemH.reduce((t, h) => t + h, 0) + gap * (n - 1))) / 2
    return ws.map((w, i) => {
      const h = w * LAPTOP_RATIO
      const img = { x: a.x + (a.w - w) / 2, y: top + tagAbove, w, h }
      top += itemH[i] + gap
      return {
        index: i,
        img,
        z: 1,
        tag: tagAt(img),
        tagScale: 1,
        features: lines ? { x: img.x, y: img.y + h + 3, w, h: featH } : null,
        promo: null,
      }
    })
  }

  // row: ortadaki önde ve büyük, yanlar arkada
  const depth = n === 3 ? [L.sideScale, 1, L.sideScale] : Array(n).fill(1)
  // Önce varsayılan boyutlar alana sığdırılır (f). Kullanıcının boyut ayarları bunun
  // üstüne uygulanır; bir laptopu büyütmek diğerlerini küçültmez. Aralık sadece boşluğu değiştirir.
  const base = depth.map((k) => L.laptopW * k)
  const sum = base.reduce((t, w) => t + w, 0)
  const fitW = (a.w - L.gap * (n - 1)) / sum
  const fitH = (a.h - featH - tagAbove) / (L.laptopW * LAPTOP_RATIO)
  const f = Math.max(0.1, Math.min(1, fitW, fitH))
  const ws = base.map((w, i) => w * f * user[i])
  const total = ws.reduce((t, w) => t + w, 0) + gap * (n - 1)
  // etiket + laptop + özellikler bloğu (varsayılan boyutlarla) alanda dikey ortalanır;
  // boyutlar değişince laptopların alt kenarı aynı çizgide kalır
  const content = tagAbove + L.laptopW * f * LAPTOP_RATIO + featH
  const bottom = a.y + (a.h + content) / 2 - featH
  let x = a.x + (a.w - total) / 2
  const mid = (n - 1) / 2
  const isSide = (i: number) => n === 3 && i !== 1

  return ws.map((w, i) => {
    const h = w * LAPTOP_RATIO
    // arkadaki laptoplar biraz yukarıda durur (derinlik hissi); kullanıcı sideY ile kaydırır
    const lift = (1 - depth[i]) * L.laptopW * f * LAPTOP_RATIO * 0.25
    const img = { x, y: bottom - h - lift + (isSide(i) ? s.sideY : 0), w, h }
    const overlap = Math.min(0, gap)
    const slot: ProductSlot = {
      index: i,
      img,
      z: 10 - Math.round(Math.abs(i - mid) * 2) + (n === 2 ? i : 0),
      tag: tagAt(img),
      tagScale: isSide(i) ? SIDE_TAG_SCALE : 1,
      features: lines ? { x: x - overlap / 2, y: img.y + h + 3, w: w + overlap, h: featH } : null,
      promo: null,
    }
    x += w + gap
    return slot
  })
}

/** Tek ürün yerleşiminde laptop, fiyat sütunu ve rozet arasındaki boşluk */
const SINGLE_GAP = 6
/** yayılan planda gruplar arasındaki en küçük boşluk (banner genişliğiyle orantılı, en az 10 px) */
const stackMinGap = (size: BannerSize) => Math.max(10, size.width * 0.035)

/** Dikeyde yayılan banner'da öğelerin dikey konumları */
export interface StackPlan {
  logoY: number
  textY: number
  /** ürün bloğunun üst kenarı (fiyat etiketi dahil) */
  productY: number
  /** ürün bloğunun yüksekliği (etiket + laptop + özellikler) */
  productH: number
  /** tek ürün: laptop genişliği */
  laptopW: number
  promoY: number | null
  ctaY: number
}

/**
 * Dikeyde yayılan yerleşim. İki durumda kullanılır:
 *  - tek ürünlü kule banner (`single.mode === 'stack'`),
 *  - `spread` işaretli boyutlarda 2–3 ürün (SM/PMAX'in kare ve dikey boyutları).
 * Logo, metin bloğu, ürün bloğu, (rozet) ve buton sırayla dizilir; aradaki boşluklar
 * eşittir. Logo yoksa üstte, buton yoksa altta yarım boşluk bırakılır, böylece blok
 * ortalanır. Sığmazsa önce ürünler küçülür (boşluklar en az stackMinGap).
 */
export function stackPlan(c: Campaign, size: BannerSize, s: SizeSettings): StackPlan | null {
  const S = size.single
  const n = Math.min(3, c.products.length)
  const singleStack = n === 1 && S?.mode === 'stack'
  if (!singleStack && !(size.spread && n > 1)) return null
  const L = size.products
  // içerik alanı: logodan (yoksa başlıktan) butona (yoksa ürün alanının altına) kadar
  const logoH = size.logo?.h ?? 0
  const ctaH = size.cta?.h ?? 0
  const top = size.logo?.y ?? size.headline.y
  const bottom = size.height - (size.cta ? size.cta.y + size.cta.h : L.area.y + L.area.h)
  const avail = size.height - top - bottom

  const text = layoutText(c, size, s)
  const last = text.sub ?? text.head
  const textH = text.head && last ? last.y + last.h - text.head.y : 0
  const tagScale = singleStack ? S!.tagScale : 1
  const tagH = s.showTags ? tagHeight(L.fonts, anyOldPrice(c.products)) * tagScale : 0
  const tagAbove = Math.max(0, tagH - L.tagDrop * tagScale - s.tagOffset)
  const lines = s.showFeatures ? featureLines(c) : 0
  const featBlock = lines ? lines * L.fonts.feature * 1.3 + 4 + 3 : 0
  const promoH = singleStack && S!.promoH > 0 && getPromo(c.promoId) ? S!.promoH : 0

  // ürün bloğu: tek üründe laptop genişliğinden, çok üründe yan yana dizilimin
  // (genişliğe sığdırılmış) ortadaki laptopundan hesaplanır
  let laptopW: number
  if (singleStack) {
    laptopW = Math.min(S!.laptopW ?? L.laptopW, L.area.w) * (s.mainSize / 100)
  } else {
    const depth = n === 3 ? [L.sideScale, 1, L.sideScale] : Array(n).fill(1)
    const sum = depth.reduce((t, k) => t + L.laptopW * k, 0)
    const f = Math.min(1, (L.area.w - L.gap * (n - 1)) / sum)
    laptopW = L.laptopW * f * (s.mainSize / 100)
  }

  // gruplar: logo, metin, ürün, rozet, buton (boş olanlar sayılmaz)
  const groups = [logoH, textH, 1, promoH, ctaH].filter((h) => h > 0).length
  // logo / buton yoksa o uçta yarım boşluk: blok ortalanır
  const slots = groups - 1 + (logoH ? 0 : 0.5) + (ctaH ? 0 : 0.5)
  const fixed = logoH + textH + tagAbove + featBlock + promoH + ctaH
  const maxH = avail - fixed - stackMinGap(size) * slots
  if (laptopW * LAPTOP_RATIO > maxH) laptopW = Math.max(10, maxH) / LAPTOP_RATIO
  const productH = tagAbove + laptopW * LAPTOP_RATIO + featBlock
  const g = slots > 0 ? (avail - fixed - laptopW * LAPTOP_RATIO) / slots : 0

  let y = top + (logoH ? 0 : g / 2)
  const logoY = y
  if (logoH) y += logoH + g
  const textY = y
  if (textH) y += textH + g
  const productY = y
  y += productH + g
  let promoY: number | null = null
  if (promoH) {
    promoY = y
    y += promoH + g
  }
  return { logoY, textY, productY, productH, laptopW, promoY, ctaY: y }
}

/**
 * Tek ürünlü yerleşim. 'side': laptop solda, sağdaki sütunda büyük fiyat etiketi
 * ve altında rozet (etiket sütuna sığmazsa küçülür). 'stack': fiyat laptopun üstünde,
 * rozet ürünün altında; blok alanda dikey ortalanır.
 */
function layoutSingle(size: BannerSize, c: Campaign, s: SizeSettings, a: Rect, S: SingleLayout, tagH0: number, featH: number): ProductSlot {
  const L = size.products
  const promo = S.promoH > 0 ? getPromo(c.promoId) : null
  const featBlock = featH ? featH + 3 : 0
  const user = s.mainSize / 100

  if (S.mode === 'stack') {
    // dikey konumlar tüm banner'a yayılan plandan gelir (stackPlan)
    const plan = stackPlan(c, size, s)!
    const tagH = tagH0 * S.tagScale
    const drop = L.tagDrop * S.tagScale
    const tagAbove = Math.max(0, tagH - drop - s.tagOffset)
    const w = plan.laptopW
    const h = w * LAPTOP_RATIO
    const cx = size.width / 2
    const img = { x: cx - w / 2, y: plan.productY + tagAbove, w, h }
    const pw = promo ? S.promoH * promo.aspect : 0
    return {
      index: 0,
      img,
      z: 1,
      tag: s.showTags ? { x: cx, y: img.y + drop + s.tagOffset } : null,
      tagScale: S.tagScale,
      features: featH ? { x: img.x, y: img.y + h + 3, w, h: featH } : null,
      promo: promo && plan.promoY !== null ? { x: cx - pw / 2, y: plan.promoY, w: pw, h: S.promoH } : null,
    }
  }

  // side: laptop solda; fiyat ya da rozet yoksa laptop alanın ortasına geçer
  const hasInfo = !!tagH0 || !!promo
  const colW = hasInfo ? a.w * (S.imgFrac ?? 0.5) : a.w
  const w = Math.min(colW, (a.h - featBlock) / LAPTOP_RATIO) * user
  const h = w * LAPTOP_RATIO
  const img = { x: a.x + (colW - w) / 2, y: a.y + (a.h - h - featBlock) / 2, w, h }

  // promoBeside: rozet laptopun hemen yanında kendi sütununda, fiyat en sağda
  const besideH = promo && S.promoBeside ? Math.min(S.promoH, a.h) : 0
  const besideW = besideH * (promo?.aspect ?? 1)
  const besideX = a.x + colW + SINGLE_GAP

  // sağ sütun: fiyat etiketi (sütuna sığacak ölçekte) ve altında rozet
  const ix = besideW ? besideX + besideW + SINGLE_GAP : a.x + colW + SINGLE_GAP
  const iw = a.x + a.w - ix
  const p0 = c.products[0]
  const price = p0?.price ?? ''
  const modelW = (textW((p0?.name ?? '').toUpperCase()) + 1.8) * L.fonts.badge * MODEL_SCALE + 0.75 * L.fonts.price
  const pct = p0 ? discountPercent(p0) : null
  const discW = pct ? (textW(`%${pct}`) * DISCOUNT_PCT_SCALE + 0.7) * L.fonts.price : 0
  const tagW = Math.max((textW(price) + 0.75) * L.fonts.price + discW, modelW)
  const tagScale = Math.min(S.tagScale, (iw * 0.96) / Math.max(tagW, 1))
  const tagH = tagH0 * tagScale
  const promoBelow = promo && !S.promoBeside
  // fiyat ile altındaki rozet arası: etiket boyuyla orantılı, en az SINGLE_GAP
  const stackGap = tagH ? Math.max(SINGLE_GAP, tagH * 0.22) : 0
  let ph = promoBelow ? Math.min(S.promoH, a.h - tagH - stackGap) : 0
  let pw = promoBelow ? ph * promo.aspect : 0
  if (pw > iw) {
    pw = iw
    ph = pw / (promo?.aspect ?? 1)
  }
  const total = tagH + (promoBelow ? stackGap + ph : 0)
  const top = a.y + (a.h - total) / 2
  return {
    index: 0,
    img,
    z: 1,
    tag: tagH0 ? { x: ix + iw / 2, y: top + tagH + s.tagOffset } : null,
    tagScale,
    features: featH ? { x: img.x, y: img.y + h + 3, w, h: featH } : null,
    promo: besideW
      ? { x: besideX, y: a.y + (a.h - besideH) / 2, w: besideW, h: besideH }
      : promoBelow
        ? { x: ix + (iw - pw) / 2, y: top + tagH + stackGap, w: pw, h: ph }
        : null,
  }
}

/**
 * Arka plan görselinin banner içindeki kutusu. %100'de banner'ı tam kaplar
 * (cover, ortalı); bgScale büyütür/küçültür, bgX/bgY kaydırır.
 */
export function backgroundRect(size: BannerSize, s: SizeSettings, aspect: number): Rect {
  const W = size.width
  const H = size.height
  const cw = Math.max(W, H * aspect)
  const ch = cw / aspect
  const k = s.bgScale / 100
  return { x: (W - cw * k) / 2 + s.bgX, y: (H - ch * k) / 2 + s.bgY, w: cw * k, h: ch * k }
}
