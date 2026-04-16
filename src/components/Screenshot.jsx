import { useEffect, useState } from 'react'
import { loadScreenshot } from '../utils/storage'

export default function Screenshot({ id, onClick }) {
  const [url, setUrl] = useState(null)

  useEffect(() => {
    let active = true
    let objUrl = null
    loadScreenshot(id).then((blob) => {
      if (!active || !blob) return
      objUrl = URL.createObjectURL(blob)
      setUrl(objUrl)
    })
    return () => {
      active = false
      if (objUrl) URL.revokeObjectURL(objUrl)
    }
  }, [id])

  return (
    <div className="screenshot-item" onClick={() => url && onClick?.(url)}>
      {url ? (
        <img src={url} alt="截图" />
      ) : (
        <div className="screenshot-item-placeholder">加载中...</div>
      )}
    </div>
  )
}
