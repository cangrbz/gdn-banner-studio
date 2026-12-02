import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

interface Props {
  html: string
  width: number
  height: number
  /** banner'ın küçültme oranı (1 = gerçek boyut) */
  scale: number
  replayKey: number
  /** false → içerik değişince animasyon oynamaz, son kare yerinde güncellenir */
  animate: boolean
  /** çerçevenin üstüne yerleşen ek öğeler (ör. seçim katmanı) */
  children?: ReactNode
}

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

/**
 * Banner'ı ölçekli bir iframe'de gösterir. Animasyon sadece ilk açılışta,
 * `replayKey` değişince ya da ▶ düğmesiyle oynar; düzenleme sırasında içerik
 * iframe yeniden yüklenmeden güncellenir.
 */
export function BannerFrame({ html, width, height, scale, replayKey, animate, children }: Props) {
  const frame = useRef<HTMLIFrameElement>(null)
  const latest = useRef(html)
  /** iframe'e yüklenen belge; sadece animasyon oynatılacağı zaman değişir */
  const [doc, setDoc] = useState(html)
  /** düzenleme sırasında açılan çerçeve animasyonsuz başlar */
  const [docStill, setDocStill] = useState(!animate)
  const [playKey, setPlayKey] = useState(0)
  const [seen, setSeen] = useState({ html, replayKey })
  if (seen.html !== html || seen.replayKey !== replayKey) {
    setSeen({ html, replayKey })
    if (animate || seen.replayKey !== replayKey) {
      setDoc(html)
      setDocStill(false)
    }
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
    setDocStill(false)
    setPlayKey((k) => k + 1)
  }

  const w = Math.round(width * scale)
  const h = Math.round(height * scale)

  return (
    // Ölçüler width/height özelliği ya da düz style yerine CSS değişkeniyle verilir:
    // reklam engelleyiciler 160×600, 728×90 gibi standart reklam ölçülerindeki
    // iframe'leri bu özelliklerden tanıyıp gizliyor.
    <div
      className="preview-frame"
      style={{ '--fw': `${w}px`, '--fh': `${h}px`, '--bw': `${width}px`, '--bh': `${height}px`, '--s': scale } as CSSProperties}
    >
      <iframe
        ref={frame}
        key={`${replayKey}-${playKey}`}
        title="Banner önizleme"
        srcDoc={withListener(docStill ? stillFrame(doc) : doc)}
        sandbox="allow-scripts"
        onLoad={onLoad}
      />
      {children}
      <button type="button" className="preview-play" onClick={play} aria-label="Animasyonu oynat" title="Animasyonu oynat">
        ▶
      </button>
    </div>
  )
}
