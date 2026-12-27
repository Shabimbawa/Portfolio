import * as THREE from 'three'
// Textures by Solar System Scope (solarsystemscope.com/textures), CC BY 4.0: credit is required
import nightMap from '../public/2k_earth_nightmap.jpg'
import cloudMap from '../public/2k_earth_clouds.jpg'
import { photos } from './photos'

const AXIAL_TILT = 23.44 // degrees, the real one
const DAY = 40 // seconds per turn
const CLOUD_DRIFT = 1.15 // clouds turn this much faster than the ground
const CLOUD_HEIGHT = 1.015 // relative to the ground
const CLOUD_OPACITY = 0.45
const PIN_SIZE = 0.1 // the dot with its glow, relative to the Earth's radius

// Sunlight is worked out in the Earth's own materials, so it can't reach the asteroids, nor their lights the Earth.
const SUN_DIRECTION = new THREE.Vector3(-0.8, 0.45, 0.4).normalize() // as the viewer sees it: x right, y up, z towards them
const GROUND_LIGHT = 'outgoingLight = outgoingLight * mix(1.0, 0.6, day) + vec3(0.012, 0.035, 0.09) * day + vec3(0.08, 0.2, 0.5) * rim * day;'
const CLOUD_LIGHT = 'outgoingLight *= mix(0.22, 1.7, day);'
export const GLOW_HEIGHT = 1.1 // how far out the atmosphere reaches, relative to the ground
const GLOW_STRENGTH = 0.7

/** Which way a place faces from the Earth's centre, matching how SphereGeometry wraps the map. */
function directionOf(lat: number, lon: number) {
  const { degToRad } = THREE.MathUtils
  const [phi, lambda] = [degToRad(lat), degToRad(lon)]
  return new THREE.Vector3(Math.cos(phi) * Math.cos(lambda), Math.sin(phi), -Math.cos(phi) * Math.sin(lambda))
}

/** A small dot in the theme's red with a soft glow around it. */
function drawPin() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const glow = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  glow.addColorStop(0, '#ed3a2fcc')
  glow.addColorStop(0.35, '#ed3a2f55')
  glow.addColorStop(1, '#ed3a2f00')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 128, 128)
  ctx.fillStyle = '#ed3a2f' // --red in globals.css
  ctx.beginPath()
  ctx.arc(64, 64, 17, 0, Math.PI * 2)
  ctx.fill()
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

/** Lights an unlit material from the sun. `day` runs from 0 at night to 1 in full sun; `rim` is 1 at the globe's edge. */
function addSunlight(material: THREE.Material, sun: THREE.Vector3, light: string) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.sun = { value: sun }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOut; varying vec3 vPlace;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vOut = mat3(modelMatrix) * position;
        vPlace = (modelMatrix * vec4(position, 1.0)).xyz;`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 sun; varying vec3 vOut; varying vec3 vPlace;')
      .replace('#include <opaque_fragment>', `
        vec3 up = normalize(vOut);
        float day = smoothstep(-0.25, 0.8, dot(up, sun));
        float rim = pow(1.0 - max(dot(up, normalize(cameraPosition - vPlace)), 0.0), 3.0);
        ${light}
        #include <opaque_fragment>`)
  }
  material.customProgramCacheKey = () => light
}

/** A thin blue haze around the globe, brightest on the sunny side. It's the inside of a slightly larger sphere. */
function createAtmosphere(sun: THREE.Vector3) {
  return new THREE.Mesh(
    new THREE.SphereGeometry(GLOW_HEIGHT, 64, 32),
    new THREE.ShaderMaterial({
      uniforms: { sun: { value: sun }, opacity: { value: 1 } },
      vertexShader: `
        varying vec3 vOut; varying vec3 vPlace;
        void main() {
          vOut = mat3(modelMatrix) * position;
          vPlace = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 sun; uniform float opacity;
        varying vec3 vOut; varying vec3 vPlace;
        void main() {
          vec3 up = normalize(vOut);
          float depth = max(-dot(up, normalize(cameraPosition - vPlace)), 0.0); // 0 at the outer edge
          float haze = pow(min(depth / ${Math.sqrt(1 - 1 / GLOW_HEIGHT ** 2).toFixed(4)}, 1.0), 3.0);
          float day = smoothstep(-0.5, 0.9, dot(up, sun));
          gl_FragColor = vec4(vec3(0.16, 0.42, 1.0), haze * mix(0.06, 1.0, day) * opacity);
          #include <colorspace_fragment>
        }`,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  )
}

/** The Earth at night with a layer of clouds over it, turning west to east around its tilted axis. */
export function createEarth(onLoad: () => void) {
  const group = new THREE.Group()
  const axis = new THREE.Group()
  axis.rotation.z = -THREE.MathUtils.degToRad(AXIAL_TILT)
  group.add(axis)

  const loader = new THREE.TextureLoader()
  const groundTexture = loader.load(nightMap.src, onLoad)
  groundTexture.colorSpace = THREE.SRGBColorSpace
  groundTexture.anisotropy = 4
  const cloudTexture = loader.load(cloudMap.src, onLoad)
  cloudTexture.anisotropy = 4

  const sun = SUN_DIRECTION.clone()

  // Transparent so it can fade
  const ground = new THREE.Mesh(
    new THREE.SphereGeometry(1, 64, 32),
    new THREE.MeshBasicMaterial({ map: groundTexture, transparent: true }),
  )
  const clouds = new THREE.Mesh(
    new THREE.SphereGeometry(CLOUD_HEIGHT, 64, 32),
    new THREE.MeshBasicMaterial({ color: 0xa9b8d6, alphaMap: cloudTexture, transparent: true, depthWrite: false }),
  )
  addSunlight(ground.material, sun, GROUND_LIGHT)
  addSunlight(clouds.material, sun, CLOUD_LIGHT)
  const atmosphere = createAtmosphere(sun)
  ground.renderOrder = clouds.renderOrder = atmosphere.renderOrder = 1 // over the stars
  axis.add(ground, clouds, atmosphere)

  // One pin per photo. They ignore depth, or the bulge of the globe would cut into them; aimPins() hides the far side's.
  const pinTexture = drawPin()
  const pins = photos.map((photo) => {
    const pin = new THREE.Sprite(new THREE.SpriteMaterial({ map: pinTexture, depthTest: false, depthWrite: false }))
    pin.position.copy(directionOf(photo.lat, photo.lon))
    pin.renderOrder = 1
    ground.add(pin)
    return pin
  })
  let shown = 1
  const facing = new THREE.Vector3()

  return {
    group,
    axis,
    ground,
    pins,

    /** Keeps the sun on the same side of the view, whichever way the Earth is turned. */
    aimSun(towardsViewer: THREE.Quaternion) { sun.copy(SUN_DIRECTION).applyQuaternion(towardsViewer) },

    /** Shows the pins on the side facing the viewer; the open one stands out. `orientation` is the ground's, in the world. */
    aimPins(orientation: THREE.Quaternion, viewer: THREE.Vector3, open: number | null) {
      pins.forEach((pin, i) => {
        const front = THREE.MathUtils.smoothstep(facing.copy(pin.position).applyQuaternion(orientation).dot(viewer), 0.25, 0.5)
        pin.material.opacity = front * shown * (open === null || open === i ? 1 : 0.4)
        pin.scale.setScalar(PIN_SIZE * (open === i ? 1 : 0.8))
      })
    },

    setOpacity(opacity: number) {
      shown = opacity
      ground.material.opacity = opacity
      clouds.material.opacity = opacity * CLOUD_OPACITY
      atmosphere.material.uniforms.opacity.value = opacity * GLOW_STRENGTH
    },

    update(delta: number) {
      const turn = (delta / DAY) * Math.PI * 2
      ground.rotation.y += turn
      clouds.rotation.y += turn * CLOUD_DRIFT
    },

    dispose() {
      groundTexture.dispose()
      cloudTexture.dispose()
      pinTexture.dispose()
      for (const pin of pins) pin.material.dispose()
      for (const mesh of [ground, clouds, atmosphere]) {
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    },
  }
}
