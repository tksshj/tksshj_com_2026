'use client'
import { useMobile } from '@/app/_common'
import { Box } from '@mui/material'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import fragmentShader from './frag.glsl'
import vertexShader from './vert.glsl'

export default function Canvas() {
  const mobile = useMobile()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [{ ww, wh }, setSize] = useState({ ww: 0, wh: 0 })

  useEffect(() => {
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

  useEffect(() => {
    if (ww <= 0 || wh <= 0) {
      return
    }
    const canvas = canvasRef.current
    if (!canvas) {
      return
    }
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(75, ww / wh, 0.1, 100)
    camera.position.z = 5

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
    })

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(ww, wh, false)

    const particleCount = 4000

    const positions = new Float32Array(particleCount * 3)
    const speeds = new Float32Array(particleCount)
    const sizes = new Float32Array(particleCount)
    const offsets = new Float32Array(particleCount)

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3
      positions[i3 + 0] = Math.random() * 12.0 - 6.0
      positions[i3 + 1] = Math.random() * 12.0 - 6.0
      positions[i3 + 2] = Math.random() * 10.0 - 5.0

      speeds[i] = Math.random() * 0.4
      sizes[i] = (Math.random() * 3.75 + 1.5) * Math.min(window.devicePixelRatio, 2) * (mobile ? 0.5 : 1.0)
      offsets[i] = Math.random() * Math.PI * 2
    }

    const geometry = new THREE.BufferGeometry()

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1))
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))
    geometry.setAttribute('aOffset', new THREE.BufferAttribute(offsets, 1))

    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uRotation: { value: new THREE.Vector2(0, 0) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })

    const points = new THREE.Points(geometry, material)
    scene.add(points)

    const timer = new THREE.Timer()
    let animationFrameId = 0

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate)

      timer.update()
      const targetX = (window.scrollY / (wh * 4)) * Math.PI * 2.0
      const rotation = material.uniforms.uRotation.value
      const smoothing = 1 - Math.exp(-10 * timer.getDelta())
      rotation.x += (targetX - rotation.x) * smoothing

      const elapsed = timer.getElapsed()
      material.uniforms.uTime.value = elapsed
      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(animationFrameId)
      scene.remove(points)
      geometry.dispose()
      material.dispose()
      renderer.dispose()
    }
  }, [mobile, ww, wh])

  return (
    <Box
      ref={canvasRef}
      component='canvas'
      sx={{
        position: 'fixed',
        inset: 0,
        top: '-10lvh',
        width: '100vw',
        height: '120lvh',
        display: 'block',
        pointerEvents: 'none',
      }}
    />
  )
}
