import type { Campaign } from '../types'
import { exampleCampaign } from './defaults'

/**
 * Proje deposu. Her kampanya bir proje olarak tarayıcının IndexedDB'sinde
 * (görseller dahil) saklanır; localStorage'ın ~5 MB sınırı görselleri
 * taşıyamadığı için IndexedDB kullanılır. Açık projenin kimliği localStorage'da
 * tutulur. Projeler .json dosyası olarak dışa aktarılıp geri açılabilir.
 */

export interface Project {
  id: string
  name: string
  updatedAt: number
  campaign: Campaign
}

const DB_NAME = 'gdn-banner-studio'
const STORE = 'projects'
const CURRENT_KEY = 'gdn-banner-studio:current'
/** projelerden önceki tek kampanyalık kayıt (ilk açılışta projeye taşınır) */
const LEGACY_KEY = 'gdn-banner-studio:v2'
const FILE_APP = 'gdn-banner-studio'

let dbPromise: Promise<IDBDatabase> | null = null
function db(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((res, rej) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' })
    req.onsuccess = () => res(req.result)
    req.onerror = () => rej(req.error)
  })
  return dbPromise
}

function request<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return db().then(
    (d) =>
      new Promise<T>((res, rej) => {
        const req = run(d.transaction(STORE, mode).objectStore(STORE))
        req.onsuccess = () => res(req.result)
        req.onerror = () => rej(req.error)
      }),
  )
}

/** Son değişikliğe göre (yeniden eskiye) tüm projeler */
export async function listProjects(): Promise<Project[]> {
  const all = await request<Project[]>('readonly', (s) => s.getAll())
  return all.sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function getProject(id: string): Promise<Project | null> {
  const p = await request<Project | undefined>('readonly', (s) => s.get(id))
  return p ? { ...p, campaign: normalizeCampaign(p.campaign) } : null
}

export const putProject = (p: Project) => request('readwrite', (s) => s.put(p)).then(() => undefined)
export const deleteProject = (id: string) => request('readwrite', (s) => s.delete(id)).then(() => undefined)

export const newProjectId = () => `prj-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

export function currentProjectId(): string | null {
  try {
    return localStorage.getItem(CURRENT_KEY)
  } catch {
    return null
  }
}
export function setCurrentProjectId(id: string) {
  try {
    localStorage.setItem(CURRENT_KEY, id)
  } catch {
    /* depolama yok: bir sonraki açılışta en son değişen proje açılır */
  }
}

/** Eksik alanları örnek kampanyadan tamamlar (eski kayıtlar ve dosyalar için) */
export function normalizeCampaign(raw: Partial<Campaign> & { promoId?: string }): Campaign {
  const ex = exampleCampaign()
  // eski kayıtlarda tek rozet vardı (promoId)
  const { promoId, ...rest } = raw
  const promoIds = rest.promoIds ?? (promoId !== undefined ? (promoId ? [promoId] : []) : ex.promoIds)
  return {
    ...ex,
    ...rest,
    promoIds,
    // partner logoları sonradan eklendi: eski projelerde kapalı başlar
    partnerIds: rest.partnerIds ?? [],
    windowsColor: rest.windowsColor ?? 'auto',
    tagMode: rest.tagMode ?? 'full',
    sticker: rest.sticker ?? null,
    stickerAspect: rest.stickerAspect ?? null,
    colors: { ...ex.colors, ...raw.colors },
    products: (raw.products ?? ex.products).map((p) => ({ ...p, oldPrice: p.oldPrice ?? '', discount: p.discount ?? '' })),
    sizeSettings: raw.sizeSettings ?? {},
  }
}

/** Projelerden önceki tek kampanyalık kayıt (varsa) */
export function legacyCampaign(): Campaign | null {
  try {
    const raw = localStorage.getItem(LEGACY_KEY)
    return raw ? normalizeCampaign(JSON.parse(raw)) : null
  } catch {
    return null
  }
}

let initialProject: Promise<Project> | null = null
/**
 * Açılışta yüklenecek proje: son açık proje → en son değişen → eski kayıt → örnek.
 * Aynı anda birden çok çağrılırsa (ör. React geliştirme modunda) tek bir yükleme yapılır,
 * böylece ilk açılışta çift proje oluşmaz.
 */
export function openInitialProject(): Promise<Project> {
  initialProject ??= findInitialProject()
  return initialProject
}

async function findInitialProject(): Promise<Project> {
  const id = currentProjectId()
  const current = id ? await getProject(id) : null
  if (current) return current
  const [latest] = await listProjects()
  if (latest) return { ...latest, campaign: normalizeCampaign(latest.campaign) }
  const campaign = legacyCampaign() ?? exampleCampaign()
  const p: Project = { id: newProjectId(), name: campaign.campaignName, updatedAt: Date.now(), campaign }
  await putProject(p)
  return p
}

/** Projeyi (görseller dahil) tek bir .json dosyasına çevirir */
export function projectFile(c: Campaign): Blob {
  const data = { app: FILE_APP, version: 1, savedAt: new Date().toISOString(), campaign: c }
  return new Blob([JSON.stringify(data)], { type: 'application/json' })
}

/** .json proje dosyasını okur; uygulamaya ait değilse hata verir */
export async function readProjectFile(file: File): Promise<Campaign> {
  let data: { app?: string; campaign?: Partial<Campaign> }
  try {
    data = JSON.parse(await file.text())
  } catch {
    throw new Error('Dosya okunamadı (geçerli bir JSON değil)')
  }
  if (data.app !== FILE_APP || !data.campaign) throw new Error('Bu dosya bir Laptop GDN Stüdyosu projesi değil')
  return normalizeCampaign(data.campaign)
}
