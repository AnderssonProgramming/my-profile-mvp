/**
 * The shared hero "splat": a cloud of soft Gaussian points, lit blue on the portfolio and
 * orange on the athlete site.
 *
 * PLACEHOLDER: the cloud is generated (a jump-shot pose built from blurred capsules) until
 * there is a real Gaussian-splat scan. The scan will be rendered with a dedicated splat
 * renderer; the tiers, the poster fallback and the brand lighting here stay the same.
 *
 * Shared file: keep AnderssonProgramming.github.io/src/lib/splat.ts and my-profile-mvp/src/splat.ts identical.
 */

export type SplatTier = 'off' | 'still' | 'low' | 'high'

/** Points per tier. 'still' draws one frame, so it can afford the full cloud. */
export const SPLAT_POINTS: Record<Exclude<SplatTier, 'off'>, number> = { high: 42_000, low: 14_000, still: 42_000 }

/**
 * A detect-gpu-style quality tier without the dependency:
 * - off: no WebGL2, data saver, or a software renderer (show the poster instead)
 * - still: reduced motion (one frame, no animation loop)
 * - low: few cores or little memory
 * - high: everything else
 * `?splat=<tier>` overrides it (tests and debugging).
 */
export function splatTier(): SplatTier {
  const forced = new URLSearchParams(location.search).get('splat')
  if (forced === 'off' || forced === 'still' || forced === 'low' || forced === 'high') return forced

  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number }
  if (nav.connection?.saveData) return 'off'

  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2')
  if (!gl) return 'off'
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  if (/swiftshader|llvmpipe|softpipe|software/i.test(renderer)) return 'off'

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 'still'
  if ((nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4) return 'low'
  return 'high'
}

export interface SplatCloud {
  /** xyz per point, metres, feet at y = 0 */
  positions: Float32Array
  /** per point: brightness (0..1), accent (0 = tint, 1 = accent colour) */
  data: Float32Array
  count: number
}

/** Deterministic, so every visit (and every screenshot) gets the same cloud */
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type V3 = [number, number, number]

// A jump shot, mid-release: shooting hand above the head, guide hand on the ball, knees tucked
const LIFT = 0.22
const J: Record<string, V3> = {
  head: [0, 1.73, 0.02],
  neck: [0, 1.56, 0],
  chest: [0, 1.4, 0],
  pelvis: [0, 1.02, 0],
  shoulderL: [-0.21, 1.49, 0],
  shoulderR: [0.21, 1.49, 0],
  elbowL: [-0.27, 1.74, 0.12],
  wristL: [-0.07, 1.99, 0.1],
  elbowR: [0.26, 1.76, 0.1],
  wristR: [0.13, 2.03, 0.04],
  hipL: [-0.11, 0.99, 0],
  hipR: [0.11, 0.99, 0],
  kneeL: [-0.14, 0.58, 0.16],
  ankleL: [-0.12, 0.18, 0.02],
  kneeR: [0.13, 0.6, 0.1],
  ankleR: [0.14, 0.2, -0.06],
  toeL: [-0.12, 0.13, 0.17],
  toeR: [0.15, 0.15, 0.1],
  ball: [0.03, 2.18, 0.07],
}

// [from, to, radius, share of the points]
const BONES: [string, string, number, number][] = [
  ['neck', 'chest', 0.075, 0.03],
  ['chest', 'pelvis', 0.15, 0.17],
  ['shoulderL', 'shoulderR', 0.07, 0.04],
  ['shoulderL', 'elbowL', 0.05, 0.035],
  ['elbowL', 'wristL', 0.042, 0.03],
  ['shoulderR', 'elbowR', 0.05, 0.035],
  ['elbowR', 'wristR', 0.042, 0.03],
  ['hipL', 'hipR', 0.1, 0.04],
  ['hipL', 'kneeL', 0.075, 0.07],
  ['kneeL', 'ankleL', 0.055, 0.055],
  ['hipR', 'kneeR', 0.075, 0.07],
  ['kneeR', 'ankleR', 0.055, 0.055],
  ['ankleL', 'toeL', 0.04, 0.015],
  ['ankleR', 'toeR', 0.04, 0.015],
]

/** The placeholder figure: blurred capsules for the body, a shell for the ball, a court ring under it */
export function placeholderCloud(count: number): SplatCloud {
  const random = rng(23) // the jersey number
  const gauss = () => Math.sqrt(-2 * Math.log(random() + 1e-9)) * Math.cos(2 * Math.PI * random())
  const positions = new Float32Array(count * 3)
  const data = new Float32Array(count * 2)
  let i = 0
  const put = (x: number, y: number, z: number, shade: number, accent: number) => {
    if (i >= count) return
    positions.set([x, y + LIFT, z], i * 3)
    data.set([shade, accent], i * 2)
    i++
  }

  const n = (share: number) => Math.round(count * share)

  for (const [a, b, r, share] of BONES) {
    const [ax, ay, az] = J[a]
    const [bx, by, bz] = J[b]
    for (let k = n(share); k > 0; k--) {
      const t = random()
      // denser near the surface reads as volume; the Gaussian tail gives the soft edge
      const s = r * (0.55 + 0.45 * Math.abs(gauss()))
      const u = random() * 2 - 1
      const phi = random() * Math.PI * 2
      const q = Math.sqrt(1 - u * u)
      put(ax + (bx - ax) * t + s * q * Math.cos(phi), ay + (by - ay) * t + s * u, az + (bz - az) * t + s * q * Math.sin(phi), 0.55 + 0.45 * random(), 0)
    }
  }

  // head
  for (let k = n(0.07); k > 0; k--) {
    const u = random() * 2 - 1
    const phi = random() * Math.PI * 2
    const q = Math.sqrt(1 - u * u)
    const s = 0.1 * Math.cbrt(random()) // filled, not a shell
    put(J.head[0] + s * q * Math.cos(phi), J.head[1] + s * u * 1.15, J.head[2] + s * q * Math.sin(phi), 0.7 + 0.3 * random(), 0)
  }

  // the ball: a shell, with darker seams
  for (let k = n(0.05); k > 0; k--) {
    const u = random() * 2 - 1
    const phi = random() * Math.PI * 2
    const q = Math.sqrt(1 - u * u)
    const x = q * Math.cos(phi)
    const z = q * Math.sin(phi)
    const seam = Math.min(Math.abs(u), Math.abs(x), Math.abs(Math.abs(z) - 0.55)) < 0.05
    const r = 0.12 * (0.97 + 0.03 * random())
    put(J.ball[0] + r * x, J.ball[1] + r * u, J.ball[2] + r * z, seam ? 0.35 : 0.8 + 0.2 * random(), 1)
  }

  // the court under the jump: a free-throw-style ring and some floor dust
  for (let k = n(0.08); k > 0; k--) {
    const phi = random() * Math.PI * 2
    const r = 0.5 + 0.008 * gauss()
    put(r * Math.cos(phi), -LIFT + 0.004 * gauss(), r * Math.sin(phi), 0.35 + 0.25 * random(), 0)
  }
  while (i < count) {
    const r = 0.62 * Math.sqrt(random())
    const phi = random() * Math.PI * 2
    put(r * Math.cos(phi), -LIFT + Math.abs(0.03 * gauss()), r * Math.sin(phi), 0.12 + 0.18 * random(), random() < 0.1 ? 1 : 0)
  }

  return { positions, data, count }
}

/** '#rrggbb' → [r, g, b] in 0..1 */
export function hexToRgb(hex: string): [number, number, number] {
  const v = parseInt(hex.trim().replace('#', ''), 16)
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255]
}

/**
 * GLSL ES 3.00, without the #version line (three.js adds it for GLSL3 materials).
 * Attribute and matrix names match three.js's RawShaderMaterial, so both sites share them.
 * Colours are premultiplied: blend with (ONE, ONE) for a glow on dark backgrounds, or
 * (ONE, ONE_MINUS_SRC_ALPHA) on light ones.
 */
export const SPLAT_VERTEX = /* glsl */ `
precision highp float;
uniform mat4 projectionMatrix;
uniform mat4 modelViewMatrix;
uniform float uTime;
uniform float uScatter;
uniform float uSize;
in vec3 position;
in vec2 aData;
out float vShade;
out float vAccent;
out float vFade;

float hash(vec3 p) {
  return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
}

void main() {
  float h = hash(position);
  vec3 p = position;
  // a slow shimmer, so it reads as captured light rather than a mesh
  p += 0.008 * vec3(sin(uTime * 1.3 + h * 40.0), cos(uTime * 1.1 + h * 30.0), sin(uTime * 0.9 + h * 20.0));
  // scroll away: the figure dissolves outwards and up
  vec3 dir = normalize(vec3(p.x, p.y - 1.1, p.z) + vec3(0.0001));
  p += uScatter * (dir * (0.8 + 2.4 * h) + vec3(0.0, 1.2 * h, 0.0));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (0.6 + 0.8 * h) / max(-mv.z, 0.1);
  vShade = aData.x;
  vAccent = aData.y;
  vFade = 1.0 - clamp(uScatter, 0.0, 1.0);
}
`

export const SPLAT_FRAGMENT = /* glsl */ `
precision highp float;
uniform vec3 uTint;
uniform vec3 uAccent;
uniform float uOpacity;
in float vShade;
in float vAccent;
in float vFade;
out vec4 fragColor;

void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(c, c);
  if (r2 > 1.0) discard;
  float a = exp(-4.0 * r2) * uOpacity * vFade;
  vec3 col = mix(uTint, uAccent, vAccent) * vShade;
  fragColor = vec4(col * a, a);
}
`
