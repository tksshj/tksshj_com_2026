'use client'
import { hepeuNavy } from '@/app/_common/theme'
import { Box, Typography } from '@mui/material'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'

export default function PageContent() {
  const nLvh = 5
  const lvhRef = useRef(0)
  const posRef = useRef(0)
  const [pos, setPos] = useState(0)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [{ ww, wh }, setSize] = useState({ ww: 0, wh: 0 })

  const handleScroll = () => {
    if (lvhRef.current == 0) {
      return
    }
    posRef.current = window.scrollY / (lvhRef.current * nLvh)
    setPos(posRef.current)
  }

  useEffect(() => {
    const docEl = document.documentElement
    const scrollableHeight = docEl.scrollHeight - docEl.clientHeight
    lvhRef.current = scrollableHeight / nLvh

    window.addEventListener('scroll', handleScroll)
    return () => {
      window.removeEventListener('scroll', handleScroll)
    }
  }, [])

  useLayoutEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      return
    }
    const observer = new ResizeObserver(([entry]) => {
      setSize({ ww: entry.contentRect.width, wh: entry.contentRect.height })
    })
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])

  return (
    <Box
      sx={{
        position: 'relative',
        height: `${100 * nLvh}lvh`,
      }}
    >
      <Box
        ref={canvasRef}
        sx={{
          position: 'fixed',
          left: '0',
          top: '-10lvh',
          width: '100vw',
          height: '120lvh',
          display: 'flex',
          justifyContent: 'center',
          backgroundColor: hepeuNavy[200],
        }}
      >
        <Box>
          <Typography component='p' variant='h1' sx={{ margin: '20lvh 0 0' }}>
            pos: {pos}
            <br />
            size: {`${ww}, ${wh}`}
          </Typography>
        </Box>
      </Box>
    </Box>
  )
}
