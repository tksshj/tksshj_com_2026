'use client'
import { useMobile } from '@/app/_common'
import { Box } from '@mui/material'
import { RefObject, useEffect, useRef } from 'react'
import * as THREE from 'three'

export default function Canvas({ posRef, ww, wh }: { posRef: RefObject<number>; ww: number; wh: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (ww <= 0 || wh <= 0) {
      return
    }
    const canvas = canvasRef.current
    if (!canvas) {
      return
    }

    const scene = new THREE.Scene()

    const fov = 45
    const distance = wh / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)))

    const camera = new THREE.PerspectiveCamera(fov, ww / wh, 0.1, distance * 3)
    camera.position.z = distance

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(ww, wh, false)

    const cubeSize = 100
    const columns = Math.ceil(ww / cubeSize) + 1
    const rows = Math.ceil(wh / cubeSize) + 1

    const geometry = new THREE.BoxGeometry(cubeSize, cubeSize, cubeSize)
    const material = new THREE.MeshStandardMaterial({ color: 0xffffff })

    const cubes: THREE.Mesh[] = []

    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const cube = new THREE.Mesh(geometry, material)

        cube.position.set((column - (columns - 1) / 2) * cubeSize, (row - (rows - 1) / 2) * cubeSize, 0)

        scene.add(cube)
        cubes.push(cube)
      }
    }

    const light = new THREE.DirectionalLight(0xffffff, 2)
    light.position.set(1, 2, 3)
    scene.add(light)

    scene.add(new THREE.AmbientLight(0xffffff, 0.5))

    let rafId = 0
    let running = true
    let last = performance.now()
    let currentPos = posRef.current

    const animate = (now: number) => {
      if (!running) {
        return
      }
      const dt = (now - last) * 0.001
      last = now

      const smoothing = 1 - Math.exp(-10 * dt)
      currentPos += (posRef.current - currentPos) * smoothing

      cubes[1].position.z = currentPos * 100
      cubes[1].rotation.x = currentPos * 0.5
      cubes[1].rotation.y = currentPos * 0.5

      renderer.render(scene, camera)
      rafId = requestAnimationFrame(animate)
    }
    rafId = requestAnimationFrame(animate)

    return () => {
      running = false
      cancelAnimationFrame(rafId)
      geometry.dispose()
      material.dispose()
      renderer.dispose()
    }
  }, [posRef, ww, wh, canvasRef])

  return (
    <Box
      ref={canvasRef}
      component='canvas'
      sx={{
        width: '100%',
        height: '100%',
        display: 'block',
        pointerEvents: 'none',
      }}
    />
  )
}
