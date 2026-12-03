import intelCore7 from '../assets/partners/intel-core-7.png'
import windows11 from '../assets/partners/windows-11.png'
import type { Campaign } from '../types'
import { rowAspect, splitRow, type RowItem } from './promos'

/**
 * Partner logoları (Intel rozetleri, Windows 11). Sıra sabittir: önce Intel
 * rozetleri, sonra Windows. Açık olanlar marka logosunun karşısına (çoğu boyutta
 * üst sağ), dar boyutlarda butonun üstüne ya da bir köşeye yan yana dizilir;
 * yer olmayan boyutlarda gösterilmez (sizes.ts `partners`).
 *
 * Yeni logo: görseli src/assets/partners/ altına koy ve listeye istenen sıraya ekle.
 * `scale` optik dengeyi ayarlar: Windows yazılı logosu kare Intel rozetiyle aynı
 * boyda görünsün diye daha alçak tutulur.
 */
export interface PartnerDef extends RowItem {
  id: string
  label: string
  src: string
  /** true → banner'da arka plana göre beyaz ya da mavi (orijinal) gösterilir */
  recolor?: boolean
  /** tek başına açıkken kullanılan optik ölçek (yanında kare rozet yokken biraz büyür) */
  soloScale?: number
}

export const PARTNERS: PartnerDef[] = [
  { id: 'intel-core-7', label: 'Intel Core 7', src: intelCore7, aspect: 1, scale: 1 },
  { id: 'windows-11', label: 'Windows 11', src: windows11, aspect: 1158 / 217, scale: 0.42, soloScale: 0.62, recolor: true },
]

/** Yan yana partner logoları arası boşluk (logo yüksekliğinin oranı) */
export const PARTNER_GAP = 0.3

/**
 * Kampanyada açık partner logoları, sabit sırayla; tek logo açıksa `soloScale` uygulanır.
 * @param soloK boyuta özel çarpan (sizes.ts `partners.soloK`)
 */
export function activePartners(ids: readonly string[] | undefined, soloK = 1): PartnerDef[] {
  const items = PARTNERS.filter((p) => ids?.includes(p.id))
  return items.length === 1 && items[0].soloScale ? [{ ...items[0], scale: items[0].soloScale * soloK }] : items
}

// Ölçek sabit: Windows tek başına açıkken de Intel rozetinin yanındaki boyunda kalır
// (grubu doldurmak için büyümez); grup yüksekliği kare rozetin yüksekliğidir.
export const partnerRowAspect = (items: PartnerDef[]) => rowAspect(items, PARTNER_GAP, true)
export const splitPartnerRow = (group: { x: number; y: number; w: number; h: number }, items: PartnerDef[]) =>
  splitRow(group, items, PARTNER_GAP, true)

/** #rrggbb rengin göreli parlaklığı (0 koyu – 1 açık) */
function luminance(hex: string): number {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return 0
  const n = parseInt(m[1], 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Windows logosunun rengi: otomatikte koyu zeminde beyaz, açık zeminde mavi */
export function windowsIsWhite(c: Campaign): boolean {
  if (c.windowsColor === 'white') return true
  if (c.windowsColor === 'blue') return false
  return luminance(c.colors.bg) < 0.4
}
