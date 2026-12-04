import { toBlob } from 'html-to-image'
import type { BannerSize, Campaign } from '../types'
import { BANNER_FONT, renderBanner, type AssetKey } from '../banner/renderBanner'
import { activePromos } from '../banner/promos'
import { activePartners } from '../banner/partners'
import { logoSrc, productSrc } from './buildZip'

/** Görsel anahtarlarını data URL'lere çevirir (önizleme ve PNG çıktısı) */
export const dataResolver = (c: Campaign) => (k: AssetKey) => {
  if (k === 'bg') return c.background
  if (k === 'sticker') return c.sticker
  if (k.startsWith('promo')) return activePromos(c.promoIds)[Number(k.slice(5))]?.src ?? null
  if (k.startsWith('partner')) return activePartners(c.partnerIds)[Number(k.slice(7))]?.src ?? null
  if (k === 'logo' || k === 'logoIcon' || k === 'logoWord') return logoSrc(c, k)
  return productSrc(c, Number(k.slice(1)))
}

let fontCss: Promise<string> | null = null
/**
 * Banner fontunun @font-face kuralları, font dosyaları data URL olarak gömülü.
 * html-to-image Google Fonts'u kendisi gömemediği için PNG'ye bu CSS verilir.
 */
function bannerFontCss(): Promise<string> {
  fontCss ??= (async () => {
    const css = await (await fetch(BANNER_FONT.css)).text()
    const urls = [...new Set([...css.matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]))]
    const data = await Promise.all(
      urls.map(async (u) => {
        const blob = await (await fetch(u)).blob()
        return new Promise<string>((res, rej) => {
          const r = new FileReader()
          r.onload = () => res(r.result as string)
          r.onerror = () => rej(r.error)
          r.readAsDataURL(blob)
        })
      }),
    )
    return urls.reduce((out, u, i) => out.split(u).join(data[i]), css)
  })().catch((e) => {
    fontCss = null
    throw e
  })
  return fontCss
}

/** Animasyonları kapatır: PNG banner'ın son karesini gösterir */
const STILL = '<style>*,*:before,*:after{animation:none!important;transition:none!important}</style>'

/**
 * Banner'ın son karesini PNG'ye çevirir. Banner gizli bir iframe'de açılır,
 * font ve görseller yüklenince html-to-image ile çizilir. Banner fontu
 * `bannerFontCss` ile PNG'ye gömülür.
 */
export async function renderPng(c: Campaign, size: BannerSize): Promise<Blob> {
  const html = renderBanner(c, size, dataResolver(c)).replace('</head>', `${STILL}</head>`)
  const iframe = document.createElement('iframe')
  iframe.setAttribute('aria-hidden', 'true')
  iframe.style.cssText = `position:fixed;left:-${size.width + 200}px;top:0;width:${size.width}px;height:${size.height}px;border:0;pointer-events:none`
  document.body.appendChild(iframe)
  try {
    await new Promise<void>((res) => {
      iframe.onload = () => res()
      iframe.srcdoc = html
    })
    const doc = iframe.contentDocument!
    await doc.fonts.ready
    await Promise.all([...doc.images].map((img) => img.decode().catch(() => undefined)))
    const blob = await toBlob(doc.body, {
      width: size.width,
      height: size.height,
      pixelRatio: 1,
      backgroundColor: c.colors.bg,
      fontEmbedCSS: await bannerFontCss(),
    })
    if (!blob) throw new Error(`${size.id} PNG oluşturulamadı`)
    return blob
  } finally {
    iframe.remove()
  }
}
