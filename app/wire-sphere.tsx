'use client'

import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import * as THREE from 'three'

const IDLE_SPIN = 2 // radians per second
const TURN_SPEED = 4 // how quickly it spins round when clicked

export type WireSphereHandle = {
  /** Centre and size in px; `roll` turns it as it travels. */
  place: (x: number, y: number, size: number, opacity: number, roll: number) => void
}

type WireSphereProps = {
  ref: Ref<WireSphereHandle>
  mode: 'home' | 'title' | 'toggle' // clickable on Home, to enter, and as the toggle on Experiences
  flipped: boolean
  onClick: () => void
}

/** The wireframe sphere that follows you through the site; space.tsx decides where it goes. */
export default function WireSphere({ ref, mode, flipped, onClick }: WireSphereProps) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const state = useRef({ flipped, size: 0, roll: 0 })
  const placed = useRef('')

  useImperativeHandle(ref, () => ({
    place(x, y, size, opacity, roll) {
      state.current.size = size
      state.current.roll = roll
      const key = [x, y, size, opacity].map((value) => value.toFixed(2)).join()
      if (key === placed.current) return
      placed.current = key
      const { style } = buttonRef.current!
      style.width = style.height = `${size}px`
      style.transform = `translate(${x - size / 2}px, ${y - size / 2}px)`
      style.opacity = String(opacity)
    },
  }), [])

  useEffect(() => { state.current.flipped = flipped }, [flipped])

  useEffect(() => {
    const host = buttonRef.current!.querySelector<HTMLElement>('.wire-sphere-ball')!
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    } catch {
      return // no WebGL: the button still works
    }
    host.append(renderer.domElement)

    const scene = new THREE.Scene()
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(1, 9, 7),
      new THREE.MeshBasicMaterial({ color: 0x000000, wireframe: true }),
    )
    const tilt = new THREE.Group()
    tilt.rotation.set(0.35, 0, 0.2)
    tilt.add(sphere)
    // Invisible, but hides the lines round the back
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.9, 24, 16), new THREE.MeshBasicMaterial({ colorWrite: false }))
    core.renderOrder = -1
    tilt.add(core)
    scene.add(tilt)
    const camera = new THREE.OrthographicCamera(-1.05, 1.05, 1.05, -1.05, 0.1, 10)
    camera.position.z = 4

    let frameId = 0
    let last = performance.now()
    let idle = 0
    let turn = state.current.flipped ? Math.PI : 0
    let drawnSize = 0
    let drawnAngle = NaN
    const step = (now: number) => {
      frameId = requestAnimationFrame(step)
      const delta = Math.min((now - last) / 1000, 0.1)
      last = now
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches
      const { flipped, roll } = state.current
      if (!still) idle += IDLE_SPIN * delta
      turn += ((flipped ? Math.PI : 0) - turn) * (still ? 1 : 1 - Math.exp(-TURN_SPEED * delta))

      const size = Math.ceil(state.current.size)
      const angle = idle + turn + (still ? 0 : roll)
      if (!size || (size === drawnSize && angle === drawnAngle)) return
      if (size !== drawnSize) {
        renderer.setPixelRatio(Math.max(devicePixelRatio, 2)) // stays crisp when it grows on hover
        renderer.setSize(size, size, false)
        drawnSize = size
      }
      drawnAngle = sphere.rotation.y = angle
      renderer.render(scene, camera)
    }
    frameId = requestAnimationFrame(step)

    return () => {
      cancelAnimationFrame(frameId)
      sphere.geometry.dispose()
      sphere.material.dispose()
      core.geometry.dispose()
      core.material.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  return (
    <button
      ref={buttonRef}
      type="button"
      className={`wire-sphere wire-sphere--${mode}`}
      disabled={mode === 'title'}
      aria-hidden={mode === 'title'}
      aria-label={mode === 'home' ? 'Enter: go to About Me' : flipped ? 'Show experience' : 'Show education'}
      onClick={onClick}
    >
      <span className="wire-sphere-ball" />
    </button>
  )
}
