import * as THREE from 'three'
import { SimplexNoise } from 'three/examples/jsm/math/SimplexNoise.js'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
// "Dark Rock" from polyhaven.com (CC0)
import rockColor from '../public/dark_rock_diff_1k.jpg'
import rockNormal from '../public/dark_rock_nor_gl_1k.jpg'
import rockArm from '../public/dark_rock_arm_1k.jpg' // red: crevice shading, green: roughness

const RING_RADIUS = 9
const PROJECT_SPEED = 0.1 // radians per second, shared so projects never bunch up
const DEBRIS_COUNT = 70
const ROCK_BRIGHTNESS = 7 // the texture is nearly as dark as the background
const LINK_DISTANCE = 2.4
const LABEL_CHARS = 34 // length of the longest project title
const MIN_TARGET_PX = 44 // smallest clickable size

/** Shared between the Projects page (which writes it) and the 3D loop (which reads it). */
export type BeltState = {
  buttons: (HTMLButtonElement | null)[]
  hovered: number | null
  open: boolean
}

type Rock = {
  mesh: THREE.Mesh
  size: THREE.Vector3
  radius: number
  angle: number
  speed: number
  spin: number
  highlight: number
}

/** Wraps the texture from six sides like a box, because wrapping it like a globe pinches it at the poles. */
function boxWrap(geo: THREE.BufferGeometry) {
  const { position, uv } = geo.attributes
  const center = new THREE.Vector3()
  const v = new THREE.Vector3()
  for (let i = 0; i < position.count; i += 3) {
    center.set(0, 0, 0)
    for (let j = i; j < i + 3; j++) center.add(v.fromBufferAttribute(position, j))
    const x = Math.abs(center.x), y = Math.abs(center.y), z = Math.abs(center.z)
    for (let j = i; j < i + 3; j++) {
      v.fromBufferAttribute(position, j).multiplyScalar(0.5) // the texture spans the rock once
      if (x > y && x > z) uv.setXY(j, v.z, v.y)
      else if (y > z) uv.setXY(j, v.x, v.z)
      else uv.setXY(j, v.x, v.y)
    }
  }
}

export function createAsteroidBelt(projectCount: number, still: boolean, onLoad: () => void) {
  const rand = THREE.MathUtils.randFloat
  const noise = new SimplexNoise()
  const group = new THREE.Group()

  const loader = new THREE.TextureLoader()
  const loadRock = (image: { src: string }) => {
    const texture = loader.load(image.src, onLoad)
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping
    texture.anisotropy = 4
    return texture
  }
  const colorMap = loadRock(rockColor)
  colorMap.colorSpace = THREE.SRGBColorSpace
  const normalMap = loadRock(rockNormal)
  const armMap = loadRock(rockArm)
  const rockMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setScalar(ROCK_BRIGHTNESS),
    map: colorMap,
    normalMap,
    aoMap: armMap,
    roughnessMap: armMap,
  })

  const createRock = (isProject: boolean, angle: number): Rock => {
    let geo: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, isProject ? 12 : 4)
    boxWrap(geo)
    const pos = geo.attributes.position
    const v = new THREE.Vector3()
    const o = rand(0, 1000) // unique shape per asteroid
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i)
      const big = noise.noise3d(v.x + o, v.y + o, v.z + o) * 0.35 // lumps
      const small = noise.noise3d(v.x * 4 + o, v.y * 4 + o, v.z * 4 + o) * 0.08 // roughness
      v.multiplyScalar(1 + big + small)
      pos.setXYZ(i, v.x, v.y, v.z)
    }
    geo = toCreasedNormals(geo, Math.PI) // smooth, so the texture supplies the detail

    const mesh = new THREE.Mesh(geo, rockMat)
    mesh.position.y = isProject ? rand(-0.4, 0.4) : rand(-1.2, 1.2)
    group.add(mesh)
    const [min, max] = isProject ? [0.7, 0.95] : [0.08, 0.28]
    return {
      mesh,
      size: new THREE.Vector3(rand(min, max), rand(min, max), rand(min, max)),
      radius: isProject ? RING_RADIUS : RING_RADIUS + rand(-1.6, 1.6),
      angle,
      speed: isProject ? PROJECT_SPEED : rand(0.04, 0.25),
      spin: rand(-0.6, 0.6),
      highlight: 0,
    }
  }

  const projectRocks = Array.from({ length: projectCount }, (_, i) => createRock(true, (i / projectCount) * Math.PI * 2))
  const rocks = [
    ...projectRocks,
    ...Array.from({ length: DEBRIS_COUNT }, () => createRock(false, rand(0, Math.PI * 2))),
  ]

  // Edges between rocks that drift close to each other
  const linkPos = new THREE.BufferAttribute(new Float32Array(rocks.length * (rocks.length - 1) * 3), 3)
  const linkGeo = new THREE.BufferGeometry().setAttribute('position', linkPos)
  const linkMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 })
  const links = new THREE.LineSegments(linkGeo, linkMat)
  links.frustumCulled = false
  group.add(links)

  // A sun from the left gives each rock a lit and a dark side; the red light in the middle of the ring edges the inner faces
  const sun = new THREE.DirectionalLight(0xfff1e0, 3.2)
  sun.position.set(-14, 5, 3)
  const core = new THREE.PointLight(0xed3a2f, 1, 0, 0) // --red in globals.css
  group.add(sun, sun.target, core, new THREE.AmbientLight(0xffffff, 0.08))

  const place = () => {
    for (const rock of rocks) {
      rock.mesh.position.x = Math.sin(rock.angle) * rock.radius
      rock.mesh.position.z = Math.cos(rock.angle) * rock.radius
      rock.mesh.rotation.set(rock.angle * rock.spin * 8, rock.angle * rock.spin * 5, 0)
      rock.mesh.scale.copy(rock.size).multiplyScalar(1 + rock.highlight * 0.25)
    }
    let n = 0
    for (let i = 0; i < rocks.length; i++) {
      for (let j = i + 1; j < rocks.length; j++) {
        const a = rocks[i].mesh.position
        const b = rocks[j].mesh.position
        if (a.distanceToSquared(b) > LINK_DISTANCE ** 2) continue
        linkPos.setXYZ(n++, a.x, a.y, a.z)
        linkPos.setXYZ(n++, b.x, b.y, b.z)
      }
    }
    linkGeo.setDrawRange(0, n)
    linkPos.needsUpdate = true
  }
  place()

  let flow = still ? 0 : 1 // 1 = orbiting, 0 = stopped

  return {
    group,

    /** Fits the ring to the screen: seen slightly from above, its near edge touching the page's plane. */
    layout(page: THREE.Object3D, distance: number, aspect: number, tanHalfFov: number) {
      const k = (tanHalfFov * aspect) / 1.25
      const radius = k >= 1 ? RING_RADIUS : Math.min((k * distance) / (1 - k), RING_RADIUS)
      const tilt = aspect < 1 ? 0.8 : 0.42
      group.position.set(0, 0, -radius).applyQuaternion(page.quaternion).add(page.position)
      group.quaternion.copy(page.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, 0)))
      group.userData.fit = radius / RING_RADIUS
    },

    /** Returns whether anything moved. */
    update(delta: number, state: BeltState) {
      const target = still || state.open ? 0 : 1
      flow += (target - flow) * (1 - Math.exp(-12 * delta))
      if (Math.abs(target - flow) < 0.01) flow = target

      let moved = flow > 0
      for (const rock of rocks) rock.angle += rock.speed * flow * delta
      projectRocks.forEach((rock, i) => {
        const wanted = state.hovered === i ? 1 : 0
        if (rock.highlight === wanted) return
        rock.highlight += (wanted - rock.highlight) * (1 - Math.exp(-12 * delta))
        if (Math.abs(wanted - rock.highlight) < 0.01) rock.highlight = wanted
        moved = true
      })
      if (moved) place()
      return moved
    },

    /** Lays each project's HTML button over its asteroid, so hover, click, touch and keyboard all just work. */
    placeButtons(buttons: BeltState['buttons'], camera: THREE.PerspectiveCamera, frameWidth: number, frameHeight: number) {
      const v = new THREE.Vector3()
      const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
      group.updateMatrixWorld()
      projectRocks.forEach((rock, i) => {
        const button = buttons[i]
        if (!button) return
        const depth = rock.mesh.getWorldPosition(v).distanceTo(camera.position)
        const size = Math.max((rock.size.length() * 1.3 * group.scale.x * innerHeight) / (depth * tanHalfFov * 2), MIN_TARGET_PX)
        v.project(camera)
        const x = (v.x * innerWidth + frameWidth) / 2
        const y = (-v.y * innerHeight + frameHeight) / 2
        button.style.width = button.style.height = `${size}px`
        button.style.transform = `translate(${x - size / 2}px, ${y - size / 2}px)`
        // Slides the label sideways when it would run off the screen
        const fontSize = THREE.MathUtils.clamp(innerWidth * 0.015, 17, 22) // same as .asteroid-label in globals.css
        const room = Math.max(innerWidth / 2 - LABEL_CHARS * fontSize * 0.3 - 12, 0) // each letter is 0.6 of the font size wide
        const fromCenter = (v.x * innerWidth) / 2
        button.style.setProperty('--label-shift', `${THREE.MathUtils.clamp(fromCenter, -room, room) - fromCenter}px`)
        button.style.zIndex = String(1000 - Math.round(depth * 10)) // nearer ones on top
      })
    },

    dispose() {
      for (const rock of rocks) rock.mesh.geometry.dispose()
      rockMat.dispose()
      for (const texture of [colorMap, normalMap, armMap]) texture.dispose()
      linkGeo.dispose()
      linkMat.dispose()
    },
  }
}
