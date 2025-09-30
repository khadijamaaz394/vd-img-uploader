import React, { useState } from 'react'
import Uploader from '../components/Uploader.jsx'
import Gallery from '../components/Gallery.jsx'

export default function Home() {
  const [refreshKey, setRefreshKey] = useState(0)
  const [lastUpload, setLastUpload] = useState(null)

  const handleUploaded = (resp) => {
    // res={ id, filename, mimetype }
    setLastUpload(resp)
    setRefreshKey(k => k + 1) // re-mount Gallery to fetch latest list
  }

  const streamUrl = lastUpload
    ? `${import.meta.env.VITE_API}/api/stream/${lastUpload.id}`
    : null

  const isImage = lastUpload?.mimetype?.startsWith('image/')
  const isVideo = lastUpload?.mimetype?.startsWith('video/')

  return (
    <div style={{ display: 'grid', gap: 24, maxWidth: 960, margin: '0 auto', padding: 24 }}>
      <header>
        <h1 style={{ margin: 0 }}>MERN Media (GridFS)</h1>
        <p style={{ opacity: 0.75, margin: '6px 0 0' }}>
          Upload an image or video — it will stream back from MongoDB and show below.
        </p>
      </header>

      {/* Uploader auto-uploads on file select and calls onUploaded */}
      <Uploader onUploaded={handleUploaded} />

      {lastUpload && (
        <div
          style={{
            border: '1px solid #cfe8cf',
            background: '#f4fff4',
            color: '#20462a',
            borderRadius: 12,
            padding: 12
          }}
        >
          <strong>Uploaded!</strong> {lastUpload.filename}{' '}
          <a href={streamUrl} target="_blank" rel="noreferrer" style={{ marginLeft: 8 }}>
            Open stream
          </a>
          <div style={{ marginTop: 8 }}>
            {isImage && (
              <img
                alt={lastUpload.filename}
                src={streamUrl}
                style={{ maxWidth: 320, borderRadius: 8, display: 'block' }}
              />
            )}
            {isVideo && (
              <video
                src={streamUrl}
                controls
                style={{ maxWidth: 480, borderRadius: 8, display: 'block' }}
              />
            )}
          </div>
        </div>
      )}

      <section>
        <h2 style={{ margin: '8px 0' }}>Recent uploads</h2>
        <Gallery key={refreshKey} />
      </section>
    </div>
  )
}
