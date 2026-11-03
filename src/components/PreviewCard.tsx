import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { BannerSize, SizeSettings } from '../types'
import type { SizeResult } from '../export/buildZip'
import { GDN_LIMITS, kb } from '../export/buildZip'

interface Props {
  size: BannerSize
  html: string
  replayKey: number
  /** false → içerik değişince animasyon oynamaz, son kare yerinde güncellenir */
  animate: boolean
  result?: SizeResult
  onDownload: () => void
  busy: boolean
  settings: SizeSettings
  onSettings: (patch: Partial<SizeSettings>) => void
  onResetSettings: () => void
}

const MAX_W = 470
const MAX_H = 600
const STEP = 2

/**
 * Önizleme belgesine eklenen dinleyici: üst sayfadan gelen yeni banner HTML'ini
 * sayfayı yeniden yüklemeden (font ve görseller yüklü kalarak) yerine koyar.
 * Sadece önizlemede kullanılır; export edilen banner'a girmez.
 */
const LISTENER = `<script>addEventListener('message',function(e){
if(e.source!==parent||!e.data||e.data.type!=='gdn-update')return;
var d=new DOMParser().parseFromString(e.data.html,'text/html');
document.querySelectorAll('head style').forEach(function(s){s.remove()});
d.querySelectorAll('head style').forEach(function(s){document.head.appendChild(s)});
document.body.innerHTML=d.body.innerHTML;});</script>`
/** Animasyonları kapatır: öğeler doğrudan son karedeki hâlinde görünür */
const STILL = '<style>*,*:before,*:after{animation:none!important}</style>'

const withListener = (html: string) => html.replace('</head>', `${LISTENER}</head>`)
const stillFrame = (html: string) => html.replace('</head>', `${STILL}</head>`)

function Stepper({ label, value, onChange, hint }: { label: string; value: number; onChange: (v: number) => void; hint: string }) {
  return (
    <div className="stepper" title={hint}>
      <span className="stepper-label">{label}</span>
      <button type="button" className="icon-btn" aria-label={`${label} azalt`} onClick={() => onChange(value - STEP)}>−</button>
      <span className="stepper-value num">{value > 0 ? `+${value}` : value}</span>
      <button type="button" className="icon-btn" aria-label={`${label} artır`} onClick={() => onChange(value + STEP)}>+</button>
    </div>
  )
}

export function PreviewCard({ size, html, replayKey, animate, result, onDownload, busy, settings, onSettings, onResetSettings }: Props) {
  const frame = useRef<HTMLIFrameElement>(null)
  const latest = useRef(html)
  /** iframe'e yüklenen belge; sadece animasyon oynatılacağı zaman değişir */
  const [doc, setDoc] = useState(html)
  const [playKey, setPlayKey] = useState(0)
  const [seen, setSeen] = useState({ html, replayKey })
  if (seen.html !== html || seen.replayKey !== replayKey) {
    setSeen({ html, replayKey })
    if (animate || seen.replayKey !== replayKey) setDoc(html)
  }

  /** iframe'de şu an görünen içerik */
  const shown = useRef(doc)

  // Düzenleme sırasında yeni içerik, yüklü belgeye mesajla gönderilir
  const push = () => {
    if (latest.current === shown.current) return
    shown.current = latest.current
    frame.current?.contentWindow?.postMessage({ type: 'gdn-update', html: stillFrame(latest.current) }, '*')
  }
  useEffect(() => {
    latest.current = html
    push()
  }, [html])
  // Yeni belge yüklenince (mesaj yüklenmeden önce gittiyse) son içerik tekrar gönderilir
  const onLoad = () => {
    shown.current = doc
    push()
  }

  const play = () => {
    setDoc(html)
    setPlayKey((k) => k + 1)
  }

  const scale = Math.min(1, MAX_W / size.width, MAX_H / size.height)
  const w = Math.round(size.width * scale)
  const h = Math.round(size.height * scale)
  const pct = result ? Math.min(100, (result.bytes / GDN_LIMITS.maxZipBytes) * 100) : 0
  const d = size.defaults
  const changed =
    settings.gap !== d.gap ||
    settings.tagOffset !== d.tagOffset ||
    settings.showTags !== d.showTags ||
    settings.showFeatures !== d.showFeatures

  return (
    <figure className="preview" style={{ width: Math.max(w, 260) }}>
      <figcaption className="preview-head">
        <span className="preview-size num">
          {size.width}<span className="x">×</span>{size.height}
        </span>
        <span className="preview-label">{size.label}</span>
        {scale < 1 && <span className="preview-scale num">%{Math.round(scale * 100)}</span>}
      </figcaption>

      {/* Ölçüler width/height özelliği ya da düz style yerine CSS değişkeniyle verilir:
          reklam engelleyiciler 160×600, 728×90 gibi standart reklam ölçülerindeki
          iframe'leri bu özelliklerden tanıyıp gizliyor. */}
      <div
        className="preview-frame"
        style={{ '--fw': `${w}px`, '--fh': `${h}px`, '--bw': `${size.width}px`, '--bh': `${size.height}px`, '--s': scale } as CSSProperties}
      >
        <iframe
          ref={frame}
          key={`${replayKey}-${playKey}`}
          title="Banner önizleme"
          srcDoc={withListener(doc)}
          sandbox="allow-scripts"
          onLoad={onLoad}
        />
        <button type="button" className="preview-play" onClick={play} aria-label="Bu boyutun animasyonunu oynat" title="Animasyonu oynat">
          ▶
        </button>
      </div>

      <div className="preview-settings">
        <Stepper
          label="Aralık"
          value={settings.gap}
          onChange={(v) => onSettings({ gap: v })}
          hint="Laptoplar arasındaki boşluk (px). Eksi değer laptopları üst üste bindirir; yan yana dizilimde açılan yer kadar ortadaki laptop büyür."
        />
        <Stepper
          label="Etiket"
          value={settings.tagOffset}
          onChange={(v) => onSettings({ tagOffset: v })}
          hint="Fiyat etiketinin dikey konumu (px). Artı değer etiketi laptopun üzerine indirir."
        />
        <label className="check">
          <input type="checkbox" checked={settings.showTags} onChange={(e) => onSettings({ showTags: e.target.checked })} />
          Fiyat etiketi
        </label>
        <label className="check">
          <input type="checkbox" checked={settings.showFeatures} onChange={(e) => onSettings({ showFeatures: e.target.checked })} />
          Özellikler
        </label>
        {changed && (
          <button type="button" className="btn-link" onClick={onResetSettings}>Sıfırla</button>
        )}
      </div>

      <div className="preview-foot">
        {result ? (
          <div className={`budget ${result.ok ? 'ok' : 'over'}`} title={result.warnings.join('\n') || 'GDN sınırları içinde'}>
            <div className="budget-bar"><span style={{ width: `${pct}%` }} /></div>
            <span className="budget-text num">
              {kb(result.bytes)} / 150 KB · {result.files} dosya
            </span>
          </div>
        ) : (
          <span className="budget-text muted">Boyut henüz ölçülmedi</span>
        )}
        <button type="button" className="btn-link" onClick={onDownload} disabled={busy}>
          ZIP indir
        </button>
      </div>
    </figure>
  )
}
