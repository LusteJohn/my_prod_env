import { useEffect } from 'react'

export default function PhotoModal({ photo, onClose, onReplace }) {
  useEffect(() => {
    if (!photo) return undefined

    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [photo, onClose])

  if (!photo) return null

  return (
    <div
      className="photo-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Full-size scrapbook photo"
      onClick={event => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="photo-modal-content">
        <button type="button" className="photo-modal-close" aria-label="Close photo" onClick={onClose}>×</button>
        {photo.url
          ? <img className="photo-modal-image" src={photo.url} alt={photo.alt || 'Full-size scrapbook photo'} />
          : <p role="status">Loading photo…</p>}
        {onReplace && <button type="button" className="photo-modal-replace" onClick={onReplace}>Replace photo</button>}
      </div>
    </div>
  )
}
