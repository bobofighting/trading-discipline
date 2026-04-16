import { useEffect } from 'react'

/**
 * 监听全局粘贴事件，从剪贴板提取图片。
 * @param {(blob: Blob) => void} onImagePaste  每粘贴一张图调一次
 * @param {boolean} enabled                    是否启用（用来在弹窗关闭时停止监听）
 */
export function useClipboardPaste(onImagePaste, enabled = true) {
  useEffect(() => {
    if (!enabled) return

    const handler = (e) => {
      // 如果焦点在可编辑输入框里（不是空白区域），允许普通粘贴行为
      const target = e.target
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)

      const items = e.clipboardData?.items
      if (!items) return

      let foundImage = false
      for (const item of items) {
        if (item.type && item.type.startsWith('image/')) {
          const blob = item.getAsFile()
          if (blob) {
            foundImage = true
            onImagePaste(blob)
          }
        }
      }

      // 如果粘贴的是图片，阻止默认行为（否则有些浏览器会尝试在 textarea 里粘贴奇怪的东西）
      if (foundImage) {
        e.preventDefault()
      } else if (!isEditable) {
        // 非编辑区的普通粘贴，也阻止一下（通常什么都不会发生）
      }
    }

    window.addEventListener('paste', handler)
    return () => window.removeEventListener('paste', handler)
  }, [onImagePaste, enabled])
}
