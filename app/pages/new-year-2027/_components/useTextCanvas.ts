'use client'
import { useEffect, useState } from 'react'

export default function useTextCanvas({ text, ww, wh }: { text: string; ww: number; wh: number }) {
  const [textCanvas, setTextCanvas] = useState<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (ww <= 0 || wh <= 0) {
      return
    }

    let cancelled = false

    const draw = async () => {
      const fontSize = Math.min(ww * 0.3, wh * 0.125)
      const font = `${fontSize}px "Hina Mincho"`

      await document.fonts.load(font, text)
      if (cancelled) {
        return
      }

      const canvas = document.createElement('canvas')
      canvas.width = Math.ceil(ww)
      canvas.height = Math.ceil(wh)

      const context = canvas.getContext('2d')
      if (!context) {
        return
      }

      context.clearRect(0, 0, canvas.width, canvas.height)
      context.fillStyle = '#1e2636'
      context.font = `${font}, serif`
      context.textAlign = 'center'
      context.textBaseline = 'middle'
      const chars = Array.from(text)
      const centerX = ww / 2
      const centerY = wh / 2
      const lineHeight = fontSize * 1.25
      const startY = centerY - ((chars.length - 1) * lineHeight) / 2 - wh * 0.0525

      chars.forEach((char, index) => {
        context.fillText(char, centerX, startY + index * lineHeight)
      })

      setTextCanvas(canvas)
    }

    void draw()

    return () => {
      cancelled = true
    }
  }, [text, ww, wh])

  return textCanvas
}
