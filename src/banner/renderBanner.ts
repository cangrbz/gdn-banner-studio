import type { BannerSize, Campaign, Rect } from '../types'
import { DISCOUNT_PCT_SCALE, MODEL_SCALE, OLD_PRICE_SCALE, backgroundRect, effectiveSize, layoutProducts, partnerPlacement, settingsFor, sizeCampaign, stackPlan, tagRect, visibleRect, type ProductSlot } from './layout'
import { promoAvoiding, stickerRect } from './sticker'
import { activePartners, splitPartnerRow, windowsIsWhite } from './partners'
import { discountPercent } from './pricing'
import { activePromos, splitPromoGroup } from './promos'
import { getLogo, svgAspect } from './logos'
import { KEYFRAMES, TIMING, enter } from './timeline'
import { BANNER_FONT, HEAD_LH, SUB_LH, fitFont, layoutText, textW, upper, type TextBlock } from './text'

export { BANNER_FONT, bannerFontLoaded } from './text'

/**
 * Bir boyut için bağımsız (self-contained) GDN HTML5 banner üretir.
 *
 * `resolve` görsel anahtarını (bg, logo, p0, p1, p2) src değerine çevirir:
 *  - önizlemede data URL,
 *  - export'ta ZIP içindeki dosya adı ("p0.png" gibi).
 */
/** promo0, promo1, ... → açık rozetler; partner0, partner1, ... → açık partner logoları (sabit sırayla) */
export type AssetKey = 'bg' | 'sticker' | `promo${number}` | `partner${number}` | LogoPart | `p${number}`
export type LogoPart = 'logo' | 'logoIcon' | 'logoWord'

const FONT_STACK = `'${BANNER_FONT.family}','Arial Narrow',Arial,sans-serif`
export type Resolve = (key: AssetKey) => string | null

export interface RenderOptions {
  /**
   * true → `bg` görseli ayarlanmış konumuyla banner boyutunda hazırlanmıştır
   * (export); banner'ı olduğu gibi kaplar. false → önizlemede görsel
   * bgScale/bgX/bgY ayarlarına göre konumlandırılır.
   */
  bakedBackground?: boolean
}

export function renderBanner(campaign: Campaign, baseSize: BannerSize, resolve: Resolve, opts: RenderOptions = {}): string {
  const c = sizeCampaign(campaign, baseSize)
  const size = effectiveSize(c, baseSize)
  const s = settingsFor(c, size)
  const products = c.products.slice(0, 3)
  // ek rozet ve ona yer açan kampanya rozetleri
  const extras = badgeLayout(campaign, baseSize)
  const slots = layoutProducts(size, c, s)
  const P = size.products
  const col = c.colors
  const W = size.width
  const H = size.height
  const body: string[] = []

  // Arka plan: görsel ya da ürünlerin arkasında parlayan degrade. Görsel varken
  // degrade kapanır, görselin açıkta bıraktığı yerlerde zemin rengi görünür.
  const bg = resolve('bg')
  if (!bg) {
    body.push(`<div class="bg"></div>`)
  } else if (opts.bakedBackground || !c.backgroundAspect) {
    body.push(`<div class="bg" style="background-image:url('${bg}')"></div>`)
  } else {
    body.push(`<div class="bg" style="background-image:none"></div>`)
    body.push(`<img class="el bgimg" src="${bg}" alt="" style="${box(backgroundRect(size, s, c.backgroundAspect))}">`)
  }

  // Logo
  // dikeyde yayılan banner'larda (tek ürünlü kule, SM/PMAX dikey) logo, metin ve buton yeniden dağıtılır
  const plan = stackPlan(c, size, s)
  // partner logoları üst satırdaysa marka logosu sola kayar
  const partners = partnerPlacement(c, size, plan)
  const pos = size.headline.align === 'left' || partners?.logo ? 'left center' : 'center'
  for (const part of logoParts(c, size, plan && size.logo ? plan.logoY - size.logo.y : 0, partners?.logo ?? undefined)) {
    const src = resolve(part.key)
    if (!src) continue
    const partPos = size.logoMode === 'stacked' ? 'center' : pos
    body.push(
      `<img class="el logo" src="${src}" alt="" style="${box(part.rect)}object-position:${partPos};${enter('down', TIMING.logo)}">`,
    )
  }

  // Partner logoları (Intel, Windows); Windows koyu zeminde beyaz
  if (partners) {
    const white = windowsIsWhite(c)
    splitPartnerRow(partners.box, activePartners(c.partnerIds, size.partners?.soloK)).forEach(({ item, rect }, i) => {
      const src = resolve(`partner${i}`)
      if (!src) return
      const cls = item.recolor && white ? 'el partner pw' : 'el partner'
      body.push(`<img class="${cls}" src="${src}" alt="" style="${box(rect)}${enter('down', TIMING.logo + 0.1 + i * 0.08)}">`)
    })
  }

  // Başlık ve alt metin (satırlar ve yazı boyutu text.ts'te belirlenir)
  const text = layoutText(c, size, s, plan ? plan.textY - size.headline.y : 0)
  if (text.head) {
    const t = text.head
    body.push(
      `<div class="el head" style="${box(t)}font-size:${r(t.text.font)}px;text-align:${t.align};justify-content:${t.align === 'left' ? 'flex-start' : 'center'};${enter('up', TIMING.headline)}">` +
        `<div>${t.text.lines.map(esc).join('<br>')}</div></div>`,
    )
  }
  if (text.sub) {
    const t = text.sub
    body.push(
      `<div class="el sub" style="${box(t)}font-size:${r(t.text.font)}px;text-align:${t.align};justify-content:${t.align === 'left' ? 'flex-start' : 'center'};${enter('up', TIMING.sub)}">` +
        `<div>${t.text.lines.map(esc).join('<br>')}</div></div>`,
    )
  }

  // Laptoplar: öndekiler önce girer
  const order = [...slots].sort((a, b) => b.z - a.z).map((sl) => sl.index)
  slots.forEach((sl) => {
    const src = resolve(`p${sl.index}`)
    if (!src) return
    const d = TIMING.laptop + order.indexOf(sl.index) * TIMING.laptopStep
    body.push(
      `<img class="el img" src="${src}" alt="" style="${box(sl.img)}z-index:${sl.z};${enter('zoom', d)}">`,
    )
  })

  // Kampanya rozeti (tek ürünlü yerleşimde); ek rozet üstüne getirildiyse yer açar
  const promos = activePromos(c.promoIds)
  slots.forEach((sl) => {
    const group = sl.promo && (extras.promo ?? sl.promo)
    if (!group || !promos.length) return
    splitPromoGroup(group, promos).forEach(({ rect }, i) => {
      const src = resolve(`promo${i}`)
      if (!src) return
      body.push(`<img class="el promo" src="${src}" alt="" style="${box(rect)}z-index:25;${enter('pop', TIMING.tag + 0.25 + i * 0.1)}">`)
    })
  })

  // Özellikler (laptopun altında)
  slots.forEach((sl) => {
    const feats = products[sl.index]?.features.filter((f) => f.trim()).slice(0, 3) ?? []
    if (!sl.features || !feats.length) return
    body.push(
      `<ul class="el feats" style="${box(sl.features)}font-size:${P.fonts.feature}px;z-index:20;${enter('fade', TIMING.features)}">` +
        feats.map((f) => `<li>${esc(f)}</li>`).join('') +
        `</ul>`,
    )
  })

  // Fiyat etiketleri (laptopların üzerinde)
  slots.forEach((sl, k) => {
    const p = products[sl.index]
    if (!sl.tag || !p || (!p.name && (!p.price || c.tagMode === 'model'))) return
    const t = sl.tag
    const rowFont = r(P.fonts.badge * MODEL_SCALE * sl.tagScale)
    const pct = discountPercent(p)
    const old = p.oldPrice?.trim()
    // fiyat satırı yoksa model rozeti tek başına: iki kenarı da eğik (mağaza etiketi gibi)
    const solo = c.tagMode === 'model' || (!p.price && !pct)
    body.push(
      `<div class="el tagpos" style="left:${r(t.x)}px;top:${r(t.y)}px;transform:translate(-50%,-100%);z-index:${30 + sl.z}">` +
        `<div class="tag" style="font-size:${r(P.fonts.price * sl.tagScale)}px;transform-origin:50% 100%;${enter('pop', TIMING.tag + k * TIMING.tagStep)}">` +
        (p.name ? `<span class="tagrow${solo ? ' solo' : ''}" style="font-size:${rowFont}px"><span class="badge">${esc(p.name.toUpperCase())}</span></span>` : '') +
        // yeşil kutu: üstte çizili eski fiyat, altta yeni fiyat; yanında pembe indirim kutusu
        (c.tagMode !== 'model' && (p.price || pct)
          ? `<span class="pricerow">` +
            (p.price
              ? `<span class="price${pct ? ' with-disc' : ''}">` +
                (old ? `<span class="old">${esc(old)}</span>` : '') +
                `<span class="now">${esc(p.price)}</span></span>`
              : '') +
            (pct ? `<span class="disc"><span class="pct">%${pct}</span><span class="word">İNDİRİM</span></span>` : '') +
            `</span>`
          : '') +
        `</div></div>`,
    )
  })

  // Ek rozet (yüklenen sticker): laptopun üstünde, etiket ve rozetlere binmeyen yerde
  const stickerSrc = resolve('sticker')
  const sticker = stickerSrc ? extras.sticker : null
  if (stickerSrc && sticker) {
    body.push(`<img class="el sticker" src="${stickerSrc}" alt="" style="${box(sticker)}z-index:50;${enter('pop', TIMING.tag + 0.4)}">`)
  }

  // Buton
  const cb = ctaRect(size, partners, plan)
  const cta = upper(c.ctaText.trim())
  if (cb && cta) {
    const border = Math.max(1, Math.round(cb.h / 22))
    // buton metni her boyutta tek satır; sığmazsa yazı küçülür
    const font = fitFont([cta], cb.font, cb.w - border * 2 - cb.h * 0.5, cb.h, 1.1)
    body.push(
      `<div class="el ctapos" style="${box(cb)}z-index:60;${enter('up', TIMING.cta)}">` +
        `<div class="cta" style="font-size:${r(font)}px;border-width:${border}px">${esc(cta)}</div></div>`,
    )
  }

  // Parlamanın merkezi ürün alanının ortası
  const gx = Math.round(((P.area.x + P.area.w / 2) / W) * 100)
  const gy = Math.round(((P.area.y + P.area.h * 0.65) / H) * 100)
  const glowW = Math.round(Math.min(90, (P.area.w / W) * 80 + 10))
  const glowH = Math.round(Math.min(80, (P.area.h / H) * 70 + 10))
  const tagShadow = col.priceBg.length === 7 ? `${col.priceBg}66` : 'rgba(0,0,0,.4)'

  const baseCss = `
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:${col.bg}}
body{font-family:${FONT_STACK};font-weight:${BANNER_FONT.weight};color:${col.text};-webkit-font-smoothing:antialiased}
a#ad{position:absolute;inset:0;display:block;overflow:hidden;color:inherit;text-decoration:none;cursor:pointer;
  width:${W}px;height:${H}px;${size.set === 'GDN' ? 'border:1px solid rgba(255,255,255,.12)' : ''}}
.bg{position:absolute;inset:0;background:radial-gradient(ellipse ${glowW}% ${glowH}% at ${gx}% ${gy}%,${col.bg2},transparent 72%),${col.bg};background-size:cover;background-position:center}
.el{position:absolute}
.bgimg{max-width:none}
.promo,.sticker{object-fit:contain}
.partner{object-fit:contain}
.pw{filter:brightness(0) invert(1)}
.logo{object-fit:contain}
.head{display:flex;align-items:center;line-height:${HEAD_LH};white-space:nowrap}
.sub{display:flex;align-items:center;line-height:${SUB_LH};white-space:nowrap;opacity:.92;font-weight:${BANNER_FONT.mediumWeight}}
.img{object-fit:contain;object-position:center bottom;filter:drop-shadow(0 ${Math.round(H / 90) + 2}px ${Math.round(H / 45) + 4}px rgba(0,0,0,.55))}
.feats{list-style:none;line-height:1.3;text-align:center;overflow:hidden;opacity:.9}
.feats li{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.feats li:before{content:"";display:inline-block;width:.42em;height:.42em;background:${col.priceBg};margin-right:.4em;vertical-align:.08em}
.tag{display:flex;flex-direction:column;align-items:flex-start;filter:drop-shadow(0 0 .35em ${tagShadow})}
.tagrow{position:relative;z-index:1;display:flex;margin-left:1.3em;margin-bottom:-1px}
.badge{padding:.32em 1.1em .26em .7em;font-weight:700;line-height:1;white-space:nowrap;letter-spacing:.02em;
  background:${col.badgeBg};color:${col.badgeText};clip-path:polygon(0 0,calc(100% - .8em) 0,100% 100%,0 100%)}
.tagrow.solo{margin-left:0;margin-bottom:0}
.solo .badge{padding-left:1.1em;clip-path:polygon(.8em 0,calc(100% - .8em) 0,100% 100%,0 100%)}
.pricerow{display:flex;align-items:stretch}
.price{display:flex;flex-direction:column;justify-content:center;padding:.13em .34em .11em;background:${col.priceBg};color:${col.priceText};
  font-weight:700;line-height:1.15;white-space:nowrap;clip-path:polygon(0 0,calc(100% - .32em) 0,100% .32em,100% 100%,.32em 100%,0 calc(100% - .32em))}
.price.with-disc{clip-path:polygon(0 0,100% 0,100% 100%,.32em 100%,0 calc(100% - .32em))}
.old{font-size:${OLD_PRICE_SCALE}em;line-height:1.05;opacity:.75;text-decoration:line-through;text-decoration-thickness:.12em}
.disc{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:.08em .32em .08em .3em;
  background:${col.discountBg};color:${col.discountText};font-weight:700;line-height:.95;white-space:nowrap;
  clip-path:polygon(0 0,calc(100% - .32em) 0,100% .32em,100% 100%,0 100%)}
.disc .pct{font-size:${DISCOUNT_PCT_SCALE}em}
.disc .word{font-size:.3em;letter-spacing:.04em;margin-top:.15em}
.ctapos{display:flex}
.cta{flex:1;display:flex;white-space:nowrap;align-items:center;justify-content:center;text-align:center;background:${col.ctaBg};color:${col.ctaText};
  border:2px solid ${col.ctaText};font-weight:700;line-height:1.1;letter-spacing:.03em;
  animation:pulse ${TIMING.pulseDur}s ease-in-out ${TIMING.pulseStart}s ${TIMING.pulseCount}}
${Object.values(KEYFRAMES).join('\n')}
`

  return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="ad.size" content="width=${W},height=${H}">
<title>${esc(c.campaignName)} ${size.id}</title>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${BANNER_FONT.css}">
<script type="text/javascript">var clickTag = "${escJs(c.clickUrl)}";</script>
<style>${baseCss}</style>
</head>
<body>
<a id="ad" href="javascript:window.open(window.clickTag)">
${body.join('\n')}
</a>
</body>
</html>`
}

// ---------- yardımcılar ----------

/** Seçili logonun bu boyutta kullanılan parçaları ve kutuları */
/**
 * @param dy dikey kayma (yayılan yerleşim)
 * @param shifted partner logoları üst satırdayken marka logosunun sola kaymış kutusu
 */
/** Dikey logoda ikonun genişliği (yazı genişliğinin oranı) — kurumsal dikey Monster logosundan */
export const STACKED_ICON_W = 0.45
/** Dikey logoda ikon ile yazı arası boşluk (yazı yüksekliğinin oranı) */
export const STACKED_GAP = 0.34

export function logoParts(c: Campaign, size: BannerSize, dy = 0, shifted?: Rect): { key: LogoPart; rect: Rect }[] {
  const logo = getLogo(c.logoId)
  if (!logo || !size.logo) return []
  const base = shifted ?? size.logo
  const L = { ...base, y: base.y + dy }
  if (size.logoMode === 'icon') return [{ key: 'logoIcon', rect: L }]
  if (size.logoMode === 'full') return [{ key: 'logo', rect: L }]
  // stacked: ikon üstte, yazı altta; oranlar her boyutta aynı (STACKED_*), grup kutuya sığdırılıp ortalanır
  const wordA = svgAspect(logo.word)
  const iconA = svgAspect(logo.icon)
  const perW = STACKED_ICON_W / iconA + (1 + STACKED_GAP) / wordA // yazı genişliği 1 iken toplam yükseklik
  const wordW = Math.min(L.w, L.h / perW)
  const wordH = wordW / wordA
  const iconW = wordW * STACKED_ICON_W
  const iconH = iconW / iconA
  const top = L.y + (L.h - wordW * perW) / 2
  const x = L.x + (L.w - wordW) / 2
  return [
    { key: 'logoIcon', rect: { x: x + (wordW - iconW) / 2, y: top, w: iconW, h: iconH } },
    { key: 'logoWord', rect: { x, y: top + iconH + wordH * STACKED_GAP, w: wordW, h: wordH } },
  ]
}

const r = (v: number) => Math.round(v * 10) / 10
const box = (b: Rect) => `left:${r(b.x)}px;top:${r(b.y)}px;width:${r(b.w)}px;height:${r(b.h)}px;`
function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
function escJs(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/</g, '\\x3c')
}

/** Butonun kutusu: cta-row modunda (PMAX) partner logoları varken buton sol alta kayar; yayılan planda dikey konum plandan */
function ctaRect(size: BannerSize, partners: ReturnType<typeof partnerPlacement>, plan: ReturnType<typeof stackPlan>): BannerSize['cta'] {
  const ctaBase = size.cta && partners?.ctaX !== undefined ? { ...size.cta, x: partners.ctaX } : size.cta
  return ctaBase && plan ? { ...ctaBase, y: plan.ctaY } : ctaBase
}

/** Metin bloğunda yazının gerçekten kapladığı kutu (kutu içinde hizalı ve dikey ortalı) */
function inkRect(t: TextBlock, weight: number): Rect {
  const w = Math.max(...t.text.lines.map((l) => textW(l, weight))) * t.text.font
  const h = t.text.height
  return { x: t.align === 'left' ? t.x : t.x + (t.w - w) / 2, y: t.y + (t.h - h) / 2, w, h }
}

/**
 * Ek rozetin bu boyuttaki kutusu; rozet yoksa ya da bu boyutta gizliyse null.
 * Fiyat etiketleri, kampanya rozetleri, metin, logo, buton ve partner logoları engel sayılır.
 */
export function stickerBox(campaign: Campaign, baseSize: BannerSize): Rect | null {
  return badgeLayout(campaign, baseSize).sticker
}

/**
 * Ek rozetin ve kampanya rozetleri grubunun son kutuları. Ek rozet otomatik yerleşirken
 * rozetlere binmez. Kampanya rozetleri, üstlerine gelen ek rozete ya da büyütülen / kaydırılan
 * ürünlere yer açar (`promoAvoiding`). promo null → rozet grubu yerleşimdeki yerinde.
 */
export function badgeLayout(campaign: Campaign, baseSize: BannerSize): { sticker: Rect | null; promo: Rect | null } {
  const c = sizeCampaign(campaign, baseSize)
  const size = effectiveSize(c, baseSize)
  const s = settingsFor(c, size)
  // ürünler görselin gerçekten görünen alanıyla engel sayılır (kasa gibi dar görsellerde kutunun yanı boş)
  const visible = (list: ProductSlot[]) => list.map((sl) => ({ ...sl, img: visibleRect(sl.img, c.products[sl.index]?.imageAspect) }))
  const slots = layoutProducts(size, c, s)
  const promo = slots.find((sl) => sl.promo)?.promo ?? null
  const showSticker = !!campaign.sticker && s.showSticker
  if (!slots.length || (!promo && !showSticker)) return { sticker: null, promo: null }
  const plan = stackPlan(c, size, s)
  const partners = partnerPlacement(c, size, plan)
  const text = layoutText(c, size, s, plan ? plan.textY - size.headline.y : 0)
  const others: Rect[] = [
    ...logoParts(c, size, plan && size.logo ? plan.logoY - size.logo.y : 0, partners?.logo ?? undefined).map((p) => p.rect),
    partners?.box ?? null,
    text.head ? inkRect(text.head, BANNER_FONT.weight) : null,
    text.sub ? inkRect(text.sub, BANNER_FONT.mediumWeight) : null,
    upper(c.ctaText.trim()) ? ctaRect(size, partners, plan) : null,
  ].filter((r): r is Rect => !!r)
  const tags = (list: typeof slots) => list.map((sl) => tagRect(c, size, sl)).filter((r): r is Rect => !!r)

  let sticker: Rect | null = null
  if (showSticker) {
    // ek rozetin otomatik yeri ürünlerin kaydırılmamış konumundan bulunur: ürün konumu
    // değiştirilince rozet yerinde kalır (ürün rozetten uzaklaştırılabilir)
    const home = layoutProducts(size, c, { ...s, productX: 0, productY: 0 })
    const fixed = [...tags(home), ...others]
    // tek ürünlü dikey yerleşimde ek rozet plandaki yerinde (boyutu planda; kayma burada)
    sticker = plan?.sticker
      ? { ...plan.sticker, x: plan.sticker.x + s.stickerX, y: plan.sticker.y + s.stickerY }
      : stickerRect(size.width, size.height, visible(home), promo ? [...fixed, promo] : fixed, campaign.stickerAspect ?? 1, s)
  }
  // rozetler ek rozete ve ürünlere yer açar; etiketler, metin, logo, buton engel
  const promoAt = promo && promoAvoiding(promo, sticker, visible(slots).map((sl) => sl.img), [...tags(slots), ...others], size.width, size.height)
  return { sticker, promo: promoAt }
}

/** Bir boyutta her ürün görselinin ekranda kapladığı en büyük alan (export'ta yeniden boyutlandırma için) */
export function maxImageBox(campaign: Campaign, baseSize: BannerSize): { w: number; h: number } {
  const c = sizeCampaign(campaign, baseSize)
  const size = effectiveSize(c, baseSize)
  const slots = layoutProducts(size, c, settingsFor(c, size))
  const w = Math.max(1, ...slots.map((s) => s.img.w))
  const h = Math.max(1, ...slots.map((s) => s.img.h))
  return { w: Math.ceil(w), h: Math.ceil(h) }
}
