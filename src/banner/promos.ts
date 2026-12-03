import garanti4Yil from '../assets/badges/garanti-4-yil.png'
import omurBoyuBakim from '../assets/badges/omur-boyu-bakim.png'
import tamSistemGarantisi from '../assets/badges/tam-sistem-garantisi.png'

/**
 * Banner'da gösterilebilecek kampanya rozetleri. Sıra sabittir: banner'da açık
 * olan rozetler her zaman bu sırayla, yan yana dizilir (ör. 4 Yıl + ÖBB, ya da
 * ÖBB + TSG). Rozetler yalnızca tek ürünlü banner'larda, boyutun `single`
 * yerleşimindeki yere konur.
 *
 * Yeni rozet eklemek: görseli src/assets/badges/ altına koy (şeffaf PNG ya da
 * SVG, kenarlarına kadar kırpılmış) ve listeye istenen sıraya ekle; `aspect`
 * genişlik / yükseklik. Görseller uygulamaya gömülmez, ayrı dosya olarak sunulur.
 */
export interface PromoDef {
  id: string
  label: string
  /** görselin adresi */
  src: string
  aspect: number
  /**
   * Optik ölçek (1 = grubun tam yüksekliği). Aynı yükseklikte daha iri görünen
   * rozetler (parlak renk, beyaz çerçeve, dolu şekil) biraz küçültülür ki yan yana
   * aynı boyda algılansınlar; küçülen rozet dikeyde ortalanır.
   */
  scale: number
}

export const PROMOS: PromoDef[] = [
  { id: 'garanti-4-yil', label: '4 Yıl Garanti', src: garanti4Yil, aspect: 805 / 805, scale: 1 },
  { id: 'omur-boyu-bakim', label: 'Ömür Boyu Ücretsiz Bakım', src: omurBoyuBakim, aspect: 929 / 804, scale: 0.9 },
  { id: 'tam-sistem-garantisi', label: 'Tam Sistem Garantisi', src: tamSistemGarantisi, aspect: 810 / 805, scale: 0.88 },
]

/** Yan yana rozetler arası boşluk (rozet yüksekliğinin oranı) */
export const PROMO_GAP = 0.08

/** Kampanyada açık olan rozetler, sabit sırayla */
export const activePromos = (ids: readonly string[] | undefined): PromoDef[] =>
  PROMOS.filter((p) => ids?.includes(p.id))

// ---------- yan yana dizilen görsel grubu (rozetler ve partner logoları ortak kullanır) ----------

export interface RowItem {
  aspect: number
  /** optik ölçek (1 = grubun tam yüksekliği) */
  scale: number
}
type Box = { x: number; y: number; w: number; h: number }

/**
 * Grubun yüksekliği hangi ölçeğe karşılık gelir: `fixed` → her zaman 1 (öğe tek başına
 * da kendi optik boyunda kalır); aksi halde açık öğelerin en büyük ölçeği (kalan öğeler alanı doldurur).
 */
const rowScale = (items: RowItem[], fixed: boolean) => (fixed ? 1 : Math.max(...items.map((p) => p.scale)))

/** Yan yana dizilmiş grubun en/boy oranı; gap öğe yüksekliğinin oranı */
export const rowAspect = (items: RowItem[], gap: number, fixed = false) =>
  (items.reduce((t, p) => t + p.aspect * p.scale, 0) + gap * Math.max(0, items.length - 1)) / rowScale(items, fixed)

/** Grup kutusunu öğelerin kutularına böler (soldan sağa, sırayla); küçülen öğe dikeyde ortalanır */
export function splitRow<T extends RowItem>(group: Box, items: T[], gap: number, fixed = false): { item: T; rect: Box }[] {
  // h: ölçeği 1 olan öğenin yüksekliği; grup kutusunun yüksekliği rowScale'e karşılık gelir
  const h = group.w / rowAspect(items, gap, fixed) / rowScale(items, fixed)
  const cy = group.y + group.h / 2
  let x = group.x
  return items.map((item) => {
    const ph = h * item.scale
    const rect = { x, y: cy - ph / 2, w: ph * item.aspect, h: ph }
    x += rect.w + h * gap
    return { item, rect }
  })
}

/** Yan yana dizilmiş rozet grubunun en/boy oranı */
export const promoGroupAspect = (promos: PromoDef[]) => rowAspect(promos, PROMO_GAP)

/** Rozet grubu kutusunu, içindeki rozetlerin kutularına böler (soldan sağa, sabit sırayla) */
export const splitPromoGroup = (group: Box, promos: PromoDef[]) =>
  splitRow(group, promos, PROMO_GAP).map(({ item, rect }) => ({ promo: item, rect }))
