import omurBoyuBakim from '../assets/badges/omur-boyu-bakim.png?inline'

/**
 * Banner'da seçilebilecek kampanya rozetleri (ör. "Ömür boyu ücretsiz bakım").
 * Rozet yalnızca tek ürünlü banner'larda, boyutun `single` yerleşimindeki yere
 * konur.
 *
 * Yeni rozet eklemek: görseli src/assets/badges/ altına koy (şeffaf PNG ya da
 * SVG, kenarlarına kadar kırpılmış) ve buraya ekle; `aspect` genişlik / yükseklik.
 */
export interface PromoDef {
  id: string
  label: string
  /** data URL */
  src: string
  aspect: number
}

export const PROMOS: PromoDef[] = [
  { id: 'omur-boyu-bakim', label: 'Ömür boyu ücretsiz bakım', src: omurBoyuBakim, aspect: 976 / 845 },
]

export const getPromo = (id: string | null | undefined) => PROMOS.find((p) => p.id === id) ?? null
