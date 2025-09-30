import React, { useRef, useState } from 'react'

export default function Uploader({ onUploaded }) {
  const [file, setFile] = useState(null)
  const [id, setId] = useState(null)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState(null)
  const inputRef = useRef(null)

  const uploadFile = (theFile) => {
    if (!theFile) return
    setError(null)
    setProgress(0)

    const form = new FormData()
    form.append('file', theFile)

    const xhr = new XMLHttpRequest()
    xhr.open('POST', import.meta.env.VITE_API + '/api/upload')

    // progress bar
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        setProgress(Math.round((e.loaded / e.total) * 100))
      }
    }

    xhr.onload = () => {
      try {
        if (xhr.status >= 200 && xhr.status < 300) {
          const resp = JSON.parse(xhr.responseText)
          setId(resp.id)
          onUploaded?.(resp)
        } else {
          setError(`Upload failed: ${xhr.status} ${xhr.responseText || ''}`)
        }
      } catch (e) {
        setError('Upload response parse error')
      } finally {
        // allow choosing the same file again (so change event fires)
        if (inputRef.current) inputRef.current.value = ''
      }
    }

    xhr.onerror = () => setError('Network error during upload')

    xhr.send(form)
  }

  const handleSelect = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f)          // re-render automatically
    uploadFile(f)       
  }

  const isImage = file?.type?.startsWith('image/')
  const isVideo = file?.type?.startsWith('video/')

  return (
    <div style={{ display: 'grid', gap: 12, maxWidth: 640 }}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*,video/*"
        onChange={handleSelect}    // auto re-render / auto-upload
        className='liquid'
      />

      {progress > 0 && progress < 100 && <p>Uploading… {progress}%</p>}
      {error && <p style={{ color: 'crimson' }}>{error}</p>}

      {id && (
        <div style={{ marginTop: 16 }}>
          {isImage && (
            <img
              alt="uploaded"
              style={{ maxWidth: 400 }}
              src={`${import.meta.env.VITE_API}/api/stream/${id}`}
            />
          )}
          {isVideo && (
            <video
              style={{ maxWidth: 600 }}
              controls
              src={`${import.meta.env.VITE_API}/api/stream/${id}`}
            />
          )}
          {!isImage && !isVideo && (
            <a href={`${import.meta.env.VITE_API}/api/stream/${id}`} target="_blank" rel="noreferrer">
              Open file
            </a>
          )}
        </div>
      )}
    </div>
  )
}
