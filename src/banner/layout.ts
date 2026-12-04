import type { BannerSize, Campaign, Rect, SingleLayout, SizeSettings } from '../types'
import { activePromos, promoGroupAspect } from './promos'
import { activePartners, partnerRowAspect } from './partners'
import { getLogo, svgAspect } from './logos'
import { layoutText, textW } from './text'
import { anyOldPrice, discountPercent } from './pricing'
import { flowStickerSize } from './sticker'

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
  /** kampanya rozetleri grubunun kutusu (sadece tek ürünlü yerleşimde; içinde rozetler yan yana) */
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
/**
 * Bu boyutta kullanılan kampanya: kampanya rozetleri boyut ayarından gizlendiyse rozetsiz.
 * Banner'ı çizen / ölçen her yer kampanyayı buradan alır (effectiveSize'dan önce).
 */
export function sizeCampaign(c: Campaign, size: BannerSize): Campaign {
  return c.promoIds.length && settingsFor(c, size).showPromos === false ? { ...c, promoIds: [] } : c
}

/** Fiyat etiketinin banner'daki yaklaşık kutusu (ek rozetin etikete binmemesi için) */
export function tagRect(c: Campaign, size: BannerSize, slot: ProductSlot): Rect | null {
  const p = c.products[slot.index]
  if (!slot.tag || !p) return null
  const f = size.products.fonts
  const k = slot.tagScale
  const modelW = p.name ? (textW(p.name.toUpperCase()) + 1.8) * f.badge * MODEL_SCALE + 0.75 * f.price : 0
  let w = modelW
  if (c.tagMode !== 'model') {
    const pct = discountPercent(p)
    const discW = pct ? (textW(`%${pct}`) * DISCOUNT_PCT_SCALE + 0.7) * f.price : 0
    w = Math.max(w, p.price ? (textW(p.price) + 0.75) * f.price + discW : discW)
  }
  const h = campaignTagHeight(c, f)
  return { x: slot.tag.x - (w * k) / 2, y: slot.tag.y - h * k, w: w * k, h: h * k }
}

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

/** Bu kampanyada ve boyutta fiyat etiketi gösteriliyor mu (kampanya tagMode + boyut ayarı) */
export const tagsVisible = (c: Campaign, s: SizeSettings) => s.showTags && (c.tagMode ?? 'full') !== 'none'

/** Etiket yüksekliği kampanyanın etiket türüne göre: sadece modelde yalnız model rozeti */
export const campaignTagHeight = (c: Campaign, f: { badge: number; price: number }) =>
  c.tagMode === 'model' ? f.badge * MODEL_SCALE * 1.6 : tagHeight(f, anyOldPrice(c.products))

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
  // butonun üstündeki partner logoları satırı kadar ürün alanının altı kısalır (160×600)
  const above = size.partners?.mode === 'above-cta' ? partnerPlacement(c, size, null)?.box : null
  const bottom = above ? Math.min(a.y + a.h, above.y - above.h * 0.5) : a.y + a.h
  if (!size.textFlow) return { ...a, h: bottom - a.y }
  const top = (layoutText(c, size, s).bottom ?? a.y) + (size.textGap ?? 4)
  return { ...a, y: top, h: Math.max(20, bottom - top) }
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

/**
 * Ürün yerleşimi. Önce laptoplar varsayılan boyutlarıyla (%100) yerleştirilir; kullanıcının
 * boyut ayarı her laptopu bulunduğu yerde, merkezinden büyütür/küçültür (etiket laptopun
 * üstüyle, özellikler altıyla birlikte kayar). Tek üründe yan yerleşimde laptop soldaki
 * başlık sütununa binmez. En son `productX/Y` tüm ürünleri birlikte kaydırır.
 */
export function layoutProducts(size: BannerSize, c: Campaign, s: SizeSettings): ProductSlot[] {
  const slots = scaledProducts(size, c, s)
  // kullanıcının konum ayarı: tüm ürünler (üstündeki etiket ve özellikleriyle) birlikte kayar
  const dx = s.productX ?? 0
  const dy = s.productY ?? 0
  return dx || dy ? slots.map((p) => moveSlot(p, { ...p.img, x: p.img.x + dx, y: p.img.y + dy })) : slots
}

function scaledProducts(size: BannerSize, c: Campaign, s: SizeSettings): ProductSlot[] {
  const slots = layoutProductsBase(size, c, { ...s, mainSize: 100, sideSize: 100 })
  const k = userScales(slots.length, s)
  const a = productsArea(size, c, s)
  const hd = size.headline
  const guardX = slots.length === 1 && size.single?.mode === 'side' && hd.x + hd.w <= a.x + 4 ? hd.x + hd.w + SINGLE_GAP * 2 : -Infinity
  const scaled = slots.map((p, i) => scaleSlot(p, k[i] ?? 1, guardX))
  if (k.every((v) => v <= 1)) return scaled
  // büyütülen laptop (ve üstündeki etiket) yukarıdaki başlık / alt metne binmez: binecekse
  // o kadar aşağı kayar (yukarı değil aşağı doğru büyür)
  const plan = stackPlan(c, size, { ...s, mainSize: 100, sideSize: 100 })
  const text = layoutText(c, size, s, plan ? plan.textY - size.headline.y : 0)
  const blocks = [text.head, text.sub].filter((b) => !!b)
  const minGap = Math.max(3, Math.min(size.width, size.height) * 0.012)
  return scaled.map((p, i) => {
    if ((k[i] ?? 1) <= 1) return p
    const tag = tagOnTop(p) ? tagRect(c, size, p) : null
    const left = Math.min(p.img.x, tag?.x ?? Infinity)
    const right = Math.max(p.img.x + p.img.w, tag ? tag.x + tag.w : -Infinity)
    const top = Math.min(p.img.y, tag?.y ?? Infinity)
    let limit = -Infinity
    for (const b of blocks) {
      if (b.x < right && b.x + b.w > left) limit = Math.max(limit, b.y + (b.h + b.text.height) / 2 + minGap)
    }
    const dy = limit - top
    return dy > 0 ? moveSlot(p, { ...p.img, y: p.img.y + dy }) : p
  })
}

/** Laptopu merkezi sabit kalacak şekilde k kat ölçekler; etiket ve özellikler onunla kayar */
function scaleSlot(p: ProductSlot, k: number, minX: number): ProductSlot {
  if (k === 1) return p
  const o = p.img
  const w = o.w * k
  const h = o.h * k
  return moveSlot(p, { x: Math.max(minX, o.x + (o.w - w) / 2), y: o.y + (o.h - h) / 2, w, h })
}

/** Laptop etiketi laptopun üstünde mi (yatayda ortasında); değilse sağ sütundadır */
/**
 * Ürün görselinin kutusunda gerçekten kapladığı alan: görsel kutuya sığdırılıp (contain) alta
 * yaslanır. Kasa gibi dar görsellerde kutunun yanları boştur; oran bilinmiyorsa kutunun kendisi.
 */
export function visibleRect(img: Rect, aspect: number | null | undefined): Rect {
  if (!aspect || !img.w || !img.h) return img
  if (aspect < img.w / img.h) {
    const w = img.h * aspect
    return { x: img.x + (img.w - w) / 2, y: img.y, w, h: img.h }
  }
  const h = img.w / aspect
  return { x: img.x, y: img.y + img.h - h, w: img.w, h }
}

export const tagOnTop = (p: ProductSlot) => !!p.tag && Math.abs(p.tag.x - (p.img.x + p.img.w / 2)) < 0.5

/** Laptopu yeni kutusuna taşır; üstündeki etiket ve altındaki özellikler onunla kayar */
export function moveSlot(p: ProductSlot, img: Rect): ProductSlot {
  const o = p.img
  const { w, h } = img
  // etiket laptopun üstündeyse onunla kayar; sağ sütundaki etiket yerinde kalır
  const onTop = tagOnTop(p)
  return {
    ...p,
    img,
    tag: p.tag && onTop ? { x: img.x + w / 2, y: p.tag.y + (img.y - o.y) } : p.tag,
    features: p.features && {
      ...p.features,
      x: p.features.x + (img.x - o.x),
      y: p.features.y + (img.y + h - o.y - o.h),
      w: p.features.w + (w - o.w),
    },
  }
}

function layoutProductsBase(size: BannerSize, c: Campaign, s: SizeSettings): ProductSlot[] {
  const L = size.products
  const a = productsArea(size, c, s)
  const n = Math.min(3, c.products.length)
  if (!n) return []
  const tagH = tagsVisible(c, s) ? campaignTagHeight(c, L.fonts) : 0
  const lines = s.showFeatures ? featureLines(c) : 0
  const featH = lines ? lines * L.fonts.feature * 1.3 + 4 : 0
  const gap = L.gap + s.gap
  const user = userScales(n, s)
  // etiket laptopun üstünde ortalanır; tagDrop kadar laptopun üzerine biner
  const tagAbove = Math.max(0, tagH - L.tagDrop - s.tagOffset)
  const tagAt = (img: Rect) =>
    tagH ? { x: img.x + img.w / 2, y: img.y + L.tagDrop + s.tagOffset } : null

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
/** yayılan planda gruplar arasındaki en küçük boşluk (banner'ın kısa kenarıyla orantılı, en az 10 px) */
const stackMinGap = (size: BannerSize) => Math.max(10, Math.min(size.width, size.height) * 0.035)

/** Dikeyde yayılan banner'da öğelerin dikey konumları */
export interface StackPlan {
  /** laptoplar yüksekliğe sığmadığı için varsayılan boyutlarından küçültüldü */
  squeezed: boolean
  /** gruplar arasındaki boşluk (px) */
  gap: number
  logoY: number
  textY: number
  /** ürün bloğunun üst kenarı (fiyat etiketi dahil) */
  productY: number
  /** ürün bloğunun yüksekliği (etiket + laptop + özellikler) */
  productH: number
  /** tek ürün: laptop genişliği */
  laptopW: number
  promoY: number | null
  /** tek ürünlü dikey yerleşimde ek rozet: ürün bloğunun sağ alt köşesine biner (yoksa null) */
  sticker: Rect | null
  /** butonun üstündeki partner logoları satırı (above-cta) */
  partnerY: number | null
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
  let bottom = size.height - (size.cta ? size.cta.y + size.cta.h : L.area.y + L.area.h)
  // sağ alt köşedeki partner logoları ürünlerin üstüne binmesin: altta onlara yer ayrılır
  const corner = size.partners?.mode === 'corner' ? partnerPlacement(c, size, null)?.box : null
  if (corner) bottom = Math.max(bottom, size.height - corner.y + corner.h * 0.4)
  const avail = size.height - top - bottom

  const text = layoutText(c, size, s)
  const last = text.sub ?? text.head
  const textH = text.head && last ? last.y + last.h - text.head.y : 0
  const tagScale = singleStack ? S!.tagScale : 1
  const tagH = tagsVisible(c, s) ? campaignTagHeight(c, L.fonts) * tagScale : 0
  const tagAbove = Math.max(0, tagH - L.tagDrop * tagScale - s.tagOffset)
  const lines = s.showFeatures ? featureLines(c) : 0
  const featBlock = lines ? lines * L.fonts.feature * 1.3 + 4 + 3 : 0
  const promoH = singleStack ? stackPromoBox(size, c)?.h ?? 0 : 0

  // ürün bloğu: tek üründe laptop genişliğinden, çok üründe yan yana dizilimin
  // (genişliğe sığdırılmış) ortadaki laptopundan hesaplanır. Kullanıcının boyut ayarı plana
  // girmez: laptop yerinde, merkezinden büyür (layoutProducts)
  let laptopW: number
  if (singleStack) {
    laptopW = Math.min(S!.laptopW ?? L.laptopW, L.area.w)
  } else {
    const depth = n === 3 ? [L.sideScale, 1, L.sideScale] : Array(n).fill(1)
    const sum = depth.reduce((t, k) => t + L.laptopW * k, 0)
    const f = Math.min(1, (L.area.w - L.gap * (n - 1)) / sum)
    laptopW = L.laptopW * f
  }

  // gruplar: logo, metin, ürün, rozet, buton (boş olanlar sayılmaz)
  // butonun üstündeki partner logoları satırı da bir grup gibi yer alır (160×600)
  const partnerH = size.partners?.mode === 'above-cta' ? partnerPlacement(c, size, null)?.box.h ?? 0 : 0
  // ek rozet: tek ürünlü dikey yerleşimde ürün bloğunun sağ alt köşesine biner (yüksekliğinin
  // STICKER_OVER kadarı ürünün üstünde), kalanı kadar rozetleri ve altını aşağı iter
  let st = singleStack && c.sticker && s.showSticker ? flowStickerSize(size.width, size.height, c.stickerAspect ?? 1, { ...s, stickerSize: 100 }) : null
  const groups = [logoH, textH, 1, promoH, partnerH, ctaH].filter((h) => h > 0).length
  // logo / buton yoksa o uçta yarım boşluk: blok ortalanır
  const slots = groups - 1 + (logoH ? 0 : 0.5) + (ctaH ? 0 : 0.5)
  if (st) {
    // ek rozet laptopu küçültmesin: yer yetmezse önce rozetin otomatik boyutu (en fazla yarısına) küçülür
    const room = avail - (logoH + textH + tagAbove + featBlock + promoH + partnerH + ctaH) - stackMinGap(size) * slots - laptopW * LAPTOP_RATIO
    if (st.h * (1 - STICKER_OVER) > room) {
      const k = Math.max(0.5, room / (st.h * (1 - STICKER_OVER)))
      st = { w: st.w * k, h: st.h * k }
    }
    // kullanıcının boyut ayarı otomatik boyutun üstüne (büyütünce diğer öğeler yer açar)
    const u = s.stickerSize / 100
    st = { w: st.w * u, h: st.h * u }
  }
  const stickerH = st ? st.h * (1 - STICKER_OVER) : 0
  const fixed = logoH + textH + tagAbove + featBlock + stickerH + promoH + partnerH + ctaH
  const maxH = avail - fixed - stackMinGap(size) * slots
  const squeezed = laptopW * LAPTOP_RATIO * SQUEEZE > maxH
  if (laptopW * LAPTOP_RATIO > maxH) laptopW = Math.max(10, maxH) / LAPTOP_RATIO
  const productH = tagAbove + laptopW * LAPTOP_RATIO + featBlock
  const g = slots > 0 ? (avail - fixed - laptopW * LAPTOP_RATIO) / slots : 0

  let y = top + (logoH ? 0 : g / 2)
  const logoY = y
  if (logoH) y += logoH + g
  const textY = y
  if (textH) y += textH + g
  const productY = y
  y += productH
  let sticker: Rect | null = null
  if (st) {
    const right = size.width / 2 + laptopW / 2
    const edge = Math.max(2, Math.min(size.width, size.height) * 0.02)
    sticker = { x: Math.max(edge, Math.min(size.width - edge - st.w, right - st.w * 0.6)), y: y - st.h * STICKER_OVER, w: st.w, h: st.h }
    y += stickerH
  }
  y += g
  let promoY: number | null = null
  if (promoH) {
    promoY = y
    y += promoH + g
  }
  let partnerY: number | null = null
  if (partnerH) {
    partnerY = y
    y += partnerH + g
  }
  return { squeezed, gap: g, logoY, textY, productY, productH, laptopW, promoY, sticker, partnerY, ctaY: y }
}

/** dikey yerleşimde ek rozet yüksekliğinin ürün bloğunun üstüne binen payı */
const STICKER_OVER = 0.45

/** laptoplar bu orandan fazla küçülmek zorunda kalırsa yer dar sayılır */
const SQUEEZE = 0.97

/** Yer dar mı: ürünler yüksekliğe sığmadığı için küçülüyor ya da (yayılan yerleşimde) aralıklar çok daralmış */
function productsSqueezed(c: Campaign, size: BannerSize, s: SizeSettings): boolean {
  const plan = stackPlan(c, size, s)
  // yayılan yerleşimde boşluklar en küçük değere yaklaştıysa da yer dar sayılır
  if (plan) return plan.squeezed || plan.gap < stackMinGap(size) * 1.8
  const n = Math.min(3, c.products.length)
  if (n < 2) return false
  const L = size.products
  const a = productsArea(size, c, s)
  const tagH = tagsVisible(c, s) ? campaignTagHeight(c, L.fonts) : 0
  const tagAbove = Math.max(0, tagH - L.tagDrop - s.tagOffset)
  const lines = s.showFeatures ? featureLines(c) : 0
  const featH = lines ? lines * L.fonts.feature * 1.3 + 4 : 0
  if (L.arrange === 'col') {
    const maxH = (a.h - (L.gap + s.gap) * (n - 1)) / n - (featH ? featH + 3 : 0) - tagAbove
    return L.laptopW * LAPTOP_RATIO * SQUEEZE > maxH
  }
  const depth = n === 3 ? [L.sideScale, 1, L.sideScale] : Array(n).fill(1)
  const fitW = (a.w - L.gap * (n - 1)) / depth.reduce((t, k) => t + L.laptopW * k, 0)
  const fitH = (a.h - featH - tagAbove) / (L.laptopW * LAPTOP_RATIO)
  return fitH < Math.min(1, fitW) * SQUEEZE
}

/**
 * Dikey logoyu (ikon üstte, yazı altta) aynı genişlikte yatay logoya çevirir; logo
 * alçaldığı kadar metin ve ürün alanı yukarı kayar.
 */
function withFullLogo(c: Campaign, size: BannerSize): BannerSize {
  const L = size.logo!
  const logo = getLogo(c.logoId)!
  const m = size.headline.x
  const w = Math.min(size.width - 2 * m, L.w * 1.25)
  const h = Math.min(L.h, w / svgAspect(logo.full))
  const d = L.h - h
  const a = size.products.area
  return {
    ...size,
    logo: { x: (size.width - w) / 2, y: L.y, w, h },
    logoMode: 'full',
    headline: { ...size.headline, y: size.headline.y - d },
    sub: size.sub && { ...size.sub, y: size.sub.y - d },
    products: { ...size.products, area: { ...a, y: a.y - d, h: a.h + d } },
  }
}

/**
 * Bu kampanyada kullanılacak boyut tanımı. Dikey logolu boyutlarda logo düzeni
 * ayardan (logoLayout) gelir; otomatikte yer daralırsa (laptoplar küçülüyor ya da aralıklar çok dar) yatay logo kullanılır.
 * Banner'ı çizen ve ölçen her yer boyutu buradan almalı.
 */
export function effectiveSize(c: Campaign, base: BannerSize): BannerSize {
  // tek ürün, rozet yok: yan yana yerine fiyat laptopun üstünde (noPromoStack)
  const S = base.single
  const size =
    S?.noPromoStack && c.products.length === 1 && !activePromos(c.promoIds).length
      ? { ...base, single: { ...S, ...S.noPromoStack, mode: S.noPromoStack.mode ?? ('stack' as const) } }
      : base
  if (size.logoMode !== 'stacked' || !size.logo || !getLogo(c.logoId)) return size
  const s = settingsFor(c, size)
  const mode = s.logoLayout ?? 'auto'
  if (mode === 'stacked') return size
  if (mode === 'full' || productsSqueezed(c, size, s)) return withFullLogo(c, size)
  return size
}

/** Marka logosunun banner'da çizilen genişliği (kutuya oranı korunarak sığdırılmış) */
function drawnLogoWidth(c: Campaign, size: BannerSize): number {
  const L = size.logo
  const logo = getLogo(c.logoId)
  if (!L || !logo) return 0
  if (size.logoMode === 'stacked') return L.w
  return Math.min(L.w, L.h * svgAspect(size.logoMode === 'icon' ? logo.icon : logo.full))
}

export interface PartnerPlacement {
  /** partner logoları grubunun kutusu (içinde logolar yan yana) */
  box: Rect
  /** header modunda marka logosunun sola kaymış kutusu; diğer modlarda null */
  logo: Rect | null
  /** cta-row modunda butonun sola kaymış x konumu */
  ctaX?: number
}

/**
 * Partner logolarının (Intel, Windows) bu boyuttaki yeri. Grup sığmazsa küçülür;
 * boyutta yer tanımlı değilse ya da açık logo yoksa null.
 * @param plan dikeyde yayılan yerleşimde logo / buton konumları
 */
export function partnerPlacement(c: Campaign, size: BannerSize, plan: StackPlan | null): PartnerPlacement | null {
  const P = size.partners
  const items = activePartners(c.partnerIds, P?.soloK)
  if (!P || !items.length) return null
  const aspect = partnerRowAspect(items)
  // grup yüksekliği kare rozete göredir; yalnızca alçak logolar (Windows) açıksa kutu onların boyuna iner
  const drawnScale = Math.max(...items.map((p) => p.scale))
  const fit = (maxW: number, maxH: number) => {
    let h = maxH
    let w = h * aspect
    if (w > maxW) {
      w = Math.max(0, maxW)
      h = w / aspect
    }
    return { w, h: h * drawnScale }
  }
  const W = size.width
  const m = size.headline.x
  switch (P.mode) {
    case 'header': {
      const L = size.logo
      if (!L || !getLogo(c.logoId)) return null
      const ly = plan ? plan.logoY : L.y
      const logoW = drawnLogoWidth(c, size)
      const { w, h } = fit(W - 2 * m - logoW - W * 0.05, Math.min(P.h, L.h))
      return {
        box: { x: W - m - w, y: ly + (L.h - h) / 2, w, h },
        logo: { x: m, y: L.y, w: size.logoMode === 'stacked' ? L.w : logoW, h: L.h },
      }
    }
    case 'above-cta': {
      if (!size.cta) return null
      const { w, h } = fit(W - 2 * m, P.h)
      const y = plan?.partnerY ?? size.cta.y - h * 1.5
      return { box: { x: (W - w) / 2, y, w, h }, logo: null }
    }
    case 'beside-cta': {
      const cb = size.cta
      if (!cb) return null
      const gap = cb.h * 0.4
      const { w, h } = fit(size.headline.x + size.headline.w - (cb.x + cb.w + gap), Math.min(P.h, cb.h))
      return { box: { x: cb.x + cb.w + gap, y: cb.y + (cb.h - h) / 2, w, h }, logo: null }
    }
    case 'cta-row': {
      const cb = size.cta
      if (!cb) return null
      // Intel rozeti buton yüksekliğinde; grup butonla aynı satırda sağa yaslanır
      const { w, h } = fit(W - 2 * m - cb.w - W * 0.05, cb.h)
      const cy = (plan ? plan.ctaY : cb.y) + cb.h / 2
      return { box: { x: W - m - w, y: cy - h / 2, w, h }, logo: null, ctaX: m }
    }
    case 'corner': {
      const { w, h } = fit(W * 0.5, P.h)
      return { box: { x: W - (P.right ?? m) - w, y: size.height - (P.bottom ?? m) - h, w, h }, logo: null }
    }
  }
}

/**
 * Tek ürünlü yerleşim. 'side': laptop solda, sağdaki sütunda büyük fiyat etiketi
 * ve altında rozet (etiket sütuna sığmazsa küçülür). 'stack': fiyat laptopun üstünde,
 * rozet ürünün altında; blok alanda dikey ortalanır.
 */
/**
 * Dikey (stack) tek ürün yerleşiminde rozet grubunun ölçüsü: en fazla `promoH` yüksekliğinde,
 * banner genişliğinin %92'sini aşmayacak şekilde (3 rozet yan yana dar banner'a da sığsın).
 */
function stackPromoBox(size: BannerSize, c: Campaign): { w: number; h: number } | null {
  const S = size.single
  const promos = activePromos(c.promoIds)
  if (!S || S.promoH <= 0 || !promos.length) return null
  const aspect = promoGroupAspect(promos)
  const w = Math.min(S.promoH * aspect, size.width * 0.92)
  return { w, h: w / aspect }
}

function layoutSingle(size: BannerSize, c: Campaign, s: SizeSettings, a: Rect, S: SingleLayout, tagH0: number, featH: number): ProductSlot {
  const L = size.products
  const promos = S.promoH > 0 ? activePromos(c.promoIds) : []
  // rozetler yan yana tek bir grup gibi yerleşir
  const promo = promos.length ? { aspect: promoGroupAspect(promos) } : null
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
    const box = stackPromoBox(size, c)
    return {
      index: 0,
      img,
      z: 1,
      tag: tagH0 ? { x: cx, y: img.y + drop + s.tagOffset } : null,
      tagScale: S.tagScale,
      features: featH ? { x: img.x, y: img.y + h + 3, w, h: featH } : null,
      promo: box && plan.promoY !== null ? { x: cx - box.w / 2, y: plan.promoY, w: box.w, h: box.h } : null,
    }
  }

  if (S.mode === 'over') {
    // fiyat laptopun üstünde; blok ürün alanında ortalı. Alanın altındaki partner logolarına binmez.
    const pb = partnerPlacement(c, size, null)?.box
    const bottom = pb && pb.x < a.x + a.w && pb.y < a.y + a.h ? Math.min(a.y + a.h, pb.y - SINGLE_GAP * 2) : a.y + a.h
    const tagH = tagH0 * S.tagScale
    const drop = L.tagDrop * S.tagScale
    const tagAbove = Math.max(0, tagH - drop - s.tagOffset)
    const w0 = Math.min(S.laptopW ?? L.laptopW, a.w, (bottom - a.y - tagAbove - featBlock) / LAPTOP_RATIO)
    const w = w0 * user
    const h = w * LAPTOP_RATIO
    const cx = a.x + a.w / 2
    const y = a.y + (bottom - a.y - (tagAbove + w0 * LAPTOP_RATIO + featBlock)) / 2 + tagAbove + (w0 - w) * LAPTOP_RATIO
    const img = { x: cx - w / 2, y, w, h }
    return {
      index: 0,
      img,
      z: 1,
      tag: tagH0 ? { x: cx, y: img.y + drop + s.tagOffset } : null,
      tagScale: S.tagScale,
      features: featH ? { x: img.x, y: img.y + h + 3, w, h: featH } : null,
      promo: null,
    }
  }

  // side: laptop solda, sağ sütunda fiyat etiketi ve altında rozetler. Sadece model adı varsa
  // etiket laptopun üstüne çıkar, sağ sütunda yalnız rozetler kalır (dikeyde ortalı).
  // Sağ sütunda bir şey yoksa laptop alanın ortasına geçer.
  const modelAbove = c.tagMode === 'model' && !!tagH0
  const aboveScale = Math.min(S.tagScale, 1.3)
  const aboveDrop = L.tagDrop * aboveScale
  const aboveH = modelAbove ? Math.max(0, tagH0 * aboveScale - aboveDrop - s.tagOffset) : 0
  tagH0 = modelAbove ? 0 : tagH0
  const hasInfo = !!tagH0 || !!promo
  const colW = hasInfo ? a.w * (S.imgFrac ?? 0.5) : a.w
  const w0 = Math.min(colW, (a.h - featBlock - aboveH) / LAPTOP_RATIO)
  const w = w0 * user
  const h = w * LAPTOP_RATIO
  // Solda başlık sütunu varsa (yatay boyutlar) laptop onun sağ kenarını geçmez.
  const y = a.y + (a.h - aboveH - w0 * LAPTOP_RATIO - featBlock) / 2 + aboveH + (w0 - w) * LAPTOP_RATIO
  const hd = size.headline
  const besideText = hd.x + hd.w <= a.x + 4 && hd.y < y + h
  const minX = besideText ? hd.x + hd.w + SINGLE_GAP * 2 : Math.min(4, a.x + (colW - w) / 2)
  const xRight = a.x + (colW + w0) / 2 - w
  const img = { x: hasInfo ? Math.max(xRight, minX) : a.x + (colW - w) / 2, y, w, h }

  // promoBeside: rozet laptopun hemen yanında kendi sütununda, fiyat en sağda
  let besideH = promo && S.promoBeside ? Math.min(S.promoH, a.h) : 0
  let besideW = besideH * (promo?.aspect ?? 1)
  // birden çok rozet yan yana: laptop sütunu dışındaki alanın yarısını aşmasın
  const besideMaxW = (a.w - colW) * 0.5
  if (besideW > besideMaxW) {
    besideW = besideMaxW
    besideH = besideW / (promo?.aspect ?? 1)
  }
  const besideX = a.x + colW + SINGLE_GAP

  // sağ sütun: fiyat etiketi (sütuna sığacak ölçekte) ve altında rozet
  const ix0 = besideW ? besideX + besideW + SINGLE_GAP : a.x + colW + SINGLE_GAP
  // sağ kenarda nefes payı: fiyat ve rozetler banner kenarına dayanmasın, sağ kenarları
  // banner'ın kenar payında (başlık / partner logolarıyla aynı hizada) biter
  const rightPad = Math.max(SINGLE_GAP, a.x + a.w - (size.width - size.headline.x))
  const iw0 = a.x + a.w - ix0 - rightPad
  // sağ sütun ürünün görünen sağ kenarından başlar: dar görselde (kasa) sütun sola genişler,
  // büyütülen üründe daralır; fiyat ve rozetler bu aralıkta ortalanır
  const vis = visibleRect(img, c.products[0]?.imageAspect)
  const visRight = vis.x + vis.w + SINGLE_GAP
  const colLeft = besideW ? ix0 : vis.w < img.w * 0.9 ? visRight : Math.max(ix0, visRight)
  const ix = Math.min(colLeft, ix0 + iw0 * 0.6)
  const iw = a.x + a.w - ix - rightPad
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
    tag: modelAbove
      ? { x: img.x + img.w / 2, y: img.y + aboveDrop + s.tagOffset }
      : tagH0
        ? { x: ix + iw / 2, y: top + tagH + s.tagOffset }
        : null,
    tagScale: modelAbove ? aboveScale : tagScale,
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
