import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import airport from '../public/profile.jpeg'
import graduation from '../public/profile2.jpeg'
import bookshop from '../public/profile4.jpg'
import wheel from '../public/profile5.jpeg'
import ceremony from '../public/profile6.jpeg'

// In order around the ring. Any number works.
const PHOTOS = [airport, graduation, bookshop, ceremony, wheel]

const ASPECT = 2 / 3 // width / height of every photo; anything outside is cropped evenly
const SPIN = 1.2 // turns per minute
const MIN_PLANES = 6 // photos repeat around the ring until there are at least this many
const FILL = 0.86 // how much of the ring's edge is photo; the rest is gaps
const START_TILT = 12 // degrees seen from above, so the far photos show over the near ones
const ORBIT_DISTANCE = 10 // any length works: only the direction of the orbiting camera is used

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`

// Photo with a thin red outline; the back is plain black
const fragmentShader = `
  varying vec2 vUv;
  uniform sampler2D uPhoto;
  uniform vec2 uCrop; // how much of the photo's width and height is shown
  uniform float uOpacity;
  void main() {
    vec2 edge = min(vUv, 1.0 - vUv) / fwidth(vUv);
    float outline = 1.0 - smoothstep(1.0, 2.0, min(edge.x, edge.y));
    vec3 photo = gl_FrontFacing ? texture2D(uPhoto, 0.5 + (vUv - 0.5) * uCrop).rgb : vec3(0.0);
    gl_FragColor = vec4(mix(photo, vec3(0.85, 0.042, 0.028), outline), uOpacity);
    #include <colorspace_fragment>
  }`

/**
 * A horizontal ring of photos that spins by itself and can be dragged in any direction.
 * The page's camera follows the scroll, so OrbitControls moves a stand-in camera instead,
 * and the ring turns the opposite way, which looks the same.
 */
export function createPhotoCarousel(host: HTMLElement, still: boolean, onChange: () => void) {
  const group = new THREE.Group()
  const geometry = new THREE.PlaneGeometry(1, 1)
  const uOpacity = { value: 1 }

  const loader = new THREE.TextureLoader()
  const materials = PHOTOS.map((photo) => {
    const texture = loader.load(photo.src, onChange)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    const aspect = photo.width / photo.height
    const crop = new THREE.Vector2(Math.min(ASPECT / aspect, 1), Math.min(aspect / ASPECT, 1))
    return new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { uOpacity, uPhoto: { value: texture }, uCrop: { value: crop } },
    })
  })

  // Built with a radius of 1; layout() scales the whole ring
  const count = PHOTOS.length * Math.ceil(MIN_PLANES / PHOTOS.length)
  const width = 2 * Math.tan(Math.PI / count) * FILL
  const height = width / ASPECT
  const reach = Math.hypot(1, width / 2, height / 2) // centre to a photo's corner
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2
    const plane = new THREE.Mesh(geometry, materials[i % PHOTOS.length])
    plane.position.set(Math.sin(angle), 0, Math.cos(angle))
    plane.rotation.y = angle
    plane.scale.set(width, height, 1)
    plane.renderOrder = 1 // over the stars
    group.add(plane)
  }

  // ---------- dragging ----------
  const orbitCamera = new THREE.PerspectiveCamera()
  orbitCamera.position.setFromSphericalCoords(ORBIT_DISTANCE, THREE.MathUtils.degToRad(90 - START_TILT), 0)
  const controls = new OrbitControls(orbitCamera, host)
  host.style.touchAction = '' // OrbitControls blocks touch scrolling, which changes page here
  controls.enabled = false // until a press lands on the ring
  controls.enableZoom = false
  controls.enablePan = false
  controls.enableDamping = !still
  controls.autoRotate = !still
  controls.autoRotateSpeed = SPIN
  controls.addEventListener('change', onChange)

  const towardsViewer = new THREE.Quaternion()
  const area = { left: 0, right: 0, top: 0, bottom: 0 } // px; where the ring can appear

  const turn = () => {
    group.quaternion.copy(orbitCamera.quaternion).invert().premultiply(towardsViewer)
  }

  return {
    group,

    /** `eye` is where the camera rests on About Me; `distance` is how far it sits from the page. */
    layout(eye: THREE.Vector3, facing: THREE.Quaternion, distance: number, unitsPerPx: number) {
      const portrait = innerWidth < innerHeight || innerWidth <= 700
      // Right of the text; on phones, below it
      Object.assign(area, portrait
        ? { left: innerWidth * 0.04, right: innerWidth * 0.96, top: innerHeight * 0.54, bottom: innerHeight * 0.98 }
        : { left: innerWidth * 0.54, right: innerWidth * 0.98, top: 80, bottom: innerHeight - 80 })

      // Work in angles from the eye, so perspective never pushes the ring outside the area
      const angleAt = (px: number, size: number) => Math.atan(((px - size / 2) * unitsPerPx) / distance)
      const left = angleAt(area.left, innerWidth)
      const right = angleAt(area.right, innerWidth)
      const top = angleAt(area.top, innerHeight)
      const bottom = angleAt(area.bottom, innerHeight)
      const center = new THREE.Vector3(Math.tan((left + right) / 2), -Math.tan((top + bottom) / 2), -1).multiplyScalar(distance)

      // The largest sphere that fits, so the ring stays on screen however it's turned
      const radius = Math.min(
        Math.hypot(center.x, center.z) * Math.sin((right - left) / 2),
        Math.hypot(center.y, center.z) * Math.sin((bottom - top) / 2),
      )
      group.scale.setScalar(radius / reach)
      towardsViewer.setFromUnitVectors(new THREE.Vector3(0, 0, 1), center.clone().negate().normalize()).premultiply(facing)
      group.position.copy(center).applyQuaternion(facing).add(eye)
      turn()
    },

    setOpacity(opacity: number) {
      uOpacity.value = opacity
      group.visible = opacity > 0
    },

    update(delta: number) {
      controls.update(delta)
      turn()
    },

    /** Whether a screen position is where the ring is. */
    contains(x: number, y: number) {
      return x > area.left && x < area.right && y > area.top && y < area.bottom
    },
    /** Decides whether the press that's about to reach OrbitControls may turn the ring. */
    setDraggable(draggable: boolean) { controls.enabled = draggable },

    dispose() {
      controls.dispose()
      geometry.dispose()
      for (const material of materials) {
        material.uniforms.uPhoto.value.dispose()
        material.dispose()
      }
    },
  }
}
