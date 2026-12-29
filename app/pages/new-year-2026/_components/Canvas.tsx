'use client'
import { useMobile } from '@/app/_common'
import { Box } from '@mui/material'
import { RefObject, useEffect, useRef } from 'react'
import * as THREE from 'three'
import bgFragmentShader from './bg.frag'
import bgVertexShader from './bg.vert'
import kakyoFragmentShader from './kakyo.frag'
import kakyoVertexShader from './kakyo.vert'
import useCanvasMaskPoints from './useCanvasMaskPoints'

function shuffleIndices(n: number) {
  const arr = new Uint32Array(n)
  for (let i = 0; i < n; i++) arr[i] = i

  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = arr[i]
    arr[i] = arr[j]
    arr[j] = tmp
  }

  return arr
}

export default function Canvas({ posRef, ww, wh }: { posRef: RefObject<number>; ww: number; wh: number }) {
  const mobile = useMobile()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const { canvasRef: kakyoCanvasRef, points } = useCanvasMaskPoints({ text: '佳境', ww, wh })

  useEffect(() => {
    if (ww <= 0 || wh <= 0 || !kakyoCanvasRef.current || points.length <= 0) {
      return
    }
    const canvas = canvasRef.current
    if (!canvas) {
      return
    }

    const scene = new THREE.Scene()
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 10)
    camera.position.z = 1

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(ww, wh, false)

    const texture = new THREE.CanvasTexture(kakyoCanvasRef.current)
    texture.minFilter = THREE.LinearFilter
    texture.magFilter = THREE.LinearFilter
    texture.needsUpdate = true

    const textureMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTexture: { value: texture },
        uPos: { value: 0 },
      },
      vertexShader: bgVertexShader,
      fragmentShader: bgFragmentShader,
    })

    const textureGeometry = new THREE.BufferGeometry()
    textureGeometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
    )
    textureGeometry.setIndex([0, 1, 2, 0, 2, 3])

    const textureMesh = new THREE.Mesh(textureGeometry, textureMaterial)
    scene.add(textureMesh)

    const total = points.length
    const gridSize = Math.floor(Math.sqrt(total))
    const usable = gridSize * gridSize

    const pointsGeometry = new THREE.BufferGeometry()

    const pointsPositions = new Float32Array(points.flatMap((p) => [p.x, p.y, p.z]))
    pointsGeometry.setAttribute('position', new THREE.BufferAttribute(pointsPositions, 3))

    const shuffle = shuffleIndices(usable)

    const positions = new Float32Array(usable * 3)
    for (let i = 0; i < usable; i++) {
      const p = points[shuffle[i]]
      positions[i * 3 + 0] = p.x
      positions[i * 3 + 1] = p.y
      positions[i * 3 + 2] = p.z
    }

    pointsGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))

    const indices = new Float32Array(usable)
    for (let i = 0; i < usable; i++) indices[i] = i
    pointsGeometry.setAttribute('aIndex', new THREE.BufferAttribute(indices, 1))

    const pointsMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uStrength: { value: 1.0 },
        uPos: { value: 0 },
        uGridW: { value: gridSize },
        uGridH: { value: gridSize },
        uResolution: { value: new THREE.Vector2(ww, wh) },
      },
      vertexShader: kakyoVertexShader,
      fragmentShader: kakyoFragmentShader,
    })

    const pointsMesh = new THREE.Points(pointsGeometry, pointsMaterial)
    scene.add(pointsMesh)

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

      textureMaterial.uniforms.uPos.value = currentPos

      pointsMaterial.uniforms.uTime.value += dt

      const pointsPos = currentPos < 0.5 ? Math.min(1.0, currentPos / 0.4) : 1.0 - (currentPos - 0.5) / 0.5
      pointsMaterial.uniforms.uPos.value = Math.min(1.0, pointsPos)

      renderer.render(scene, camera)
      rafId = requestAnimationFrame(animate)
    }
    rafId = requestAnimationFrame(animate)

    return () => {
      running = false
      cancelAnimationFrame(rafId)
      renderer.dispose()
      textureGeometry.dispose()
      textureMaterial.dispose()
      pointsGeometry.dispose()
      pointsMaterial.dispose()
    }
  }, [posRef, ww, wh, canvasRef, points, kakyoCanvasRef])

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
