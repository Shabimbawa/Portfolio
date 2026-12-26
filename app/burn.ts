import * as THREE from 'three'

const PATCH_SCALE = 4 // higher = smaller burn patches
const EDGE_WIDTH = 0.08 // width of the glowing edge

/** Covers the screen and burns space away to white. */
export function createBurn() {
  const uProgress = { value: 0 } // 0 = space, 1 = all white
  const uAspect = { value: 1 }
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: { uProgress, uAspect },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0); // always fills the screen
        }`,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uProgress;
        uniform float uAspect;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
                     mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
        }
        float fbm(vec2 p) {
          float v = 0.0, a = 0.5;
          for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.0; a *= 0.5; }
          return v;
        }

        void main() {
          float n = fbm(vUv * vec2(uAspect, 1.0) * ${PATCH_SCALE.toFixed(2)});
          float d = n - (uProgress * 1.2 - 0.1); // below 0 = burned

          if (d < 0.0) {
            gl_FragColor = vec4(1.0); // white
          } else {
            float glow = 1.0 - smoothstep(0.0, ${EDGE_WIDTH.toFixed(3)}, d);
            vec3 fire = mix(vec3(0.8, 0.1, 0.0), vec3(1.0, 0.8, 0.3), glow);
            gl_FragColor = vec4(fire, glow);
          }
        }`,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 999 // on top of everything else in the scene
  mesh.visible = false

  return {
    mesh,
    update(progress: number, aspect: number) {
      uProgress.value = progress
      uAspect.value = aspect
      mesh.visible = progress > 0
    },
    dispose() {
      mesh.geometry.dispose()
      mesh.material.dispose()
    },
  }
}
