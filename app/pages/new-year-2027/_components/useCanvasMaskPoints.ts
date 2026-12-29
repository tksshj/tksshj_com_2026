'use client'
import { useEffect, useRef, useState } from 'react'

export type Vec3 = { x: number; y: number; z: number }

const TARGET_POINTS = 5000

export default function useCanvasMaskPoints({ text, ww, wh }: { text: string; ww: number; wh: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [points, setPoints] = useState<Vec3[]>([])

  useEffect(() => {
    if (ww <= 0 || wh <= 0) {
      return
    }
    let cancelled = false

    const run = async () => {
      await document.fonts.ready
      if (cancelled) {
        return
      }
      const canvas = document.createElement('canvas')
      canvasRef.current = canvas
      const context = canvas.getContext('2d')
      if (!context) {
        return
      }
      const fontSize = Math.min(ww * 0.3, wh * 0.125)

      canvas.width = ww
      canvas.height = wh
      context.clearRect(0, 0, ww, wh)

      context.fillStyle = '#1e2636'
      context.font = `${fontSize}px "Hina Mincho", serif`
      context.textAlign = 'center'
      context.textBaseline = 'middle'

      const chars = text.split('')
      const centerX = ww / 2
      const centerY = wh / 2
      const lineWh = fontSize * 1.25
      const startY = centerY - ((chars.length - 1) * lineWh) / 2 - wh * 0.0525

      chars.forEach((char, i) => {
        context.fillText(char, centerX, startY + i * lineWh)
      })

      const imageData = context.getImageData(0, 0, ww, wh)
      const data = imageData.data
      const raw: { x: number; y: number }[] = []
      for (let y = 0; y < wh; y++) {
        for (let x = 0; x < ww; x++) {
          const i = (y * ww + x) * 4
          if (data[i + 3] > 0) {
            raw.push({ x, y })
          }
        }
      }
      const ratio = TARGET_POINTS / raw.length
      const sampled = raw.filter(() => Math.random() < ratio)

      const normalized: Vec3[] = sampled.map((p) => {
        const x = (p.x / ww) * 2 - 1
        const y = -(p.y / wh) * 2 + 1
        return { x, y, z: 0 }
      })

      if (!cancelled) {
        setPoints(normalized)
      }
    }
    run()
    return () => {
      cancelled = true
    }
  }, [text, ww, wh])

  return {
    canvasRef: canvasRef,
    points: points,
  }
}
