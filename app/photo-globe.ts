import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { createEarth, GLOW_HEIGHT } from './earth'
import type { PickerState } from './photo-picker'
import { photos } from './photos'

const START_TILT = 12 // degrees seen from above
const REST_SIZE = 0.72 // the Earth while no photo is open; 1 = fills its space
const REST_SIZE_SMALL = 0.8 // on phones
const OPEN_SIZE = 0.98 // zoomed in on a photo; the clouds need the last bit
const EASE = 4 // how quickly the Earth turns and zooms to a pin; lower = slower
const PIN_HEIGHT = -22 // degrees; an open pin stops this far below the middle, so its photo fits above it
const LIST_GAP = 20 // px between the globe and the list hugging it
const LIST_SPREAD = 0.78 // how far up and down the globe the list reaches; 1 = pole to pole
const ROW_GAP = 34 // px; on phones the list is a row, its middle this far below the zoomed-in Earth
const ROW_STEP = 60 // px from one button in the row to the next, less if they wouldn't fit
const SPHERE_SIZE = 56 // px; the wireframe sphere while it floats above the Earth
const SPHERE_SIZE_SMALL = 36 // on phones
const SPHERE_DOCKED = 30 // px; inside a list button, which is 40px wide (.photo-picker in globals.css)
const SPHERE_GAP = 10 // px between the Earth's glow and the sphere
const SPHERE_EASE = 6 // how quickly the sphere moves between them; lower = slower
const ORBIT_DISTANCE = 10 // any length works: only the direction of the orbiting camera is used

/**
 * The Earth on About Me: it spins by itself, can be dragged in any direction, and turns to a photo's pin when
 * that photo is picked from the list. The page's camera follows the scroll, so OrbitControls moves a stand-in
 * camera instead, and the Earth turns the opposite way, which looks the same.
 */
export function createPhotoGlobe(host: HTMLElement, picker: PickerState, still: boolean, onChange: () => void) {
  const group = new THREE.Group()
  const earth = createEarth(onChange)
  group.add(earth.group)

  // ---------- dragging ----------
  const orbitCamera = new THREE.PerspectiveCamera()
  orbitCamera.position.setFromSphericalCoords(ORBIT_DISTANCE, THREE.MathUtils.degToRad(90 - START_TILT), 0)
  const controls = new OrbitControls(orbitCamera, host)
  host.style.touchAction = '' // OrbitControls blocks touch scrolling, which changes page here
  controls.enabled = false // until a press lands on the Earth
  controls.enableZoom = false
  controls.enablePan = false
  controls.enableDamping = !still
  controls.addEventListener('change', onChange)

  const towardsViewer = new THREE.Quaternion()
  const area = { left: 0, right: 0, top: 0, bottom: 0 } // px; where the Earth can appear

  // ---------- turning ----------
  const yAxis = new THREE.Vector3(0, 1, 0)
  const viewer = new THREE.Vector3() // direction from the globe to the eye
  let open: number | null = null
  let phone = false
  let restSize = REST_SIZE
  let opened = 0 // 0 = at rest, 1 = zoomed in
  let hold = 0 // 1 = the Earth stays at `held`, 0 = it turns freely
  const held = new THREE.Quaternion()
  const orientation = new THREE.Quaternion() // of the Earth's ground, in the world
  const q = new THREE.Quaternion()
  const q2 = new THREE.Quaternion()
  const size = () => THREE.MathUtils.lerp(restSize, OPEN_SIZE, opened)

  /** Keeps the list against the Earth's right-hand edge while it zooms; on phones it's a still row below. */
  const globe = { x: 0, y: 0, radiusX: 0, radiusY: 0, restX: 0, pageWidth: 0 } // px within the page, at full size; restX is its middle while zoomed out
  const spots: number[][] = [] // the middle of each button, px within the page
  const placeList = () => {
    const across = globe.radiusX * size() + LIST_GAP
    const down = globe.radiusY * size() + LIST_GAP
    const step = Math.min(ROW_STEP, (globe.pageWidth - 40) / Math.max(photos.length - 1, 1))
    photos.forEach((_, i) => {
      if (phone) {
        spots[i] = [globe.x + (i - (photos.length - 1) / 2) * step, globe.y + globe.radiusY + ROW_GAP]
        return
      }
      const y = photos.length > 1 ? ((i / (photos.length - 1)) * 2 - 1) * LIST_SPREAD : 0
      spots[i] = [globe.x + across * Math.sqrt(1 - y * y), globe.y + down * y]
    })
    spots.forEach(([x, y], i) => {
      const row = picker.rows[i]
      if (row) row.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`
    })
    // The line runs from the middle of the first button to the middle of the last; the buttons cover its ends
    const [first, last] = [spots[0], spots[spots.length - 1]]
    picker.arc?.setAttribute('d', `M ${first.join(' ')} ${phone ? 'L' : `A ${across} ${down} 0 0 1`} ${last.join(' ')}`)
  }

  /** Where the wireframe sphere is: above the Earth, or inside the open photo's button. */
  const sphere = { x: 0, y: 0, size: 0 } // px within the page
  const moveSphere = (ease: number) => {
    let goal
    if (picker.open !== null) {
      const [x, y] = spots[picker.open]
      goal = { x, y, size: SPHERE_DOCKED }
    } else {
      const across = phone ? SPHERE_SIZE_SMALL : SPHERE_SIZE
      goal = { x: globe.restX, y: globe.y - globe.radiusY * size() * GLOW_HEIGHT - SPHERE_GAP - across / 2, size: across }
    }
    sphere.x += (goal.x - sphere.x) * ease
    sphere.y += (goal.y - sphere.y) * ease
    sphere.size += (goal.size - sphere.size) * ease
  }

  /** The orientation that brings a pin round to face the viewer, north up. */
  const facePin = (index: number) => {
    const { x, y, z } = earth.pins[index].position
    const tilt = Math.asin(y) - THREE.MathUtils.degToRad(PIN_HEIGHT)
    q.setFromEuler(new THREE.Euler(tilt, 0, 0)).multiply(q2.setFromAxisAngle(yAxis, -Math.atan2(x, z)))
    return q.premultiply(towardsViewer)
  }

  const turn = (ease: number) => {
    if (picker.open !== open) {
      if (picker.open !== null) { // from wherever it is now
        held.copy(orientation)
        hold = 1
      }
      open = picker.open
    }
    if (open !== null) held.slerp(facePin(open), ease)
    else hold = hold < 0.001 ? 0 : hold * (1 - ease)
    const goal = open === null ? 0 : 1
    const before = opened
    opened = Math.abs(goal - opened) < 0.001 ? goal : opened + (goal - opened) * ease

    if (opened !== before) placeList()

    // Where the Earth would be by itself (dragging, axis lean, then the day's turn), blended with where it's held
    const own = q2.copy(earth.axis.quaternion).multiply(earth.ground.quaternion)
    orientation.copy(orbitCamera.quaternion).invert().premultiply(towardsViewer).multiply(own).slerp(held, hold)
    earth.group.quaternion.copy(orientation).multiply(own.invert())
    earth.group.scale.setScalar(size())

    viewer.set(0, 0, 1).applyQuaternion(towardsViewer)
    earth.aimPins(orientation, viewer, open)
  }

  return {
    group,
    sphere,

    /** `eye` is where the camera rests on About Me; `distance` is how far it sits from the page. */
    layout(eye: THREE.Vector3, facing: THREE.Quaternion, distance: number, unitsPerPx: number, page: HTMLElement) {
      phone = innerWidth <= 700
      restSize = phone ? REST_SIZE_SMALL : REST_SIZE
      const portrait = innerWidth < innerHeight
      // Right of the text, or below it on upright screens. Leaves room for the buttons: below on phones, otherwise on the right.
      Object.assign(area, phone
        ? { left: innerWidth * 0.08, right: innerWidth * 0.92, top: innerHeight * 0.48, bottom: innerHeight * 0.96 - ROW_GAP - 20 }
        : portrait
        ? { left: innerWidth * 0.08, right: innerWidth * 0.84, top: innerHeight * 0.48, bottom: innerHeight * 0.96 }
        : { left: innerWidth * 0.465, right: innerWidth * 0.91, top: 80, bottom: innerHeight - 80 })

      // Work in angles from the eye, so perspective never pushes the Earth outside the area
      const angleAt = (px: number, size: number) => Math.atan(((px - size / 2) * unitsPerPx) / distance)
      const left = angleAt(area.left, innerWidth)
      const right = angleAt(area.right, innerWidth)
      const top = angleAt(area.top, innerHeight)
      const bottom = angleAt(area.bottom, innerHeight)
      const center = new THREE.Vector3(Math.tan((left + right) / 2), -Math.tan((top + bottom) / 2), -1).multiplyScalar(distance)

      // The largest sphere that fits
      const across = Math.hypot(center.x, center.z)
      const upward = Math.hypot(center.y, center.z)
      const radius = Math.min(across * Math.sin((right - left) / 2), upward * Math.sin((bottom - top) / 2))
      group.scale.setScalar(radius)
      towardsViewer.setFromUnitVectors(new THREE.Vector3(0, 0, 1), center.clone().negate().normalize()).premultiply(facing)
      group.position.copy(center).applyQuaternion(facing).add(eye)
      earth.aimSun(towardsViewer)
      turn(0)

      // How that sphere appears on screen
      const pxAt = (angle: number, size: number) => size / 2 + (Math.tan(angle) * distance) / unitsPerPx
      const halfX = Math.asin(radius / across)
      const halfY = Math.asin(radius / upward)
      const edge = [pxAt((left + right) / 2 - halfX, innerWidth), pxAt((left + right) / 2 + halfX, innerWidth)]
      const rim = [pxAt((top + bottom) / 2 - halfY, innerHeight), pxAt((top + bottom) / 2 + halfY, innerHeight)]
      const restHalf = Math.asin((radius * restSize) / across)
      const restEdges = pxAt((left + right) / 2 - restHalf, innerWidth) + pxAt((left + right) / 2 + restHalf, innerWidth)
      globe.pageWidth = page.offsetWidth
      globe.restX = (restEdges - innerWidth + page.offsetWidth) / 2
      globe.x = (edge[0] + edge[1] - innerWidth + page.offsetWidth) / 2
      globe.y = (rim[0] + rim[1] - innerHeight + page.offsetHeight) / 2
      globe.radiusX = (edge[1] - edge[0]) / 2
      globe.radiusY = (rim[1] - rim[0]) / 2
      placeList()
      moveSphere(1)
      picker.card?.style.setProperty('--globe', `${Math.min(globe.radiusX, globe.radiusY)}px`)
    },

    /** Keeps the open photo on its pin. */
    placeCard(camera: THREE.Camera, page: HTMLElement) {
      if (open === null || !picker.card) return
      const pin = earth.pins[open]
      const v = pin.getWorldPosition(new THREE.Vector3()).project(camera)
      const x = (v.x * innerWidth + page.offsetWidth) / 2
      const y = (-v.y * innerHeight + page.offsetHeight) / 2
      picker.card.style.transform = `translate(${x}px, ${y}px)`
    },

    setOpacity(opacity: number) {
      earth.setOpacity(opacity)
      group.visible = opacity > 0
    },

    update(delta: number) {
      controls.update(delta)
      if (still) {
        if (picker.open !== open) onChange()
        turn(1)
        moveSphere(1)
        return
      }
      earth.update(delta)
      turn(1 - Math.exp(-EASE * delta))
      moveSphere(1 - Math.exp(-SPHERE_EASE * delta))
      onChange()
    },

    /** Whether a press there may turn the Earth; not while a photo is open. */
    contains(x: number, y: number) {
      return open === null && x > area.left && x < area.right && y > area.top && y < area.bottom
    },
    /** Decides whether the press that's about to reach OrbitControls may turn the Earth. */
    setDraggable(draggable: boolean) { controls.enabled = draggable },

    dispose() {
      controls.dispose()
      earth.dispose()
    },
  }
}
