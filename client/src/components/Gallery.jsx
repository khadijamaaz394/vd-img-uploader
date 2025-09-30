import { useEffect, useState } from 'react'

function prettySize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1)} KB`
  const mb = kb / 1024
  return `${mb.toFixed(1)} MB`
}

export default function Gallery({ limit = 50 }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        setLoading(true)
        setError(null)
        const r = await fetch(`${import.meta.env.VITE_API}/api/list?limit=${encodeURIComponent(limit)}`)
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        const data = await r.json()
        if (!cancelled) setItems(data)
      } catch (e) {
        if (!cancelled) setError(e.message || 'Failed to load list')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [limit])

  if (loading) {
    return (
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(220px,1fr))',gap:16}}>
        {Array.from({length: 8}).map((_,i)=>(
          <div key={i} style={{border:'1px solid #eee',borderRadius:12,padding:8}}>
            <div style={{height:140,background:'#f3f4f6',borderRadius:8}} />
            <div style={{height:10,background:'#f3f4f6',marginTop:10,borderRadius:4,width:'70%'}} />
            <div style={{height:10,background:'#f3f4f6',marginTop:8,borderRadius:4,width:'40%'}} />
          </div>
        ))}
      </div>
    )
  }

  if (error) {
    return <p style={{color:'crimson'}}>Error: {error}</p>
  }

  if (!items.length) {
    return <p style={{opacity:.7}}>No uploads yet.</p>
  }

  return (
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(220px,1fr))',gap:16}}>
      {items.map(item => {
        const src = `${import.meta.env.VITE_API}/api/stream/${item._id}`
        const isImg = item.mimetype?.startsWith('image/')
        const isVid = item.mimetype?.startsWith('video/')
        return (
          <div key={item._id} style={{border:'1px solid #e5e7eb',borderRadius:12,padding:8}}>
            <div
              style={{
                aspectRatio:'16/9',
                display:'grid',
                placeItems:'center',
                overflow:'hidden',
                borderRadius:8,
                background:'#f9fafb'
              }}
            >
              {isImg ? (
                <img
                  src={src}
                  alt={item.filename}
                  loading="lazy"
                  style={{width:'100%',height:'100%',objectFit:'cover'}}
                />
              ) : isVid ? (
                <video
                  src={src}
                  controls
                  style={{width:'100%'}}
                />
              ) : (
                <a href={src} target="_blank" rel="noreferrer">Open file</a>
              )}
            </div>
            <div style={{marginTop:8,fontSize:12,opacity:.85}}>
              <div title={item.filename} style={{whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>
                {item.filename}
              </div>
              <div>{prettySize(item.length)} • {item.mimetype}</div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
