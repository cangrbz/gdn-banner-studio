import { useEffect, useRef, useState } from 'react'
import { listProjects, type Project } from '../state/projects'

interface Props {
  currentId: string | null
  onOpen: (id: string) => void
  onNew: () => void
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
  onExport: () => void
  onImport: (file: File) => void
  onClose: () => void
  /** liste değişince yeniden okunur (kaydetme, silme vb.) */
  version: number
}

const dateFmt = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export function ProjectsDialog({ currentId, onOpen, onNew, onDuplicate, onDelete, onExport, onImport, onClose, version }: Props) {
  const [projects, setProjects] = useState<Project[] | null>(null)
  const [error, setError] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    listProjects().then(setProjects, (e: Error) => setError(e.message))
  }, [version])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="projects-title">
        <header className="modal-head">
          <h2 id="projects-title">Projeler</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Kapat">✕</button>
        </header>
        <p className="field-hint modal-note">
          Değişiklikler bu tarayıcıya otomatik kaydedilir (görseller dahil). Yedek almak ya da başka bir bilgisayarda
          açmak için projeyi dosyaya kaydedebilirsin.
        </p>

        <ul className="project-list">
          {error && <li className="field-hint">Projeler okunamadı: {error}</li>}
          {!projects && !error && <li className="field-hint">Yükleniyor…</li>}
          {projects?.map((p) => (
            <li key={p.id} className={`project-row${p.id === currentId ? ' current' : ''}`}>
              <div className="project-info">
                <span className="project-name">
                  {p.name || 'Adsız kampanya'}
                  {p.id === currentId && <span className="preview-custom">Açık</span>}
                </span>
                <span className="field-hint">
                  {dateFmt.format(p.updatedAt)} · {p.campaign.products.length} ürün
                </span>
              </div>
              <div className="project-actions">
                {p.id !== currentId && (
                  <button type="button" className="btn-link" onClick={() => onOpen(p.id)}>Aç</button>
                )}
                <button type="button" className="btn-link" onClick={() => onDuplicate(p.id)}>Kopyala</button>
                <button
                  type="button"
                  className="btn-link danger"
                  onClick={() => {
                    if (window.confirm(`"${p.name || 'Adsız kampanya'}" projesi silinsin mi? Bu işlem geri alınamaz.`)) onDelete(p.id)
                  }}
                >
                  Sil
                </button>
              </div>
            </li>
          ))}
        </ul>

        <footer className="modal-foot">
          <button type="button" className="btn-primary" onClick={onNew}>+ Yeni proje</button>
          <button type="button" className="btn-ghost" onClick={() => fileInput.current?.click()}>Dosyadan aç</button>
          <button type="button" className="btn-ghost" onClick={onExport}>Açık projeyi dosyaya kaydet</button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) onImport(f)
              e.target.value = ''
            }}
          />
        </footer>
      </div>
    </div>
  )
}
