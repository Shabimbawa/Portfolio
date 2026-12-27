import * as THREE from 'three'

const CATCH_UP = 10 // lower = longer tails that linger
const BRIGHTNESS = 0.7
const FOV_BOOST = 10 // extra degrees of view at full speed

/**
 * Tails behind the stars while the camera travels. Each tail ends where its star was on screen a moment ago,
 * so it trails correctly when the camera turns as well as when it moves.
 */
export function createStarStreaks(stars: THREE.Points) {
  const source = stars.geometry.attributes.position
  const positions: number[] = []
  const ends: number[] = []
  for (let i = 0; i < source.count; i++) {
    const x = source.getX(i), y = source.getY(i), z = source.getZ(i)
    positions.push(x, y, z, x, y, z) // both ends of the line start on the star
    ends.push(0, 1) // only the "1" end is left behind
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('aEnd', new THREE.Float32BufferAttribute(ends, 1))

  const pastView = new THREE.Matrix4()
  const uOpacity = { value: 0 }
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uPastView: { value: pastView }, uOpacity },
    vertexShader: `
      attribute float aEnd;
      uniform mat4 uPastView;
      varying float vFade;
      void main() {
        vFade = 1.0 - aEnd; // fades out along the tail
        vec4 world = modelMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * (aEnd > 0.5 ? uPastView : viewMatrix) * world;
      }`,
    fragmentShader: `
      uniform float uOpacity;
      varying float vFade;
      void main() {
        gl_FragColor = vec4(vec3(0.8, 0.9, 1.0), vFade * uOpacity);
      }`,
  })
  const lines = new THREE.LineSegments(geometry, material)
  lines.frustumCulled = false // the shader moves the vertices
  lines.visible = false

  // A second camera that lags behind the real one
  const pastPosition = new THREE.Vector3()
  const pastQuaternion = new THREE.Quaternion()
  const scale = new THREE.Vector3(1, 1, 1)
  let started = false

  return {
    lines,
    /** Call after moving the camera. True while the tails are still catching up. `still` turns the effect off. */
    update(camera: THREE.PerspectiveCamera, baseFov: number, delta: number, still: boolean) {
      if (!started || still) {
        started = true
        pastPosition.copy(camera.position)
        pastQuaternion.copy(camera.quaternion)
      }
      const catchUp = 1 - Math.exp(-CATCH_UP * delta)
      pastPosition.lerp(camera.position, catchUp)
      pastQuaternion.slerp(camera.quaternion, catchUp)

      const lag = pastPosition.distanceTo(camera.position) + pastQuaternion.angleTo(camera.quaternion) * 10
      const moving = lag > 0.01
      if (!moving) {
        pastPosition.copy(camera.position)
        pastQuaternion.copy(camera.quaternion)
      }
      lines.visible = moving
      uOpacity.value = Math.min(lag * 0.4, 1) * BRIGHTNESS
      pastView.compose(pastPosition, pastQuaternion, scale).invert()

      // Widens the view for extra speed; exactly the base angle at rest, so page text stays sharp
      camera.fov = baseFov + (moving ? Math.min(lag / 6, 1) * FOV_BOOST : 0)
      camera.updateProjectionMatrix()
      return moving
    },
    dispose() {
      geometry.dispose()
      material.dispose()
    },
  }
}
