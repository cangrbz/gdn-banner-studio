import { useId, useState, type KeyboardEvent } from 'react'
import type { BannerSize, SizeSettings } from '../types'
import type { TextBlock, TextLayout } from '../banner/text'
import { BannerFrame } from './BannerFrame'

interface Props {
  size: BannerSize
  html: string
  replayKey: number
  animate: boolean
  settings: SizeSettings
  customized: boolean
  /** banner'daki ürün sayısı (1–3); boyut ayarlarının etiketleri buna göre değişir */
  productCount: number
  hasBackground: boolean
  /** kampanyada ek rozet (sticker) yüklü mü */
  hasSticker: boolean
  /** bu boyutta kampanya rozetleri gösterilebilir mi (tek ürün, rozet seçili, boyutta rozet yeri var) */
  hasPromos: boolean
  /** başlık ve alt metnin bu boyuttaki hesaplanmış yerleşimi (kullanılan satır ve boyut) */
  text: TextLayout
  /** dikey logolu boyutta şu an kullanılan logo düzeni; logo düzeni seçilemiyorsa null */
  logoUsed: BannerSize['logoMode'] | null
  index: number
  total: number
  onSettings: (patch: Partial<SizeSettings>) => void
  onReset: () => void
  onPrev: () => void
  onNext: () => void
  onClose: () => void
}

/** Panel içindeki önizlemenin en büyük ölçüleri */
const PREVIEW_W = 336
const PREVIEW_H = 420

interface NumberFieldProps {
  label: string
  hint?: string
  value: number
  min: number
  max: number
  unit?: '%' | 'px'
  onChange: (v: number) => void
}

/** Kaydırıcı + klavyeyle yazılabilen sayı kutusu. Kutuda ↑/↓ 1, Shift ile 10 adım. */
function NumberField({ label, hint, value, min, max, unit = 'px', onChange }: NumberFieldProps) {
  const id = useId()
  /** yazılırken geçici değer ("-" gibi henüz sayı olmayan girişler için) */
  const [draft, setDraft] = useState<string | null>(null)
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v)))

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
    e.preventDefault()
    const step = (e.shiftKey ? 10 : 1) * (e.key === 'ArrowUp' ? 1 : -1)
    setDraft(null)
    onChange(clamp(value + step))
  }

  return (
    <div className="nfield">
      <div className="nfield-row">
        <label className="field-label" htmlFor={id}>{label}</label>
        <div className="nfield-input">
          <input
            id={id}
            type="text"
            inputMode="numeric"
            className="num"
            value={draft ?? String(value)}
            onChange={(e) => {
              setDraft(e.target.value)
              const n = Number.parseInt(e.target.value, 10)
              if (!Number.isNaN(n)) onChange(clamp(n))
            }}
            onBlur={() => setDraft(null)}
            onKeyDown={onKey}
          />
          <span className="nfield-unit">{unit}</span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        aria-label={label}
        onChange={(e) => {
          setDraft(null)
          onChange(Number(e.target.value))
        }}
      />
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  )
}

/** Otomatik / 1 / 2 / 3 satır seçimi */
function LineChoice({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const opts = [
    { v: 0, t: 'Otomatik' },
    { v: 1, t: '1' },
    { v: 2, t: '2' },
    { v: 3, t: '3' },
  ]
  return (
    <div className="nfield-row">
      <span className="field-label">{label}</span>
      <div className="segmented" role="radiogroup" aria-label={label}>
        {opts.map((o) => (
          <button
            key={o.v}
            type="button"
            role="radio"
            aria-checked={value === o.v}
            className={value === o.v ? 'on' : ''}
            onClick={() => onChange(o.v)}
          >
            {o.t}
          </button>
        ))}
      </div>
    </div>
  )
}

/** Yazı boyutu kaydırıcısının aralığı ve adımı (px); her adımda bir çentik */
const FONT_MIN = 12
const FONT_MAX = 96
const FONT_STEP = 2

/**
 * Yazı boyutu: kaydırıcı (12–96 px, 2 px adımlı ve çentikli) + klavyeyle yazılabilen kutu.
 * 0 = otomatik; kaydırıcı o an kullanılan boyuttan başlar, "Otomatik" geri döndürür.
 * Kutuda ↑/↓ 1, Shift ile 4 px adım.
 */
function FontSizeField({ label, value, used, onChange }: { label: string; value: number; used: number; onChange: (v: number) => void }) {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const clamp = (v: number) => Math.min(FONT_MAX, Math.max(FONT_MIN, Math.round(v)))
  const shown = value || Math.round(used)
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
    e.preventDefault()
    setDraft(null)
    onChange(clamp(shown + (e.shiftKey ? 4 : 1) * (e.key === 'ArrowUp' ? 1 : -1)))
  }
  const ticks = (FONT_MAX - FONT_MIN) / FONT_STEP
  return (
    <div className="nfield">
      <div className="nfield-row">
        <label className="field-label" htmlFor={id}>{label}</label>
        <div className="nfield-input">
          <input
            id={id}
            type="text"
            inputMode="numeric"
            className="num"
            title={value ? undefined : 'Otomatik'}
            value={draft ?? String(shown)}
            onChange={(e) => {
              setDraft(e.target.value)
              const n = Number.parseInt(e.target.value, 10)
              if (!Number.isNaN(n) && n >= FONT_MIN) onChange(clamp(n))
            }}
            onBlur={() => setDraft(null)}
            onKeyDown={onKey}
          />
          <span className="nfield-unit">px</span>
        </div>
      </div>
      <div className="font-range" style={{ ['--ticks' as string]: ticks }}>
        <input
          type="range"
          min={FONT_MIN}
          max={FONT_MAX}
          step={FONT_STEP}
          value={clamp(shown)}
          aria-label={label}
          className={value ? '' : 'auto'}
          onChange={(e) => {
            setDraft(null)
            onChange(Number(e.target.value))
          }}
        />
      </div>
      {value ? (
        <button type="button" className="font-auto" onClick={() => { setDraft(null); onChange(0) }}>
          Otomatiğe dön
        </button>
      ) : (
        <span className="field-hint">Otomatik · kaydırınca elle ayarlanır</span>
      )}
    </div>
  )
}

/** Kullanılan satır/boyut ve istenen boyut sığmadıysa uyarı */
function TextStatus({ block, auto }: { block: TextBlock; auto: boolean }) {
  const t = block.text
  return (
    <p className={`text-status${t.shrunkFrom ? ' warn' : ''}`}>
      {auto ? 'Otomatik: ' : 'Kullanılan: '}
      {t.lines.length} satır · {Math.round(t.font)} px
      {t.shrunkFrom && <> — {t.shrunkFrom} px sığmadığı için küçültüldü</>}
    </p>
  )
}


function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="toggle">
      <span>{label}</span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="toggle-track" aria-hidden="true" />
    </label>
  )
}

export function SizeInspector(p: Props) {
  const { size, settings: s } = p
  const scale = Math.min(1, PREVIEW_W / size.width, PREVIEW_H / size.height)
  const row = size.products.arrange === 'row'
  const n = p.productCount
  const set = (patch: Partial<SizeSettings>) => p.onSettings(patch)

  return (
    <aside className="inspector" aria-label="Banner ayarları">
      <header className="inspector-head">
        <div className="inspector-nav">
          <button type="button" className="icon-btn" onClick={p.onPrev} aria-label="Önceki boyut" title="Önceki boyut (←)">‹</button>
          <button type="button" className="icon-btn" onClick={p.onNext} aria-label="Sonraki boyut" title="Sonraki boyut (→)">›</button>
        </div>
        <div className="inspector-title">
          <h2 className="num">
            {size.width}<span className="x">×</span>{size.height}
          </h2>
          <span>{size.label} · {p.index + 1} / {p.total}</span>
        </div>
        <button type="button" className="icon-btn" onClick={p.onClose} aria-label="Paneli kapat" title="Kapat (Esc)">✕</button>
      </header>

      <div className="inspector-preview">
        <BannerFrame
          key={size.id}
          html={p.html}
          width={size.width}
          height={size.height}
          scale={scale}
          replayKey={p.replayKey}
          animate={p.animate}
        />
        {scale < 1 && <span className="preview-scale num">%{Math.round(scale * 100)}</span>}
      </div>

      <section className="inspector-section">
        <h3 className="section-title">Metinler</h3>
        {p.text.head ? (
          <div className="text-group">
            <span className="text-group-title">Başlık</span>
            <LineChoice label="Satır" value={s.headLines} onChange={(v) => set({ headLines: v })} />
            <FontSizeField label="Yazı boyutu" value={s.headFont} used={p.text.head.text.font} onChange={(v) => set({ headFont: v })} />
            <TextStatus block={p.text.head} auto={!s.headLines && !s.headFont} />
          </div>
        ) : (
          <p className="field-hint">Başlık boş.</p>
        )}
        {size.sub &&
          (p.text.sub ? (
            <div className="text-group">
              <span className="text-group-title">Alt metin</span>
              <LineChoice label="Satır" value={s.subLines} onChange={(v) => set({ subLines: v })} />
              <FontSizeField label="Yazı boyutu" value={s.subFont} used={p.text.sub.text.font} onChange={(v) => set({ subFont: v })} />
              <TextStatus block={p.text.sub} auto={!s.subLines && !s.subFont} />
            </div>
          ) : (
            <p className="field-hint">Alt metin boş.</p>
          ))}
        {!size.sub && <p className="field-hint">Bu boyutta alt metin gösterilmez.</p>}
      </section>

      {p.logoUsed && (
        <section className="inspector-section">
          <h3 className="section-title">Logo</h3>
          <div className="nfield-row">
            <span className="field-label">Düzen</span>
            <div className="segmented" role="radiogroup" aria-label="Logo düzeni">
              {(
                [
                  ['auto', 'Otomatik'],
                  ['stacked', 'Dikey'],
                  ['full', 'Yatay'],
                ] as const
              ).map(([v, t]) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={s.logoLayout === v}
                  className={s.logoLayout === v ? 'on' : ''}
                  onClick={() => set({ logoLayout: v })}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <span className="field-hint">
            {s.logoLayout === 'auto'
              ? `Otomatik: yer daralınca (laptoplar küçülmek zorunda kalınca ya da öğeler arası boşluk çok azalınca) yatay logo kullanılır. Şu an ${p.logoUsed === 'stacked' ? 'dikey' : 'yatay'}.`
              : 'Dikey: ikon üstte, yazı altta. Yatay: ikon ve yazı yan yana.'}
          </span>
        </section>
      )}

      <section className="inspector-section">
        <h3 className="section-title">Ürünler</h3>
        <NumberField label="Yatay konum" value={s.productX} min={-size.width} max={size.width} onChange={(v) => set({ productX: v })} hint="Ürünleri etiket ve özellikleriyle birlikte eksi sola, artı sağa kaydırır." />
        <NumberField label="Dikey konum" value={s.productY} min={-size.height} max={size.height} onChange={(v) => set({ productY: v })} hint="Eksi yukarı, artı aşağı kaydırır." />
        {n > 1 && (
          <NumberField
            label="Aralık"
            value={s.gap}
            min={-60}
            max={60}
            onChange={(v) => set({ gap: v })}
            hint={row ? 'Sadece boşluğu değiştirir; eksi değer ürünleri üst üste bindirir.' : 'Alt alta dizilen ürünler arasındaki boşluk.'}
          />
        )}
        {n === 3 && (
          <>
            <NumberField label="Yan ürünler (1 ve 3) boyutu" unit="%" value={s.sideSize} min={50} max={160} onChange={(v) => set({ sideSize: v })} />
            <NumberField label="Ortadaki ürün boyutu" unit="%" value={s.mainSize} min={50} max={160} onChange={(v) => set({ mainSize: v })} />
            {row && (
              <NumberField
                label="Yan ürünlerin dikey konumu"
                value={s.sideY}
                min={-40}
                max={40}
                onChange={(v) => set({ sideY: v })}
                hint="1. ve 3. ürünü birlikte yukarı (eksi) ya da aşağı (artı) kaydırır."
              />
            )}
          </>
        )}
        {n === 2 && (
          <>
            <NumberField label="1. ürün boyutu" unit="%" value={s.sideSize} min={50} max={160} onChange={(v) => set({ sideSize: v })} />
            <NumberField label="2. ürün boyutu" unit="%" value={s.mainSize} min={50} max={160} onChange={(v) => set({ mainSize: v })} />
          </>
        )}
        {n === 1 && (
          <NumberField label="Ürün boyutu" unit="%" value={s.mainSize} min={50} max={160} onChange={(v) => set({ mainSize: v })} />
        )}
      </section>

      <section className="inspector-section">
        <h3 className="section-title">Fiyat etiketi ve özellikler</h3>
        <Toggle label="Fiyat etiketi" checked={s.showTags} onChange={(v) => set({ showTags: v })} />
        {s.showTags && (
          <NumberField
            label="Etiket konumu"
            value={s.tagOffset}
            min={-30}
            max={30}
            onChange={(v) => set({ tagOffset: v })}
            hint="Artı değer etiketi laptopun üzerine indirir, eksi değer yukarı alır."
          />
        )}
        <Toggle label="Özellikler" checked={s.showFeatures} onChange={(v) => set({ showFeatures: v })} />
      </section>

      <section className="inspector-section">
        <h3 className="section-title">Rozetler</h3>
        {p.hasPromos && (
          <Toggle label="Kampanya rozetleri" checked={s.showPromos} onChange={(v) => set({ showPromos: v })} />
        )}
        {p.hasSticker ? (
          <>
            <Toggle label="Ek rozet" checked={s.showSticker} onChange={(v) => set({ showSticker: v })} />
            {s.showSticker && (
              <>
                <NumberField label="Boyut" unit="%" value={s.stickerSize} min={30} max={400} onChange={(v) => set({ stickerSize: v })} hint="%100 otomatik bulunan boyut; merkezinden büyür." />
                <NumberField label="Yatay konum" value={s.stickerX} min={-size.width} max={size.width} onChange={(v) => set({ stickerX: v })} hint="Otomatik konumdan eksi sola, artı sağa kaydırır." />
                <NumberField label="Dikey konum" value={s.stickerY} min={-size.height} max={size.height} onChange={(v) => set({ stickerY: v })} hint="Eksi yukarı, artı aşağı kaydırır." />
              </>
            )}
          </>
        ) : (
          <p className="field-hint">Soldaki Görünüm bölümünden ek rozet yükleyince bu boyutta gösterip gizleyebilir, boyutunu ve konumunu ayarlayabilirsin.</p>
        )}
      </section>

      <section className="inspector-section">
        <h3 className="section-title">Arka plan</h3>
        {p.hasBackground ? (
          <>
            <NumberField label="Boyut" unit="%" value={s.bgScale} min={50} max={300} onChange={(v) => set({ bgScale: v })} hint="%100 banner'ı tam kaplar." />
            <NumberField label="Yatay konum" value={s.bgX} min={-size.width} max={size.width} onChange={(v) => set({ bgX: v })} hint="Eksi sola, artı sağa kaydırır." />
            <NumberField label="Dikey konum" value={s.bgY} min={-size.height} max={size.height} onChange={(v) => set({ bgY: v })} hint="Eksi yukarı, artı aşağı kaydırır." />
          </>
        ) : (
          <p className="field-hint">Soldaki Görünüm bölümünden arka plan görseli yükleyince bu boyuttaki konumunu ve büyüklüğünü buradan ayarlayabilirsin.</p>
        )}
      </section>

      <footer className="inspector-foot">
        <button type="button" className="btn-ghost" onClick={p.onReset} disabled={!p.customized}>
          Varsayılana dön
        </button>
        <p className="field-hint">← / → boyutlar arası geçiş · Esc kapatır · Kutuda ↑/↓ 1 px, Shift ile 10 px</p>
      </footer>
    </aside>
  )
}
