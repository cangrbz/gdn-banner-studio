import { useEffect, useRef } from 'react'
import type { BannerSize } from '../types'
import type { SizeResult } from '../export/buildZip'
import { GDN_LIMITS, kb } from '../export/buildZip'
import { BannerFrame } from './BannerFrame'

interface Props {
  size: BannerSize
  html: string
  replayKey: number
  /** false → içerik değişince animasyon oynamaz, son kare yerinde güncellenir */
  animate: boolean
  result?: SizeResult
  /** sadece GDN: HTML5 ZIP */
  onDownload: () => void
  onDownloadPng: () => void
  busy: boolean
  selected: boolean
  /** bu boyutun ayarları varsayılandan farklı mı */
  customized: boolean
  onSelect: () => void
}

const MAX_W = 470
const MAX_H = 600

export function PreviewCard({ size, html, replayKey, animate, result, onDownload, onDownloadPng, busy, selected, customized, onSelect }: Props) {
  const ref = useRef<HTMLElement>(null)
  // Panelden ‹ › ile geçilen boyut görünür alana kaydırılır
  useEffect(() => {
    if (selected) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [selected])

  const scale = Math.min(1, MAX_W / size.width, MAX_H / size.height)
  const w = Math.round(size.width * scale)
  const pct = result ? Math.min(100, (result.bytes / GDN_LIMITS.maxZipBytes) * 100) : 0

  return (
    <figure ref={ref} className={`preview${selected ? ' selected' : ''}`} style={{ width: Math.max(w, 230) }}>
      <figcaption className="preview-head">
        <span className="preview-size num">
          {size.width}<span className="x">×</span>{size.height}
        </span>
        <span className="preview-label">{size.label}</span>
        {customized && <span className="preview-custom" title="Bu boyutun ayarları değiştirildi">Özel ayar</span>}
        {scale < 1 && <span className="preview-scale num">%{Math.round(scale * 100)}</span>}
      </figcaption>

      <BannerFrame html={html} width={size.width} height={size.height} scale={scale} replayKey={replayKey} animate={animate}>
        <button
          type="button"
          className="preview-select"
          onClick={onSelect}
          aria-pressed={selected}
          aria-label={`${size.width}×${size.height} ayarlarını aç`}
        />
      </BannerFrame>

      <div className="preview-foot">
        {size.set !== 'GDN' ? (
          <span className="budget-text muted">PNG · {size.width}×{size.height}</span>
        ) : result ? (
          <div className={`budget ${result.ok ? 'ok' : 'over'}`} title={result.warnings.join('\n') || 'GDN sınırları içinde'}>
            <div className="budget-bar"><span style={{ width: `${pct}%` }} /></div>
            <span className="budget-text num">
              {kb(result.bytes)} / 150 KB · {result.files} dosya
            </span>
          </div>
        ) : (
          <span className="budget-text muted">Boyut henüz ölçülmedi</span>
        )}
        <span className="preview-actions">
          {size.set === 'GDN' && (
            <button type="button" className="btn-link" onClick={onDownload} disabled={busy}>
              ZIP indir
            </button>
          )}
          <button type="button" className="btn-link" onClick={onDownloadPng} disabled={busy}>
            PNG indir
          </button>
        </span>
      </div>
    </figure>
  )
}
