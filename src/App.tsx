import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Campaign, Product, SizeSet, SizeSettings } from './types'
import { MAX_PRODUCTS } from './types'
import { SETS, SIZES } from './banner/sizes'
import { BANNER_FONT, bannerFontLoaded, renderBanner } from './banner/renderBanner'
import { effectiveSize, isCustomized, settingsFor, sizeCampaign } from './banner/layout'
import { layoutText } from './banner/text'
import { buildSizeZip, kb, slug, type SizeResult } from './export/buildZip'
import { buildCampaignBundle, fileBase } from './export/bundle'
import { dataResolver, renderPng } from './export/png'
import { LOGOS, getLogo } from './banner/logos'
import { PROMOS } from './banner/promos'
import { PARTNERS, windowsIsWhite } from './banner/partners'
import { emptyProduct, exampleCampaign } from './state/defaults'
import {
  deleteProject,
  getProject,
  listProjects,
  newProjectId,
  openInitialProject,
  projectFile,
  putProject,
  readProjectFile,
  setCurrentProjectId,
  type Project,
} from './state/projects'
import { ProjectsDialog } from './components/ProjectsDialog'
import { saveFile } from './lib/download'
import { loadImage } from './export/images'
import { ImageField } from './components/ImageField'
import { ProductCard } from './components/ProductCard'
import { PreviewCard } from './components/PreviewCard'
import { SizeInspector } from './components/SizeInspector'

/** yüklenen ürün görsellerinin en/boy oranı (görsel → oran) */
const aspectCache = new Map<string, number>()

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

const previewResolver = dataResolver

export default function App() {
  const [c, setCampaign] = useState<Campaign>(exampleCampaign)
  /** açık projenin kimliği; proje deposu yüklenene kadar null */
  const [projectId, setProjectId] = useState<string | null>(null)
  const [savedAt, setSavedAt] = useState<number | null>(null)
  const [saveError, setSaveError] = useState(false)
  const [showProjects, setShowProjects] = useState(false)
  const [projectsVersion, setProjectsVersion] = useState(0)
  /** projeden yüklenen (henüz değiştirilmemiş) kampanya: tekrar kaydedilmez */
  const loadedRef = useRef<Campaign | null>(null)
  const [replay, setReplay] = useState(0)
  // Düzenleme başlayınca önizlemeler animasyonu yeniden oynatmadan son kareyi
  // gösterir; "Animasyonu tekrar oynat" ile animasyon yeniden açılır.
  const [animate, setAnimate] = useState(true)
  const setC: typeof setCampaign = (v) => {
    setAnimate(false)
    setCampaign(v)
  }
  const replayAll = () => {
    setAnimate(true)
    setReplay((r) => r + 1)
  }
  const [results, setResults] = useState<Record<string, SizeResult>>({})
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<string>('')

  const debounced = useDebounced(c, 300)

  // Banner fontu yüklenince başlıklar gerçek ölçüyle yeniden sığdırılır
  const [fontReady, setFontReady] = useState(() => bannerFontLoaded(BANNER_FONT.weight) && bannerFontLoaded(BANNER_FONT.mediumWeight))
  useEffect(() => {
    if (fontReady) return
    const load = (w: number) => document.fonts.load(`${w} 16px '${BANNER_FONT.family}'`, 'AaĞğŞşİıÇçÖöÜü')
    Promise.all([load(BANNER_FONT.weight), load(BANNER_FONT.mediumWeight)]).then(() => setFontReady(true), () => {})
  }, [fontReady])

  // Otomatik kayıt: düzenleme durulunca (debounced === c) açık projeye yazılır.
  // Proje değişirken debounced bir an eski projeyi gösterir; c'ye eşit olmadığı için yazılmaz.
  useEffect(() => {
    if (!projectId || debounced !== c || debounced === loadedRef.current) return
    const now = Date.now()
    putProject({ id: projectId, name: debounced.campaignName, updatedAt: now, campaign: debounced }).then(
      () => {
        setSavedAt(now)
        setSaveError(false)
      },
      () => setSaveError(true),
    )
  }, [debounced, c, projectId])
  // İçerik değişince eski ölçümler geçersiz
  useEffect(() => setResults({}), [debounced])

  // Üstteki sekme: hangi setin banner'ları gösteriliyor (çıktı her zaman tüm setler)
  const [activeSet, setActiveSet] = useState<SizeSet>('GDN')
  const visible = useMemo(() => SIZES.filter((s) => s.set === activeSet), [activeSet])

  const htmls = useMemo(() => {
    const out: Record<string, string> = {}
    for (const s of visible) out[s.id] = renderBanner(debounced, s, previewResolver(debounced))
    return out
  }, [debounced, fontReady, visible])

  // Ayar paneli: seçili boyut. Paneldeki önizleme beklemeden (debounce'suz) güncellenir.
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selIndex = visible.findIndex((s) => s.id === selectedId)
  const selected = selIndex >= 0 ? visible[selIndex] : null
  const inspectorHtml = useMemo(
    () => (selected ? renderBanner(c, selected, previewResolver(c)) : ''),
    [c, selected, fontReady],
  )
  const step = useCallback(
    (dir: 1 | -1) =>
      setSelectedId((id) => {
        const i = visible.findIndex((s) => s.id === id)
        return visible[(i + dir + visible.length) % visible.length].id
      }),
    [visible],
  )
  // ← / → boyutlar arası geçiş, Esc kapatır (yazı alanındayken oklar alana ait)
  useEffect(() => {
    if (!selectedId) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return setSelectedId(null)
      const t = e.target
      if (t instanceof Element && t.closest('input, textarea, select, [contenteditable="true"]')) return
      if (e.key === 'ArrowRight') step(1)
      else if (e.key === 'ArrowLeft') step(-1)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedId, step])

  const set = <K extends keyof Campaign>(k: K, v: Campaign[K]) => setC((prev) => ({ ...prev, [k]: v }))
  const setColor = (k: keyof Campaign['colors'], v: string) => setC((prev) => ({ ...prev, colors: { ...prev.colors, [k]: v } }))
  const setSizeSettings = (id: string, patch: Partial<SizeSettings> | null) =>
    setC((prev) => {
      const next = { ...prev.sizeSettings }
      if (patch) next[id] = { ...next[id], ...patch }
      else delete next[id]
      return { ...prev, sizeSettings: next }
    })
  // Arka plan görselinin en/boy oranı konumlandırma için saklanır
  const setBackground = (v: string | null) => {
    setC((prev) => ({ ...prev, background: v, backgroundAspect: null }))
    if (v) loadImage(v).then((img) => setCampaign((prev) => (prev.background === v ? { ...prev, backgroundAspect: img.naturalWidth / img.naturalHeight } : prev)))
  }
  // Ek rozetin en/boy oranı yerleşim için saklanır
  const setSticker = (v: string | null) => {
    setC((prev) => ({ ...prev, sticker: v, stickerAspect: null }))
    if (v) loadImage(v).then((img) => setCampaign((prev) => (prev.sticker === v ? { ...prev, stickerAspect: img.naturalWidth / img.naturalHeight } : prev)))
  }
  // Oranı olmayan eski kayıtlar için
  useEffect(() => {
    const v = c.background
    if (!v || c.backgroundAspect) return
    loadImage(v).then((img) => setCampaign((prev) => (prev.background === v ? { ...prev, backgroundAspect: img.naturalWidth / img.naturalHeight } : prev)))
  }, [c.background, c.backgroundAspect])
  // ürün görsellerinin en/boy oranı: rozetler ve ek rozet görselin görünen alanına göre yerleşir
  useEffect(() => {
    for (const p of c.products) {
      const v = p.image
      if (!v) {
        if (p.imageAspect != null) setCampaign((prev) => ({ ...prev, products: prev.products.map((q) => (q.id === p.id ? { ...q, imageAspect: null } : q)) }))
        continue
      }
      const known = aspectCache.get(v)
      const apply = (a: number) =>
        setCampaign((prev) =>
          prev.products.some((q) => q.image === v && q.imageAspect !== a)
            ? { ...prev, products: prev.products.map((q) => (q.image === v ? { ...q, imageAspect: a } : q)) }
            : prev,
        )
      if (known !== undefined) {
        if (p.imageAspect !== known) apply(known)
      } else {
        loadImage(v).then((img) => {
          const a = img.naturalWidth / img.naturalHeight
          aspectCache.set(v, a)
          apply(a)
        }, () => undefined)
      }
    }
  }, [c.products])
  const setProducts = (fn: (ps: Product[]) => Product[]) => setC((prev) => ({ ...prev, products: fn(prev.products) }))

  const base = slug(c.campaignName) || 'gdn-set'

  // ---------- projeler ----------

  function loadProject(p: Project) {
    loadedRef.current = p.campaign
    setCampaign(p.campaign)
    setProjectId(p.id)
    setCurrentProjectId(p.id)
    setSavedAt(p.updatedAt)
    setResults({})
    setSelectedId(null)
    replayAll()
    setProjectsVersion((v) => v + 1)
  }

  // Açılışta son açık proje (yoksa eski kayıt ya da örnek) yüklenir
  useEffect(() => {
    openInitialProject().then(loadProject, (e: Error) => {
      setStatus(`Projeler yüklenemedi: ${e.message}`)
      setProjectId(newProjectId())
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** Proje değiştirmeden önce açık projedeki son değişikliği hemen yazar */
  async function flushSave() {
    if (projectId && c !== loadedRef.current) {
      await putProject({ id: projectId, name: c.campaignName, updatedAt: Date.now(), campaign: c })
    }
  }

  async function createProject(campaign: Campaign, message: string) {
    await flushSave()
    const p: Project = { id: newProjectId(), name: campaign.campaignName, updatedAt: Date.now(), campaign }
    await putProject(p)
    loadProject(p)
    setShowProjects(false)
    setStatus(message)
  }

  async function openProject(id: string) {
    await flushSave()
    const p = await getProject(id)
    if (!p) return setStatus('Proje bulunamadı')
    loadProject(p)
    setShowProjects(false)
    setStatus(`"${p.name}" açıldı`)
  }

  async function duplicateProject(id: string) {
    await flushSave()
    const src = await getProject(id)
    if (!src) return
    const name = `${src.campaign.campaignName} (kopya)`
    await createProject({ ...src.campaign, campaignName: name }, `"${name}" oluşturuldu`)
  }

  async function removeProject(id: string) {
    await deleteProject(id)
    if (id === projectId) {
      // silinen proje flushSave ile yeniden yazılmasın
      loadedRef.current = c
      const [next] = await listProjects()
      if (next) {
        await openProject(next.id)
      } else {
        await createProject({ ...exampleCampaign(), campaignName: 'Yeni kampanya' }, 'Yeni proje oluşturuldu')
      }
    }
    setProjectsVersion((v) => v + 1)
    setStatus('Proje silindi')
  }

  async function exportProject() {
    await saveFile(`${base}.json`, projectFile(c))
    setStatus(`${base}.json kaydedildi`)
  }

  async function importProject(file: File) {
    try {
      const campaign = await readProjectFile(file)
      await createProject(campaign, `"${campaign.campaignName}" dosyadan açıldı`)
    } catch (e) {
      setStatus((e as Error).message)
    }
  }

  async function exportAll() {
    setBusy(true)
    setStatus('Hazırlanıyor…')
    try {
      const { results: rs, bundle } = await buildCampaignBundle(c, SIZES, (d, t) => setStatus(`Hazırlanıyor ${d}/${t}`))
      setResults(Object.fromEntries(rs.map((r) => [r.size.id, r])))
      const over = rs.filter((r) => !r.ok).length
      const res = await saveFile(`${base}.zip`, bundle)
      setStatus(
        res === 'declined'
          ? 'İndirme iptal edildi'
          : over
            ? `${SIZES.length} boyut indirildi, ${over} GDN boyutu 150 KB sınırını aşıyor`
            : `${SIZES.length} boyut indirildi (GDN, SM, PMAX)`,
      )
    } catch (e) {
      setStatus(`Dışa aktarılamadı: ${(e as Error).message}`)
    } finally {
      setBusy(false)
    }
  }

  async function exportOne(id: string) {
    const size = SIZES.find((s) => s.id === id)!
    setBusy(true)
    try {
      const r = await buildSizeZip(c, size)
      setResults((prev) => ({ ...prev, [id]: r }))
      await saveFile(`${fileBase(c, size)}.zip`, new Blob([r.zip as BlobPart], { type: 'application/zip' }))
      setStatus(`${fileBase(c, size)}.zip indirildi (${kb(r.bytes)})`)
    } catch (e) {
      setStatus(`Dışa aktarılamadı: ${(e as Error).message}`)
    } finally {
      setBusy(false)
    }
  }

  async function exportPng(id: string) {
    const size = SIZES.find((s) => s.id === id)!
    setBusy(true)
    try {
      const blob = await renderPng(c, size)
      await saveFile(`${fileBase(c, size)}.png`, blob)
      setStatus(`${fileBase(c, size)}.png indirildi (${kb(blob.size)})`)
    } catch (e) {
      setStatus(`PNG oluşturulamadı: ${(e as Error).message}`)
    } finally {
      setBusy(false)
    }
  }

  async function measure() {
    setBusy(true)
    const rs: Record<string, SizeResult> = {}
    for (const s of SIZES.filter((x) => x.set === 'GDN')) {
      setStatus(`Ölçülüyor ${s.id}`)
      rs[s.id] = await buildSizeZip(c, s)
      setResults({ ...rs })
    }
    const over = Object.values(rs).filter((r) => !r.ok).length
    setStatus(over ? `${over} boyut 150 KB sınırını aşıyor` : 'Tüm boyutlar GDN sınırları içinde')
    setBusy(false)
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true" />
          <div>
            <h1>Laptop GDN Stüdyosu</h1>
            <p className="brand-sub">
              {c.campaignName || 'Adsız kampanya'} ·{' '}
              {saveError ? (
                <span className="save-error">Kaydedilemedi</span>
              ) : savedAt ? (
                <span>Kaydedildi {new Date(savedAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</span>
              ) : (
                'Yükleniyor…'
              )}
            </p>
          </div>
        </div>
        <div className="topbar-actions">
          {status && <span className="status" role="status">{status}</span>}
          <button type="button" className="btn-ghost" onClick={() => setShowProjects(true)}>Projeler</button>
          <button type="button" className="btn-ghost" onClick={replayAll}>Animasyonu tekrar oynat</button>
          <button type="button" className="btn-ghost" onClick={measure} disabled={busy} title="GDN ZIP'lerinin 150 KB sınırına göre boyutunu ölçer">GDN boyutlarını ölç</button>
          <button type="button" className="btn-primary" onClick={exportAll} disabled={busy}>
            {busy ? 'Çalışıyor…' : 'Hepsini indir (.zip)'}
          </button>
        </div>
      </header>

      <div className={`workspace${selected ? ' inspecting' : ''}`}>
        <aside className="panel">
          <section className="section">
            <h2 className="section-title">Kampanya</h2>
            <div className="field">
              <label className="field-label" htmlFor="campaignName">Kampanya adı</label>
              <input id="campaignName" value={c.campaignName} onChange={(e) => set('campaignName', e.target.value)} />
              <span className="field-hint">Klasör ve dosya adlarında kullanılır: <code>{base}_gdn_300x250.zip</code>, <code>{base}_sm_1080x1080.png</code></span>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="clickUrl">Tıklama adresi (clickTag)</label>
              <input id="clickUrl" type="url" value={c.clickUrl} onChange={(e) => set('clickUrl', e.target.value)} />
            </div>
          </section>

          <section className="section">
            <h2 className="section-title">Metinler</h2>
            <div className="field">
              <label className="field-label" htmlFor="headline">Başlık</label>
              <textarea id="headline" rows={2} value={c.headline} onChange={(e) => set('headline', e.target.value)} />
              <span className="field-hint">Büyük harfe çevrilir. Satır sonu için Enter; kutuya sığmazsa yazı küçülür.</span>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="subline">Alt metin</label>
              <input id="subline" value={c.subline} onChange={(e) => set('subline', e.target.value)} />
              <span className="field-hint">Dar boyutlarda (320×50, 970×250) gösterilmez.</span>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="ctaText">Buton metni</label>
              <input id="ctaText" value={c.ctaText} onChange={(e) => set('ctaText', e.target.value)} />
            </div>
          </section>

          <section className="section">
            <h2 className="section-title">Görünüm</h2>
            <ImageField
              label="Arka plan"
              hint="Her boyutta konumu ve büyüklüğü banner ayarlarından değişir"
              value={c.background}
              onChange={setBackground}
            />
            <div className="field">
              <span className="field-label" id="logo-label">Logo</span>
              <div className="logo-picker" role="radiogroup" aria-labelledby="logo-label">
                {[...LOGOS, null].map((l) => {
                  const id = l?.id ?? ''
                  return (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={c.logoId === id}
                      key={id || 'none'}
                      className={`logo-option${c.logoId === id ? ' selected' : ''}`}
                      onClick={() => set('logoId', id)}
                    >
                      {l ? (
                        <img src={'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(l.full)} alt="" />
                      ) : (
                        <span className="logo-none">Yok</span>
                      )}
                      <span className="logo-name">{l?.label ?? 'Logo yok'}</span>
                    </button>
                  )
                })}
              </div>
              <span className="field-hint">Dar boyutlarda sadece ikon, dikey boyutlarda ikon ve yazı üst üste kullanılır.</span>
            </div>
            <div className="field">
              <span className="field-label" id="promo-label">
                Kampanya rozetleri <span className="field-count">{c.promoIds.length}/{PROMOS.length}</span>
              </span>
              <div className="logo-picker promo-picker" role="group" aria-labelledby="promo-label">
                {PROMOS.map((pr, i) => {
                  const on = c.promoIds.includes(pr.id)
                  return (
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      key={pr.id}
                      className={`logo-option${on ? ' selected' : ''}`}
                      onClick={() =>
                        set('promoIds', on ? c.promoIds.filter((x) => x !== pr.id) : [...c.promoIds, pr.id])
                      }
                    >
                      <span className="promo-order num">{i + 1}</span>
                      <span className={`promo-check${on ? ' on' : ''}`} aria-hidden="true">{on ? '✓' : ''}</span>
                      <img src={pr.src} alt="" />
                      <span className="logo-name">{pr.label}</span>
                    </button>
                  )
                })}
              </div>
              <span className="field-hint">
                Açık rozetler banner'da her zaman bu sırayla yan yana dizilir. Sadece tek ürünlü banner'larda görünür:
                kare ve yatay boyutlarda fiyatın altında, dikey boyutlarda ürünün altında.
              </span>
            </div>
            <ImageField
              label="Ek rozet"
              hint="Kendi rozet görselin (şeffaf PNG/SVG). Laptopun sağ üst köşesine, fiyat etiketine ve rozetlere binmeyecek şekilde otomatik yerleşir; boyutu, konumu ve görünürlüğü her banner'ın ayarlarından değişir."
              value={c.sticker}
              onChange={setSticker}
            />
            <div className="field">
              <span className="field-label" id="partner-label">
                Partner logoları <span className="field-count">{c.partnerIds.length}/{PARTNERS.length}</span>
              </span>
              <div className="logo-picker promo-picker" role="group" aria-labelledby="partner-label">
                {PARTNERS.map((pt, i) => {
                  const on = c.partnerIds.includes(pt.id)
                  const white = pt.recolor && windowsIsWhite(c)
                  return (
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      key={pt.id}
                      className={`logo-option${on ? ' selected' : ''}`}
                      onClick={() =>
                        set('partnerIds', on ? c.partnerIds.filter((x) => x !== pt.id) : [...c.partnerIds, pt.id])
                      }
                    >
                      <span className="promo-order num">{i + 1}</span>
                      <span className={`promo-check${on ? ' on' : ''}`} aria-hidden="true">{on ? '✓' : ''}</span>
                      <img src={pt.src} alt="" className={white ? 'img-white' : undefined} />
                      <span className="logo-name">{pt.label}</span>
                    </button>
                  )
                })}
              </div>
              {c.partnerIds.includes('windows-11') && (
                <div className="nfield-row">
                  <span className="field-label">Windows 11 rengi</span>
                  <div className="segmented" role="radiogroup" aria-label="Windows 11 rengi">
                    {(
                      [
                        ['auto', 'Otomatik'],
                        ['white', 'Beyaz'],
                        ['blue', 'Mavi'],
                      ] as const
                    ).map(([v, t]) => (
                      <button
                        key={v}
                        type="button"
                        role="radio"
                        aria-checked={c.windowsColor === v}
                        className={c.windowsColor === v ? 'on' : ''}
                        onClick={() => set('windowsColor', v)}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <span className="field-hint">
                Intel rozeti buton yüksekliğinde. 300×250, 336×280, PMAX 960×1200, 1080×1080 ve 1200×628'de sağ altta (buton sola kayar), 160×600, 300×600, 300×1050 ve PMAX 1080×1920'de butonun üstünde (tek üründe rozetlerin altında), 970×250'de butonun yanında,
                SM'de sağ alt köşede. 320×50'de gösterilmez. Otomatik renkte
                Windows koyu zeminde beyaz, açık zeminde mavi.
              </span>
            </div>
            <div className="swatches">
              {(
                [
                  ['bg', 'Zemin'],
                  ['bg2', 'Parlama'],
                  ['text', 'Metin'],
                  ['priceBg', 'Fiyat zemini'],
                  ['priceText', 'Fiyat yazısı'],
                  ['badgeBg', 'Rozet zemini'],
                  ['badgeText', 'Rozet yazısı'],
                  ['discountBg', 'İndirim zemini'],
                  ['discountText', 'İndirim yazısı'],
                  ['ctaBg', 'Buton zemini'],
                  ['ctaText', 'Buton yazısı'],
                ] as const
              ).map(([k, label]) => (
                <label className="swatch" key={k} htmlFor={`color-${k}`}>
                  <input id={`color-${k}`} type="color" value={c.colors[k]} onChange={(e) => setColor(k, e.target.value)} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            <p className="field-hint">Zemin ve parlama sadece arka plan görseli yokken kullanılır. Buton çerçevesi buton yazısı rengindedir.</p>
          </section>

          <section className="section">
            <div className="section-row">
              <h2 className="section-title">Ürünler</h2>
              <span className="pill num">{c.products.length} / {MAX_PRODUCTS}</span>
            </div>
            <div className="field">
              <div className="nfield-row">
                <span className="field-label">Fiyat etiketi</span>
                <div className="segmented" role="radiogroup" aria-label="Fiyat etiketi">
                  {(
                    [
                      ['full', 'Fiyatlı'],
                      ['model', 'Sadece model'],
                      ['none', 'Yok'],
                    ] as const
                  ).map(([v, t]) => (
                    <button
                      key={v}
                      type="button"
                      role="radio"
                      aria-checked={(c.tagMode ?? 'full') === v}
                      className={(c.tagMode ?? 'full') === v ? 'on' : ''}
                      onClick={() => set('tagMode', v)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <span className="field-hint">
                {c.tagMode === 'model'
                  ? 'Sadece model adı yazılır ve her zaman laptopun üstünde durur; tek üründe rozetler sağda ortalanır.'
                  : c.tagMode === 'none'
                    ? 'Etiket gösterilmez; tek üründe rozetler laptopun yanında ortalanır.'
                    : 'Model adı, fiyat ve indirim. Boyut başına banner ayarlarından da kapatılabilir.'}
              </span>
            </div>
            {c.products.map((p, i) => (
              <ProductCard
                key={p.id}
                index={i}
                product={p}
                tagMode={c.tagMode ?? 'full'}
                canRemove={c.products.length > 1}
                canMoveUp={i > 0}
                canMoveDown={i < c.products.length - 1}
                onChange={(np) => setProducts((ps) => ps.map((x) => (x.id === p.id ? np : x)))}
                onRemove={() => setProducts((ps) => ps.filter((x) => x.id !== p.id))}
                onMove={(dir) =>
                  setProducts((ps) => {
                    const a = [...ps]
                    const j = i + dir
                    ;[a[i], a[j]] = [a[j], a[i]]
                    return a
                  })
                }
              />
            ))}
            {c.products.length < MAX_PRODUCTS && (
              <button type="button" className="btn-ghost add" onClick={() => setProducts((ps) => [...ps, emptyProduct()])}>
                + Laptop ekle
              </button>
            )}
          </section>

          <section className="section reset">
            <button
              type="button"
              className="btn-link danger"
              onClick={() => {
                setC(exampleCampaign())
                setStatus('Örnek veriye dönüldü')
              }}
            >
              Örnek veriye sıfırla
            </button>
          </section>
        </aside>

        <main className="stage">
          <div className="set-tabs" role="tablist" aria-label="Banner seti">
            {SETS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activeSet === t.id}
                className={activeSet === t.id ? 'on' : ''}
                onClick={() => {
                  setActiveSet(t.id)
                  setSelectedId(null)
                }}
              >
                <span className="set-tab-name">{t.label}</span>
                <span className="set-tab-meta">{t.hint} · {SIZES.filter((s) => s.set === t.id).length} boyut</span>
              </button>
            ))}
          </div>
          <div className="stage-note">
            Öğeler sırayla girer ve son karede kalır. Bir banner'a tıklayınca sağda o boyutun ayarları açılır:
            laptop aralığı, fiyat etiketinin konumu ve hangi öğelerin gösterileceği.
          </div>
          <div className="previews">
            {visible.map((s) => (
              <PreviewCard
                key={s.id}
                size={s}
                html={htmls[s.id]}
                replayKey={replay}
                animate={animate}
                result={results[s.id]}
                busy={busy}
                onDownload={() => exportOne(s.id)}
                onDownloadPng={() => exportPng(s.id)}
                selected={s.id === selectedId}
                customized={isCustomized(c, s)}
                onSelect={() => setSelectedId((id) => (id === s.id ? null : s.id))}
              />
            ))}
          </div>
        </main>

        {selected && (
          <SizeInspector
            size={selected}
            html={inspectorHtml}
            replayKey={replay}
            animate={animate}
            settings={settingsFor(c, selected)}
            customized={isCustomized(c, selected)}
            productCount={Math.min(3, c.products.length)}
            hasBackground={!!c.background}
            hasSticker={!!c.sticker}
            hasPromos={c.products.length === 1 && c.promoIds.length > 0 && !!selected.single && selected.single.promoH > 0}
            text={layoutText(sizeCampaign(c, selected), effectiveSize(sizeCampaign(c, selected), selected), settingsFor(c, selected))}
            logoUsed={selected.logoMode === 'stacked' && getLogo(c.logoId) ? effectiveSize(sizeCampaign(c, selected), selected).logoMode : null}
            index={selIndex}
            total={visible.length}
            onSettings={(patch) => setSizeSettings(selected.id, patch)}
            onReset={() => setSizeSettings(selected.id, null)}
            onPrev={() => step(-1)}
            onNext={() => step(1)}
            onClose={() => setSelectedId(null)}
          />
        )}
      </div>

      {showProjects && (
        <ProjectsDialog
          currentId={projectId}
          version={projectsVersion}
          onOpen={openProject}
          onNew={() => createProject({ ...exampleCampaign(), campaignName: 'Yeni kampanya' }, 'Yeni proje oluşturuldu')}
          onDuplicate={duplicateProject}
          onDelete={removeProject}
          onExport={exportProject}
          onImport={importProject}
          onClose={() => setShowProjects(false)}
        />
      )}
    </div>
  )
}
