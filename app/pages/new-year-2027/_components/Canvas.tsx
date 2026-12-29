'use client'
import { useMobile } from '@/app/_common'
import { Box } from '@mui/material'
import { RefObject, useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import textFragmentShader from './text.frag'
import textVertexShader from './text.vert'
import useTextCanvas from './useTextCanvas'

export default function Canvas({ posRef, ww, wh }: { posRef: RefObject<number>; ww: number; wh: number }) {
  const mobile = useMobile()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const textCanvas = useTextCanvas({ text: '精進', ww, wh })

  useEffect(() => {
    if (ww <= 0 || wh <= 0 || !textCanvas) {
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

    const textTexture = new THREE.CanvasTexture(textCanvas)
    textTexture.colorSpace = THREE.SRGBColorSpace

    const cubeSize = mobile ? 75 : 150
    const columns = Math.ceil(ww / cubeSize) + 1
    const rows = Math.ceil(wh / cubeSize) + 1

    const geometry = new RoundedBoxGeometry(
      cubeSize,
      cubeSize,
      cubeSize,
      4, // 角の分割数
      5, // 角の丸み
    )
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

    const randomRotations = cubes.map(() => {
      const euler = new THREE.Euler(
        (Math.random() - 0.5) * Math.PI,
        (Math.random() - 0.5) * Math.PI,
        (Math.random() - 0.5) * Math.PI,
      )
      return new THREE.Quaternion().setFromEuler(euler)
    })

    const initialRotation = new THREE.Quaternion()
    const finalRotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI)

    const initialPositions = cubes.map((cube) => cube.position.clone())

    const groupCenters = cubes.map((_, index) => {
      const row = Math.floor(index / columns)
      const column = index % columns

      const groupRow = Math.floor(row / 2) * 2
      const groupColumn = Math.floor(column / 2) * 2

      // 端に2×2を作れない場合は、そのキューブを動かさない
      if (groupRow + 1 >= rows || groupColumn + 1 >= columns) {
        return null
      }

      const bottomLeft = initialPositions[groupRow * columns + groupColumn]
      const topRight = initialPositions[(groupRow + 1) * columns + groupColumn + 1]

      return new THREE.Vector2((bottomLeft.x + topRight.x) / 2, (bottomLeft.y + topRight.y) / 2)
    })

    const groupColumns = Math.floor(columns / 2)
    const groupRows = Math.floor(rows / 2)

    const groupDirections = Array.from({ length: groupColumns * groupRows }, () => (Math.random() < 0.5 ? -1 : 1))

    const cubeMaterials: THREE.MeshStandardMaterial[] = []

    cubes.forEach((cube, index) => {
      const start = initialPositions[index]
      const center = groupCenters[index]

      // グループ移動後のキューブの中心位置
      const finalCenter = new THREE.Vector2(start.x, start.y)

      if (center) {
        const row = Math.floor(index / columns)
        const column = index % columns
        const groupIndex = Math.floor(row / 2) * groupColumns + Math.floor(column / 2)
        const angle = (groupDirections[groupIndex] * Math.PI) / 2

        const x = start.x - center.x
        const y = start.y - center.y

        finalCenter.set(
          center.x + x * Math.cos(angle) - y * Math.sin(angle),
          center.y + x * Math.sin(angle) + y * Math.cos(angle),
        )
      }

      const cubeMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff })

      cubeMaterial.onBeforeCompile = (shader) => {
        shader.uniforms.uTextTexture = { value: textTexture }
        shader.uniforms.uTextCenter = { value: finalCenter }
        shader.uniforms.uResolution = { value: new THREE.Vector2(ww, wh) }

        // 裏返った後、裏面は z = cubeSize / 2 に来る
        shader.uniforms.uProjectionScale = {
          value: distance / (distance - cubeSize / 2),
        }

        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
            ${textVertexShader}`,
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
        vLocalPosition = position;
        vLocalNormal = normal;`,
          )

        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>
            ${textFragmentShader}`,
          )
          .replace(
            '#include <map_fragment>',
            `#include <map_fragment>
        diffuseColor.rgb = applyText(diffuseColor.rgb);`,
          )
      }

      cube.material = cubeMaterial
      cubeMaterials.push(cubeMaterial)
    })

    const boardZ = cubeSize / 2 + 2
    const boardScale = (distance - boardZ) / distance
    const boardWidth = ww * boardScale
    const boardHeight = wh * boardScale

    const board = new THREE.Group()
    board.position.z = boardZ
    scene.add(board)

    const boardGeometry = new THREE.PlaneGeometry(boardWidth, boardHeight)

    const boardMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })

    const boardMesh = new THREE.Mesh(boardGeometry, boardMaterial)
    boardMesh.renderOrder = 1
    board.add(boardMesh)

    const textMaterial = new THREE.MeshBasicMaterial({
      map: textTexture,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })

    const textMesh = new THREE.Mesh(boardGeometry, textMaterial)
    textMesh.position.z = 0.1
    textMesh.renderOrder = 2
    board.add(textMesh)

    const ambientLight = new THREE.AmbientLight(0xffffff, 2)
    scene.add(ambientLight)

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1)
    directionalLight.position.set(1, 2, 3)
    scene.add(directionalLight)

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

      const shrinkProgress = THREE.MathUtils.smoothstep(currentPos, 0, 0.3)
      const scatterProgress = THREE.MathUtils.smoothstep(currentPos, 0.1, 0.45)
      const alignProgress = THREE.MathUtils.smoothstep(currentPos, 0.5, 0.9)
      const growProgress = THREE.MathUtils.smoothstep(currentPos, 0.75, 0.9)
      const scale = 1 - shrinkProgress * 0.5 + growProgress * 0.5

      cubes.forEach((cube, index) => {
        cube.scale.setScalar(scale)

        if (currentPos < 0.5) {
          cube.quaternion.slerpQuaternions(initialRotation, randomRotations[index], scatterProgress)
        } else {
          cube.quaternion.slerpQuaternions(randomRotations[index], finalRotation, alignProgress)
        }

        const center = groupCenters[index]

        if (center) {
          const start = initialPositions[index]

          const row = Math.floor(index / columns)
          const column = index % columns
          const groupIndex = Math.floor(row / 2) * groupColumns + Math.floor(column / 2)
          const angle = ((groupDirections[groupIndex] * Math.PI) / 2) * alignProgress

          const inward = 1 - 0.15 * Math.sin(Math.PI * alignProgress)
          const x = (start.x - center.x) * inward
          const y = (start.y - center.y) * inward

          const cos = Math.cos(angle)
          const sin = Math.sin(angle)

          cube.position.x = center.x + x * cos - y * sin
          cube.position.y = center.y + x * sin + y * cos
        }
      })

      // スクロール開始時の白い板を消す
      const initialBoardOpacity = 1 - THREE.MathUtils.smoothstep(currentPos, 0, 0.1)

      // スクロール終盤に文字付きの板を表示する
      const finalBoardOpacity = THREE.MathUtils.smoothstep(currentPos, 0.9, 1)

      boardMaterial.opacity = Math.max(initialBoardOpacity, finalBoardOpacity)
      textMaterial.opacity = finalBoardOpacity

      renderer.render(scene, camera)
      rafId = requestAnimationFrame(animate)
    }
    rafId = requestAnimationFrame(animate)

    return () => {
      running = false
      cancelAnimationFrame(rafId)
      textTexture.dispose()
      geometry.dispose()
      material.dispose()
      renderer.dispose()
      boardGeometry.dispose()
      boardMaterial.dispose()
      textMaterial.dispose()
    }
  }, [posRef, ww, wh, canvasRef, textCanvas])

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
