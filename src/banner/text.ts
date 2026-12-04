import type { BannerSize, Campaign, SizeSettings } from '../types'

/**
 * Başlık ve alt metin yerleşimi: satırlara bölme, yazı boyutu, ölçüm.
 *
 * Otomatik modda metin 1, 2 ve 3 satır olarak dengeli bölünür; başlıkta kutuya
 * en büyük yazıyı sığdıran bölme seçilir, alt metinde boyutun önerilen yazı
 * boyutunda sığan en az satır. Elle satır sayısı ya da yazı boyutu verilirse o
 * kullanılır; sığmazsa metin küçültülür, alanın dışına taşmaz. Elle yazı boyutunda
 * satır otomatikse 3 satır sınırı yoktur: metin o boyutta gerektiği kadar satıra akar.
 */

/**
 * Banner fontu. GDN, ZIP içinde font dosyasına izin vermez; tek izinli dış
 * kaynak Google Fonts olduğu için font oradan bağlanır.
 */
export const BANNER_FONT = {
  family: 'Saira Semi Condensed',
  /** başlık, buton, fiyat etiketi: Bold */
  weight: 700,
  /** alt metin: Medium */
  mediumWeight: 500,
  css: 'https://fonts.googleapis.com/css2?family=Saira+Semi+Condensed:wght@500;700&display=swap',
}

export const HEAD_LH = 1.04
export const SUB_LH = 1.25
export const MAX_LINES = 3
/** ölçüm hatalarına karşı genişlik payı */
const WIDTH_SAFETY = 0.97
/** otomatik başlıkta bir satır daha eklemek için gereken en az büyüme */
const MORE_LINES_GAIN = 1.1
/** akışlı boyutlarda elle seçilen metnin, otomatik yükseklik sınırını en fazla aşabileceği kat */
const MANUAL_HEIGHT_ALLOWANCE = 1.6

export const upper = (s: string) => s.toLocaleUpperCase('tr-TR')

/** Banner fontunun bu ağırlığı sayfada gerçekten yüklendi mi (check() tanımsız fontta da true döner) */
export function bannerFontLoaded(weight: number = BANNER_FONT.weight): boolean {
  if (typeof document === 'undefined' || !document.fonts) return false
  return [...document.fonts].some(
    (f) => f.family.replace(/['"]/g, '') === BANNER_FONT.family && f.weight === String(weight) && f.status === 'loaded',
  )
}

/** Font yüklenmeden önce kullanılan tahmini karakter genişlikleri (em, Saira Semi Condensed Bold) */
function charW(ch: string): number {
  if (' ,.:;!\'|'.includes(ch)) return 0.24
  if ('Iİ'.includes(ch)) return 0.26
  if ('MW'.includes(ch)) return 0.78
  if ('J'.includes(ch)) return 0.46
  if (/[0-9]/.test(ch)) return 0.52
  if ('%&'.includes(ch)) return 0.7
  if (/[a-zçğıöşü]/.test(ch)) return 0.5
  return 0.58
}

let measureCtx: CanvasRenderingContext2D | null | undefined
/** Metnin 1px yazı boyutundaki genişliği; font yüklüyse canvas ile gerçek ölçüm */
export function textW(s: string, weight: number = BANNER_FONT.weight): number {
  const spec = `${weight} 100px '${BANNER_FONT.family}'`
  if (bannerFontLoaded(weight)) {
    if (measureCtx === undefined) measureCtx = document.createElement('canvas').getContext('2d')
    if (measureCtx) {
      measureCtx.font = spec
      return measureCtx.measureText(s).width / 100
    }
  }
  return [...s].reduce((t, ch) => t + charW(ch), 0)
}

/** Satırların kutuya sığacağı en büyük yazı boyutu (en fazla `max`) */
export function fitFont(lines: string[], max: number, w: number, h: number, lh: number, weight: number = BANNER_FONT.weight): number {
  const widest = Math.max(...lines.map((l) => textW(l, weight)), 0.01)
  return Math.max(4, Math.min(max, (w * WIDTH_SAFETY) / widest, h / (lines.length * lh)))
}

/** Kelimeleri n satıra en dengeli (en geniş satırı en kısa) şekilde böler */
function balancedSplit(words: string[], n: number, weight: number): string[] {
  if (n <= 1 || words.length <= 1) return [words.join(' ')]
  n = Math.min(n, words.length)
  let best: string[] = []
  let bestW = Infinity
  // kelimeler arası n-1 kesme noktasının tüm kombinasyonları (kelime sayısı az)
  const walk = (start: number, left: number, acc: string[]) => {
    if (left === 1) {
      const lines = [...acc, words.slice(start).join(' ')]
      const widest = Math.max(...lines.map((l) => textW(l, weight)))
      if (widest < bestW) {
        bestW = widest
        best = lines
      }
      return
    }
    for (let end = start + 1; end <= words.length - left + 1; end++) {
      walk(end, left - 1, [...acc, words.slice(start, end).join(' ')])
    }
  }
  walk(0, n, [])
  return best
}

/** Kelimeleri sırayla, satır genişliği `maxW` (1px yazı boyutunda) aşılmadan satırlara dizer */
function wrapWords(words: string[], maxW: number, weight: number): string[] {
  const lines: string[] = []
  let cur = ''
  for (const word of words) {
    const next = cur ? `${cur} ${word}` : word
    if (cur && textW(next, weight) > maxW) {
      lines.push(cur)
      cur = word
    } else cur = next
  }
  if (cur) lines.push(cur)
  return lines
}

export interface TextOptions {
  /** otomatikte en büyük yazı boyutu; 'prefer' modunda önerilen boyut */
  font: number
  w: number
  /** otomatik moddaki yükseklik sınırı */
  h: number
  /** elle seçimlerde yükseklik sınırı */
  hardH: number
  lh: number
  /** 0 = otomatik */
  lines: number
  /** 0 = otomatik */
  fontSize: number
  /** 'max' → en büyük yazıyı veren satır sayısı (başlık); 'prefer' → önerilen boyutta sığan en az satır (alt metin) */
  mode: 'max' | 'prefer'
  /** font ağırlığı (ölçüm için); varsayılan Bold */
  weight?: number
}

export interface ArrangedText {
  lines: string[]
  font: number
  height: number
  /** elle istenen yazı boyutu sığmadıysa istenen değer */
  shrunkFrom: number | null
}

/**
 * Metni satırlara böler ve yazı boyutunu belirler. Kullanıcının Enter ile
 * yaptığı bölme, aynı satır sayısı denendiğinde öncelikli kullanılır.
 */
export function arrangeText(text: string, o: TextOptions): ArrangedText | null {
  const userLines = text.split('\n').map((l) => l.trim()).filter(Boolean)
  if (!userLines.length) return null
  const words = userLines.join(' ').split(/\s+/)
  const maxN = Math.min(MAX_LINES, words.length)
  const weight = o.weight ?? BANNER_FONT.weight
  const candidate = (n: number) => (n === userLines.length ? userLines : balancedSplit(words, n, weight))
  const fit = (lines: string[], max: number, h: number) => fitFont(lines, max, o.w, h, o.lh, weight)
  const done = (lines: string[], font: number, requested: number | null): ArrangedText => ({
    lines,
    font,
    height: lines.length * font * o.lh,
    shrunkFrom: requested && font < requested - 0.05 ? requested : null,
  })

  // satır sayısı elle seçildi
  if (o.lines > 0) {
    const lines = candidate(Math.min(o.lines, maxN))
    const want = o.fontSize || o.font
    return done(lines, fit(lines, want, o.hardH), o.fontSize || null)
  }

  // yazı boyutu elle seçildi ya da alt metin: bu boyutta sığan en az satır
  if (o.fontSize > 0 || o.mode === 'prefer') {
    const want = o.fontSize || o.font
    const limitH = o.fontSize ? o.hardH : o.h
    // elle boyutta satır sınırı yok: Enter ile 3'ten fazla satır yazıldıysa ya da metin 3 satıra
    // bu boyutta sığmıyorsa kelimeler genişliğe göre gerektiği kadar satıra akar. En uzun kelime
    // genişliğe sığmıyorsa o boyuta inilir; yükseklik sığmazsa küçülür.
    const freeWrap = () => {
      const longest = Math.max(...words.map((wd) => textW(wd, weight)), 0.01)
      const f0 = Math.min(want, (o.w * WIDTH_SAFETY) / longest)
      const lines = userLines.flatMap((l) => wrapWords(l.split(/\s+/), (o.w * WIDTH_SAFETY) / f0, weight))
      return done(lines, fit(lines, want, limitH), o.fontSize)
    }
    if (o.fontSize > 0 && userLines.length > MAX_LINES) return freeWrap()
    for (let n = 1; n <= maxN; n++) {
      const lines = candidate(n)
      if (fit(lines, want, limitH) >= want - 0.05) return done(lines, want, o.fontSize || null)
    }
    if (o.fontSize > 0 && words.length > maxN) return freeWrap()
    // hiçbiri sığmadı: en çok satırla, sığacak boyuta küçült
    let best: ArrangedText | null = null
    for (let n = 1; n <= maxN; n++) {
      const lines = candidate(n)
      const f = fit(lines, want, limitH)
      if (!best || f > best.font) best = done(lines, f, o.fontSize || null)
    }
    return best
  }

  // tamamen otomatik: en büyük yazıyı veren satır sayısı (fazla satır ancak belirgin büyütüyorsa)
  let best: ArrangedText | null = null
  for (let n = 1; n <= maxN; n++) {
    const lines = candidate(n)
    const f = fit(lines, o.font, o.h)
    if (!best || f > best.font * MORE_LINES_GAIN) best = done(lines, f, null)
  }
  return best
}

export interface TextBlock {
  x: number
  y: number
  w: number
  h: number
  align: 'left' | 'center'
  text: ArrangedText
}

export interface TextLayout {
  head: TextBlock | null
  sub: TextBlock | null
  /** akışlı boyutlarda metin bloğunun alt kenarı (ürün alanı buradan sonra başlar) */
  bottom: number | null
}

/**
 * Başlık ve alt metnin bu boyuttaki yerleşimi. Akışlı boyutlarda (textFlow)
 * alt metin başlığın hemen altına gelir ve ürün alanı metin bloğunun altından
 * başlar; diğerlerinde metin kendi sabit kutusunda dikey ortalanır.
 * @param dy metin bloğunun boyuttaki tasarım konumuna göre dikey kayması (tek ürünlü kule planı)
 */
export function layoutText(c: Campaign, size: BannerSize, s: SizeSettings, dy = 0): TextLayout {
  const hb = size.headline
  const flow = size.textFlow
  const headText = arrangeText(upper(c.headline), {
    font: hb.font,
    w: hb.w,
    h: hb.h,
    hardH: flow ? hb.h * MANUAL_HEIGHT_ALLOWANCE : hb.h,
    lh: HEAD_LH,
    lines: s.headLines,
    fontSize: s.headFont,
    mode: 'max',
  })
  const head: TextBlock | null = headText
    ? { x: hb.x, y: hb.y + dy, w: hb.w, h: flow ? headText.height : hb.h, align: hb.align, text: headText }
    : null

  let sub: TextBlock | null = null
  const sb = size.sub
  if (sb && c.subline.trim()) {
    const subText = arrangeText(c.subline, {
      font: sb.font,
      w: sb.w,
      h: sb.h,
      hardH: flow ? sb.h * MANUAL_HEIGHT_ALLOWANCE : sb.h,
      lh: SUB_LH,
      lines: s.subLines,
      fontSize: s.subFont,
      mode: 'prefer',
      weight: BANNER_FONT.mediumWeight,
    })
    if (subText) {
      const y = flow ? (head ? head.y + head.h + sb.gap : hb.y + dy) : sb.y + dy
      sub = { x: sb.x, y, w: sb.w, h: flow ? subText.height : sb.h, align: sb.align, text: subText }
    }
  }

  // başlık + alt metin bloğu gerçek yüksekliğiyle metin bandında (başlık kutusunun üstünden
  // alt metin kutusunun altına) dikeyde ortalanır; alt metin yoksa başlık tek başına ortalanır
  if (size.textCenter && head) {
    const subGap = sub && sb ? sb.gap : 0
    const total = head.text.height + (sub ? subGap + sub.text.height : 0)
    const bandBottom = sb ? sb.y + sb.h : hb.y + hb.h
    head.y = hb.y + (bandBottom - hb.y - total) / 2 + dy
    head.h = head.text.height
    if (sub) {
      sub.y = head.y + head.h + subGap
      sub.h = sub.text.height
    }
  }

  const last = sub ?? head
  return { head, sub, bottom: flow ? (last ? last.y + last.h : hb.y + dy) : null }
}
