'use client'
import { ArrowDownward } from '@mui/icons-material'
import { Box } from '@mui/material'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Canvas from './Canvas'

export default function PageContent() {
  const canvasContainerRef = useRef<HTMLDivElement | null>(null)
  const [{ ww, wh }, setSize] = useState({ ww: 0, wh: 0 })
  const posRef = useRef(0)

  const iconContainerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const handleScroll = () => {
      const docEl = document.documentElement
      const scrollableHeight = docEl.scrollHeight - docEl.clientHeight
      if (scrollableHeight <= 0) {
        posRef.current = 0
        return
      }
      posRef.current = Math.min(1.0, window.scrollY / scrollableHeight)
      if (iconContainerRef.current) {
        iconContainerRef.current.style.opacity = posRef.current > 0.05 ? '0' : '1'
      }
    }
    window.addEventListener('scroll', handleScroll)
    handleScroll()
    return () => {
      window.removeEventListener('scroll', handleScroll)
    }
  }, [])

  useLayoutEffect(() => {
    const canvasContainer = canvasContainerRef.current
    if (!canvasContainer) {
      return
    }
    const observer = new ResizeObserver(([entry]) => {
      setSize({ ww: entry.contentRect.width, wh: entry.contentRect.height })
    })
    observer.observe(canvasContainer)
    return () => observer.disconnect()
  }, [])

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100vw',
        height: '300lvh',
      }}
    >
      <Box
        ref={canvasContainerRef}
        sx={{
          position: 'fixed',
          left: '0',
          top: '-10lvh',
          width: '100vw',
          height: '120lvh',
        }}
      >
        <Canvas posRef={posRef} ww={ww} wh={wh} />
      </Box>

      <Box
        ref={iconContainerRef}
        sx={{
          position: 'fixed',
          insets: '0',
          width: '100vw',
          height: '100vh',
          zIndex: '99',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          mixBlendMode: 'multiply',
        }}
      >
        <ArrowDownward sx={{ fontSize: '20vw', color: '#2e2636' }} />
      </Box>

      {/* フォントをロードする必要がある */}
      <span
        style={{
          position: 'absolute',
          opacity: 0,
          pointerEvents: 'none',
          fontFamily: '"Hina Mincho", serif',
        }}
      >
        佳境
      </span>
    </Box>
  )
}
