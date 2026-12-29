'use client'
import { ArrowDownward } from '@mui/icons-material'
import { Box, Typography } from '@mui/material'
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

      if (0.05 < posRef.current && iconContainerRef.current) {
        iconContainerRef.current.style.display = 'none'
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
      console.log(`canvasContainer: ${entry.contentRect.height}`)
    })
    observer.observe(canvasContainer)
    return () => observer.disconnect()
  }, [])

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100vw',
        height: '500lvh',
        background: 'linear-gradient(182deg, #00000000, #00000000, #000000E0, #00000000)',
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
        sx={{
          position: 'fixed',
          left: '0',
          top: '0',
          width: '100vw',
          height: { xs: '80lvh', md: '85lvh' },
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          mixBlendMode: 'overlay',
        }}
      >
        <Typography
          component='h1'
          variant='h1'
          sx={{
            fontWeight: '900',
            fontSize: `20vmin`,

            animation: 'fadeIn 2s ease-out forwards',
            '@keyframes fadeIn': {
              '0%': {
                opacity: '0',
                transform: 'translateY(3vmin) scale(0.9)',
              },
              '10%': {
                opacity: '0.2',
                transform: 'translateY(0), scale(1.0)',
              },
              '20%': {
                opacity: '0.4',
              },
              '100%': {
                opacity: '0.6',
                transform: 'translateY(0), scale(1.0)',
              },
            },
          }}
        >
          HEPEU
        </Typography>
      </Box>
    </Box>
  )
}

/*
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
        }}
      >
        <ArrowDownward sx={{ fontSize: '20vw', color: (theme) => theme.palette.text.primary }} />
      </Box>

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
 */
