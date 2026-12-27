'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { CSS3DObject, CSS3DRenderer } from 'three/examples/jsm/renderers/CSS3DRenderer.js'
import { createAsteroidBelt, type BeltState } from './asteroid-belt'
import { createBurn } from './burn'
import { createPhotoGlobe } from './photo-globe'
import type { PickerState } from './photo-picker'
import { createStarStreaks } from './star-streaks'
import WireSphere, { type WireSphereHandle } from './wire-sphere'

// One entry per page, in nav order: where it floats, and which way it faces.
// They zigzag so the camera never flies through a frame on its way to the next one.
const PLACES: { pos: [number, number, number]; rotY: number }[] = [
  { pos: [-30, -4, 18], rotY: 0.6 }, // Home: just the sphere
  { pos: [0, 0, 0], rotY: 0 }, // About me
  { pos: [30, 4, -14], rotY: -0.6 }, // Projects
  { pos: [-6, -5, -46], rotY: 0.6 }, // Skills
  { pos: [30, 4, -78], rotY: -0.6 }, // Experiences
]
const HOME = 0
const ABOUT = 1
const EXPERIENCES = 4
// Space burns away to white along this stretch of the way to Experiences
const BURN_START = EXPERIENCES - 0.65
const BURN_END = EXPERIENCES - 0.05
// The sphere's size on Experiences, where it is the button between experience and education
const TOGGLE_SIZE = 0.156 // as a share of the screen's width: all the room beside the panel...
const TOGGLE_MARGIN = 38 // ...minus this many px, for the scrollbar and growing on hover
const TOGGLE_MIN = 76
const TOGGLE_MAX = 240

const FOV = 60
const STAR_COUNT = 6000
const STAR_CLEARANCE = 6 // keeps stars from passing right in front of the camera
const GLIDE = 5 // lower = the camera trails further behind the scroll
const PULL_RANGE = 0.15 // how close to a page (in pages) you must stop to be pulled onto it
const PULL_DELAY = 200 // ms without scrolling before the pull

const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const maxScroll = () => document.documentElement.scrollHeight - innerHeight

let headingTo: number | null = null // set while flying to a page, so nothing pulls the camera aside on the way

/** Scrolls to a page's stop; the camera follows the scroll position. */
export function travelTo(index: number) {
  headingTo = index
  scrollTo({
    top: (index / (PLACES.length - 1)) * maxScroll(),
    behavior: prefersReducedMotion() ? 'instant' : 'smooth',
  })
}

// Soft round dot, so stars aren't drawn as squares
function createStarTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')!
  const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  glow.addColorStop(0, 'rgba(255,255,255,1)')
  glow.addColorStop(0.3, 'rgba(255,255,255,0.8)')
  glow.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(canvas)
}

function createStars(path: THREE.Curve<THREE.Vector3>) {
  const rand = THREE.MathUtils.randFloat
  const route = path.getPoints(80)
  const positions: number[] = []
  const v = new THREE.Vector3()

  while (positions.length < STAR_COUNT * 3) {
    v.set(rand(-90, 115), rand(-70, 70), rand(-210, 50)) // a box around the whole route
    if (route.some((point) => point.distanceTo(v) < STAR_CLEARANCE)) continue
    positions.push(v.x, v.y, v.z)
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  const mat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.3,
    map: createStarTexture(),
    transparent: true,
    depthWrite: false,
  })
  return new THREE.Points(geo, mat)
}

type SpaceProps = {
  pages: { id: string; content: ReactNode }[]
  active: number
  onActiveChange: (index: number) => void
  belt: BeltState
  beltPage: number // which page the asteroids orbit
  beltCount: number
  picker: PickerState
  flipped: boolean // Experiences is showing its Education side
  onFlip: () => void
  onEnter: () => void // the sphere was clicked on Home
}

export default function Space({ pages, active, onActiveChange, belt, beltPage, beltCount, picker, flipped, onFlip, onEnter }: SpaceProps) {
  const starsRef = useRef<HTMLDivElement>(null)
  const framesRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef<HTMLDivElement>(null)
  const sphereRef = useRef<WireSphereHandle>(null)

  useEffect(() => {
    const starsHost = starsRef.current!
    const framesHost = framesRef.current!
    const elements = [...framesHost.querySelectorAll<HTMLElement>('.space-frame')]

    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 300)

    // ---------- frames ----------
    const cssRenderer = new CSS3DRenderer()
    const cssScene = new THREE.Scene()
    const frames = elements.map((element, i) => {
      const frame = new CSS3DObject(element)
      frame.position.set(...PLACES[i].pos)
      frame.rotation.y = PLACES[i].rotY
      cssScene.add(frame)
      return frame
    })
    framesHost.appendChild(cssRenderer.domElement)

    // ---------- camera route ----------
    const path = new THREE.CatmullRomCurve3(frames.map((frame) => frame.position.clone()))

    let needsRender = true
    const asteroids = createAsteroidBelt(beltCount, prefersReducedMotion(), () => { needsRender = true })
    const photos = createPhotoGlobe(framesHost, picker, prefersReducedMotion(), () => { needsRender = true })
    const pixelRatio = () => Math.min(devicePixelRatio, 2)

    const layout = () => {
      const scale = 16 / Math.max(innerWidth, innerHeight) // px -> world units
      // At this distance 1 CSS px covers exactly 1 screen px, so text stays sharp
      const distance = (innerHeight * scale) / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)))

      frames.forEach((frame, i) => {
        frame.scale.setScalar(scale)
        path.points[i].set(0, 0, distance).applyQuaternion(frame.quaternion).add(frame.position)
      })
      camera.aspect = innerWidth / innerHeight
      photos.layout(path.points[ABOUT], frames[ABOUT].quaternion, distance, scale, elements[ABOUT])
      asteroids.layout(frames[beltPage], distance, camera.aspect, Math.tan(THREE.MathUtils.degToRad(FOV / 2)))
      camera.updateProjectionMatrix()
      cssRenderer.setSize(innerWidth, innerHeight)
    }
    layout()

    // ---------- stars ----------
    const scene = new THREE.Scene()
    const stars = createStars(path)
    const streaks = createStarStreaks(stars)
    const burn = createBurn()
    scene.add(burn.mesh, stars, streaks.lines, asteroids.group, photos.group)

    let renderer: THREE.WebGLRenderer | null = null
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
      renderer.setPixelRatio(pixelRatio())
      renderer.setSize(innerWidth, innerHeight)
      starsHost.appendChild(renderer.domElement)
    } catch {
      // No WebGL: the pages still work, just without stars
    }

    // ---------- loop ----------
    const readScroll = () => THREE.MathUtils.clamp(scrollY / Math.max(maxScroll(), 1), 0, 1)
    let progress = readScroll()
    let scrolled = progress // where the scroll is; the camera's progress trails behind it
    let lastActive = -1
    let frameId = 0
    let lastTime = performance.now()

    // ---------- the sphere: centred on Home, by the Earth on About Me, then beside each page's title, then the hinge on Experiences ----------
    const spots = elements.map((element) => element.querySelector<HTMLElement>('[data-sphere]'))
    /** Where the sphere belongs while a page is parked in front of the camera, in screen px. */
    const sphereSpot = (page: number) => {
      if (page === ABOUT) { // above the Earth, or in an open photo's button
        const { x, y, size } = photos.sphere
        return { x: (innerWidth - elements[page].offsetWidth) / 2 + x, y: (innerHeight - elements[page].offsetHeight) / 2 + y, size, opacity: 1 }
      }
      const target = spots[page]
      if (!target) return { x: innerWidth / 2, y: innerHeight / 2, size: Math.min(120, innerWidth * 0.24), opacity: 1 }

      // Adds up plain layout positions, so the frame's own tilt mid-flight doesn't matter
      const element = elements[page]
      let left = 0
      let top = 0
      let measured: Element | null = target
      for (let node: HTMLElement | null = target; node && node !== element; node = node.parentElement) {
        if (node === measured) {
          left += node.offsetLeft + (node === target ? 0 : node.clientLeft)
          top += node.offsetTop + (node === target ? 0 : node.clientTop)
          measured = node.offsetParent
        }
        if (node !== target) top -= node.scrollTop
        const { transform } = getComputedStyle(node)
        if (transform !== 'none') {
          const matrix = new DOMMatrixReadOnly(transform)
          left += matrix.m41
          top += matrix.m42
        }
      }
      const x = (innerWidth - element.offsetWidth) / 2 + left
      const y = (innerHeight - element.offsetHeight) / 2 + top
      if (target.dataset.sphere === 'center') return { x, y, size: THREE.MathUtils.clamp(innerWidth * TOGGLE_SIZE - TOGGLE_MARGIN, TOGGLE_MIN, TOGGLE_MAX), opacity: 1 }

      const size = innerWidth <= 700 ? 22 : 40
      const covered = page === beltPage && belt.open // a project's window is over the title
      // Fades out with a title that scrolls off the top of its page
      return { x: x - size * 0.75, y: y + size * 0.25, size, opacity: covered ? 0 : THREE.MathUtils.smoothstep(top, 0, 24) }
    }
    let sphereOpacity = 1
    const placeSphere = (x: number, delta: number) => {
      const i = Math.min(Math.floor(x), elements.length - 2)
      const from = sphereSpot(i)
      const to = sphereSpot(i + 1)
      const t = THREE.MathUtils.smoothstep(x - i, 0, 1)
      const mix = THREE.MathUtils.lerp
      sphereOpacity += (mix(from.opacity, to.opacity, t) - sphereOpacity) * (1 - Math.exp(-12 * delta))
      sphereRef.current!.place(mix(from.x, to.x, t), mix(from.y, to.y, t), mix(from.size, to.size, t), sphereOpacity, x * Math.PI)
    }

    const animate = () => {
      frameId = requestAnimationFrame(animate)
      const now = performance.now()
      const delta = Math.min((now - lastTime) / 1000, 0.1) // seconds; same speed at any refresh rate
      lastTime = now

      const target = scrolled = readScroll()
      if (progress !== target) {
        progress += (target - progress) * (prefersReducedMotion() ? 1 : 1 - Math.exp(-GLIDE * delta))
        if (Math.abs(target - progress) < 0.00005) progress = target
        needsRender = true
      }

      // The asteroids gather as you leave a neighbouring page, and are gone while you're parked there
      const x = progress * (frames.length - 1)
      const presence = THREE.MathUtils.smoothstep(1 - Math.abs(x - beltPage), 0, 0.3)
      asteroids.group.visible = presence > 0
      asteroids.group.scale.setScalar(Math.max(asteroids.group.userData.fit * presence, 0.0001))
      if (presence > 0 && asteroids.update(delta, belt)) needsRender = true

      // The Earth spins beside About Me and fades as you leave
      photos.setOpacity(1 - THREE.MathUtils.smoothstep(Math.abs(x - ABOUT), 0.25, 0.7))
      if (photos.group.visible) photos.update(delta) // asks for a render itself

      placeSphere(x, delta)

      if (!needsRender) return // nothing moved, so don't burn GPU
      needsRender = false

      const i = Math.min(Math.floor(x), frames.length - 2)
      path.getPoint(progress, camera.position)
      camera.quaternion.slerpQuaternions(frames[i].quaternion, frames[i + 1].quaternion, x - i)
      if (streaks.update(camera, FOV, delta, prefersReducedMotion())) needsRender = true

      // Only the page you're leaving and the one you're reaching show, and just the one while parked
      const nearest = Math.round(x)
      const travelling = Math.min(Math.abs(x - nearest) * 6, 1)
      elements.forEach((element, n) => {
        const onThisLeg = n === i || n === i + 1
        element.style.opacity = n === nearest ? '1' : onThisLeg ? String(travelling) : '0'
      })

      if (nearest === ABOUT) {
        camera.updateMatrixWorld()
        photos.placeCard(camera, elements[ABOUT])
      }
      if (nearest === beltPage) {
        camera.updateMatrixWorld()
        asteroids.placeButtons(belt.buttons, camera, elements[beltPage].offsetWidth, elements[beltPage].offsetHeight)
      }

      progressRef.current!.style.transform = `scaleX(${progress})`

      const burned = THREE.MathUtils.smoothstep(x, BURN_START, BURN_END)
      burn.update(burned, camera.aspect)
      // Dark text and cursor once about half the screen is white (see .is-light in globals.css)
      if (renderer) document.body.classList.toggle('is-light', burned > 0.45)

      renderer?.render(scene, camera)
      cssRenderer.render(cssScene, camera)

      if (nearest !== lastActive) {
        lastActive = nearest
        onActiveChange(lastActive)
      }
    }
    animate()
    framesHost.classList.add('is-ready')

    // ---------- gentle pull onto a page when you stop close to it ----------
    let restedAt = progress * (frames.length - 1)
    let pullTimer = 0
    let touching = false
    headingTo = null

    const pull = () => {
      if (touching) return
      const x = readScroll() * (frames.length - 1)
      if (headingTo !== null) {
        if (Math.abs(x - headingTo) > 0.01) return
        headingTo = null
      }
      const page = Math.round(x)
      const gap = Math.abs(x - page)
      // Not when you've just scrolled away from the page, unless it was only a nudge
      const approaching = gap < Math.abs(restedAt - page)
      restedAt = x
      if (gap > 0.002 && gap < (approaching ? PULL_RANGE : PULL_RANGE / 4)) {
        restedAt = page
        travelTo(page)
      }
    }
    const queuePull = () => {
      clearTimeout(pullTimer)
      pullTimer = window.setTimeout(pull, PULL_DELAY)
    }
    const takeOver = () => { headingTo = null } // the visitor scrolls, drags or types mid-flight
    const onTouchStart = () => {
      touching = true
      takeOver()
    }
    const onTouchEnd = (event: TouchEvent) => {
      touching = event.touches.length > 0
      queuePull()
    }

    let width = innerWidth
    const onResize = () => {
      layout()
      renderer?.setSize(innerWidth, innerHeight)
      needsRender = true
      // Stay at the same spot on the route. Skipped when only a phone's address bar slid away, so it can't fight a swipe.
      if (innerWidth !== width || matchMedia('(pointer: fine)').matches) {
        scrollTo({ top: scrolled * maxScroll(), behavior: 'instant' })
      }
      width = innerWidth
    }

    // ---------- drag the Earth ----------
    // Capture: this runs before OrbitControls sees the same press
    let draggingPhotos = false
    const onPhotoPress = (event: PointerEvent) => {
      const onControl = (event.target as Element).closest('button, a')
      draggingPhotos = event.button === 0 && lastActive === ABOUT && !onControl && photos.contains(event.clientX, event.clientY)
      photos.setDraggable(draggingPhotos)
    }
    const onMouseDown = (event: MouseEvent) => {
      if (draggingPhotos) event.preventDefault() // no text selection while dragging
    }
    framesHost.addEventListener('pointerdown', onPhotoPress, { capture: true })
    framesHost.addEventListener('mousedown', onMouseDown)

    addEventListener('scroll', queuePull, { passive: true })
    addEventListener('wheel', takeOver, { passive: true })
    addEventListener('keydown', takeOver)
    addEventListener('mousedown', takeOver)
    addEventListener('touchstart', onTouchStart, { passive: true })
    addEventListener('touchend', onTouchEnd, { passive: true })
    addEventListener('touchcancel', onTouchEnd, { passive: true })
    addEventListener('resize', onResize)

    return () => {
      cancelAnimationFrame(frameId)
      framesHost.removeEventListener('mousedown', onMouseDown)
      framesHost.removeEventListener('pointerdown', onPhotoPress, { capture: true })
      clearTimeout(pullTimer)
      removeEventListener('scroll', queuePull)
      removeEventListener('wheel', takeOver)
      removeEventListener('keydown', takeOver)
      removeEventListener('mousedown', takeOver)
      removeEventListener('touchstart', onTouchStart)
      removeEventListener('touchend', onTouchEnd)
      removeEventListener('touchcancel', onTouchEnd)
      removeEventListener('resize', onResize)

      // CSS3DRenderer moved the frames; put them back where React expects them
      framesHost.append(...elements)
      cssRenderer.domElement.remove()

      asteroids.dispose()
      photos.dispose()
      streaks.dispose()
      burn.dispose()
      document.body.classList.remove('is-light')
      stars.geometry.dispose()
      stars.material.map?.dispose()
      stars.material.dispose()
      renderer?.dispose()
      renderer?.domElement.remove()
    }
  }, [onActiveChange, belt, beltPage, beltCount, picker])

  return (
    <>
      <div className="space-stars" ref={starsRef} aria-hidden="true" />
      <div className="space-frames" ref={framesRef}>
        {pages.map((page, i) => (
          // inert: only the page you're at can be clicked, tabbed into or read aloud
          <div key={page.id} className="space-frame" inert={i !== active}>
            {/* Pages scroll in their own .space-scroll: Chromium drops clicks on a tilted element that has overflow */}
            {page.content}
          </div>
        ))}
      </div>
      <WireSphere
        ref={sphereRef}
        mode={active === HOME ? 'home' : active === EXPERIENCES ? 'toggle' : 'title'}
        flipped={flipped}
        onClick={active === HOME ? onEnter : onFlip}
      />
      <div className="space-progress" ref={progressRef} aria-hidden="true" />
      {/* Empty, but gives the browser one screen of scrolling per page */}
      <div style={{ height: `${pages.length * 100}vh` }} aria-hidden="true" />
    </>
  )
}
