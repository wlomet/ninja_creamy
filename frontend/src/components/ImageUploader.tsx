import { useEffect, useState, type ChangeEvent } from 'react'

const ACCEPTED_TYPES = 'image/jpeg,image/png,image/webp'

interface ImageUploaderProps {
  files: File[]
  maxFiles: number
  onChange: (files: File[]) => void
}

export function ImageUploader({ files, maxFiles, onChange }: ImageUploaderProps) {
  const [previews, setPreviews] = useState<string[]>([])

  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file))
    setPreviews(urls)
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [files])

  function handleSelect(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? [])
    onChange([...files, ...selected].slice(0, maxFiles))
    event.target.value = ''
  }

  return (
    <div className="stack">
      <input type="file" accept={ACCEPTED_TYPES} multiple onChange={handleSelect} disabled={files.length >= maxFiles} />
      <p className="muted">JPEG, PNG ou WEBP, 5 Mo maximum par image.</p>
      <div className="thumbs">
        {previews.map((url, index) => (
          <div key={url} className="thumb-card">
            <img src={url} alt={`Aperçu ${index + 1}`} />
            <button type="button" className="secondary" onClick={() => onChange(files.filter((_, i) => i !== index))}>
              Retirer
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
