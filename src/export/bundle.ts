import JSZip from 'jszip'
import type { BannerSize, Campaign } from '../types'
import { sizeDims } from '../banner/sizes'
import { buildSizeZip, slug, type SizeResult } from './buildZip'
import { renderPng } from './png'

/** Dosya adı (uzantısız): [kampanyaadı]_[türü]_[ebatı], ör. "yaz-kampanyasi_sm_1080x1920" */
export const fileBase = (c: Campaign, s: BannerSize) =>
  `${slug(c.campaignName) || 'kampanya'}_${s.set.toLowerCase()}_${sizeDims(s)}`

/** Toplu çıktının kök klasörü: kampanya adı (dosya sisteminde yasak karakterler temizlenir) */
export const rootFolder = (c: Campaign) => c.campaignName.trim().replace(/[\\/:*?"<>|]+/g, '-') || 'Kampanya'

/**
 * Tüm setlerin toplu çıktısı:
 *   Kampanya Adı/GDN/[kampanya]_gdn_300x250.zip + .png
 *   Kampanya Adı/SM/[kampanya]_sm_1080x1080.png
 *   Kampanya Adı/PMAX/[kampanya]_pmax_1200x628.png
 */
export async function buildCampaignBundle(
  c: Campaign,
  sizes: BannerSize[],
  onProgress?: (done: number, total: number) => void,
): Promise<{ results: SizeResult[]; bundle: Blob }> {
  const outer = new JSZip()
  const root = rootFolder(c)
  const results: SizeResult[] = []
  const total = sizes.length + sizes.filter((s) => s.set === 'GDN').length
  let done = 0
  for (const s of sizes) {
    const dir = `${root}/${s.set}/${fileBase(c, s)}`
    if (s.set === 'GDN') {
      const r = await buildSizeZip(c, s)
      results.push(r)
      outer.file(`${dir}.zip`, r.zip)
      onProgress?.(++done, total)
    }
    outer.file(`${dir}.png`, await renderPng(c, s))
    onProgress?.(++done, total)
  }
  // PNG ve ZIP'ler zaten sıkıştırılmış; dış ZIP sadece paketler
  const bundle = await outer.generateAsync({ type: 'blob', compression: 'STORE' })
  return { results, bundle }
}
