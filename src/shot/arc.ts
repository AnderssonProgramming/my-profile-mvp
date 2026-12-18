/**
 * Shot-arc maths for the Shot Lab: pure functions, no DOM, unit-tested in arc.test.ts.
 *
 * Image coordinates: pixels, y grows downwards. Time: seconds from the first tracked frame.
 * A ball in flight follows x(t) = x0 + vx·t and y(t) = y0 + vy·t + ½·g·t², with g > 0 (down).
 */

export interface Box {
  x: number // centre
  y: number
  w: number
  h: number
  score: number
}

export interface Sample {
  t: number
  x: number
  y: number
  /** apparent ball diameter, px */
  d: number
}

export interface Arc {
  x0: number
  vx: number
  y0: number
  vy: number
  g: number
  t0: number
  t1: number
  /** root-mean-square distance between the samples and the curve, px */
  rmse: number
  samples: Sample[]
}

/** A basketball's diameter (size 7), used to turn pixels into metres */
export const BALL_DIAMETER_M = 0.239

/**
 * Picks one ball per frame: the detection nearest to where the ball should be, given its last
 * two positions, within a gate; the most confident one when there is no track yet.
 */
export function track(frames: { t: number; boxes: Box[] }[], frameDiagonal: number): Sample[] {
  const out: Sample[] = []
  const gate = frameDiagonal * 0.18
  for (const { t, boxes } of frames) {
    if (boxes.length === 0) continue
    const last = out[out.length - 1]
    const prev = out[out.length - 2]
    let pick: Box | undefined
    if (!last) {
      pick = boxes.reduce((a, b) => (b.score > a.score ? b : a))
    } else {
      let px = last.x
      let py = last.y
      if (prev && last.t > prev.t) {
        const k = (t - last.t) / (last.t - prev.t)
        px += (last.x - prev.x) * k
        py += (last.y - prev.y) * k
      }
      let best = Infinity
      for (const b of boxes) {
        const dist = Math.hypot(b.x - px, b.y - py)
        if (dist < best && dist < gate * Math.max(1, (t - last.t) * 10)) {
          best = dist
          pick = b
        }
      }
    }
    if (pick) out.push({ t, x: pick.x, y: pick.y, d: (pick.w + pick.h) / 2 })
  }
  return out
}

/** Solves the 3×3 system A·s = b (Cramer's rule; the systems here are tiny and well scaled) */
function solve3(a: number[][], b: number[]): number[] | null {
  const det = (m: number[][]) =>
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  const d = det(a)
  if (Math.abs(d) < 1e-12) return null
  return [0, 1, 2].map((col) => det(a.map((row, r) => row.map((v, c) => (c === col ? b[r] : v)))) / d)
}

function leastSquares(samples: Sample[]): Omit<Arc, 'rmse' | 'samples'> | null {
  const t0 = samples[0].t
  const ts = samples.map((s) => s.t - t0)
  const n = samples.length
  // x: straight line
  const st = ts.reduce((a, t) => a + t, 0)
  const stt = ts.reduce((a, t) => a + t * t, 0)
  const sx = samples.reduce((a, s) => a + s.x, 0)
  const stx = samples.reduce((a, s, i) => a + ts[i] * s.x, 0)
  const den = n * stt - st * st
  if (Math.abs(den) < 1e-12) return null
  const vx = (n * stx - st * sx) / den
  const x0 = (sx - vx * st) / n
  // y: parabola, normal equations for [y0, vy, g/2]
  const p = (k: number) => ts.reduce((a, t) => a + t ** k, 0)
  const q = (k: number) => samples.reduce((a, s, i) => a + s.y * ts[i] ** k, 0)
  const sol = solve3(
    [
      [n, p(1), p(2)],
      [p(1), p(2), p(3)],
      [p(2), p(3), p(4)],
    ],
    [q(0), q(1), q(2)],
  )
  if (!sol) return null
  return { x0, vx, y0: sol[0], vy: sol[1], g: 2 * sol[2], t0, t1: samples[n - 1].t }
}

export const at = (arc: Pick<Arc, 'x0' | 'vx' | 'y0' | 'vy' | 'g'>, t: number) => ({
  x: arc.x0 + arc.vx * t,
  y: arc.y0 + arc.vy * t + 0.5 * arc.g * t * t,
})

function residuals(arc: Omit<Arc, 'rmse' | 'samples'>, samples: Sample[]) {
  return samples.map((s) => {
    const p = at(arc, s.t - arc.t0)
    return Math.hypot(p.x - s.x, p.y - s.y)
  })
}

/**
 * Fits the flight, then drops samples far from the curve (another ball, a hand, a bad box)
 * and fits again. Null when there's no ballistic arc: too few samples, or the fit bends upwards.
 */
export function fitArc(samples: Sample[], minSamples = 6): Arc | null {
  if (samples.length < minSamples) return null
  let used = samples
  let fit = leastSquares(used)
  for (let pass = 0; pass < 2 && fit; pass++) {
    const r = residuals(fit, used)
    const sorted = [...r].sort((a, b) => a - b)
    const median = sorted[Math.floor(sorted.length / 2)]
    const limit = Math.max(3 * median, 2)
    const kept = used.filter((_, i) => r[i] <= limit)
    if (kept.length === used.length || kept.length < minSamples) break
    used = kept
    fit = leastSquares(used)
  }
  if (!fit || fit.g <= 0) return null
  const r = residuals(fit, used)
  const rmse = Math.sqrt(r.reduce((a, v) => a + v * v, 0) / r.length)
  return { ...fit, rmse, samples: used }
}

export interface ShotMetrics {
  /** degrees above horizontal at the first tracked point */
  releaseAngle: number
  /** degrees below horizontal at the last tracked point (positive when coming down) */
  entryAngle: number
  /** the top of the arc, if the clip contains it */
  apex: { t: number; x: number; y: number } | null
  flightTime: number
  /** median apparent ball diameter, px */
  ballPx: number
  /** metres per pixel from the ball's size, if it was measured */
  metresPerPx: number | null
  releaseSpeed: number | null // m/s
  apexHeight: number | null // m above the release point
  /** gravity the fit implies, m/s²: close to 9.81 means the scale and the fit agree */
  impliedGravity: number | null
}

export function metrics(arc: Arc): ShotMetrics {
  const T = arc.t1 - arc.t0
  const deg = (r: number) => (r * 180) / Math.PI
  const releaseAngle = deg(Math.atan2(-arc.vy, Math.abs(arc.vx)))
  const vyEnd = arc.vy + arc.g * T
  const entryAngle = deg(Math.atan2(vyEnd, Math.abs(arc.vx)))
  const tA = -arc.vy / arc.g
  const apex = tA > 0 && tA < T ? { t: tA, ...at(arc, tA) } : null

  const ds = arc.samples.map((s) => s.d).filter((d) => d > 0).sort((a, b) => a - b)
  const ballPx = ds.length ? ds[Math.floor(ds.length / 2)] : 0
  const mpp = ballPx > 0 ? BALL_DIAMETER_M / ballPx : null
  return {
    releaseAngle,
    entryAngle,
    apex,
    flightTime: T,
    ballPx,
    metresPerPx: mpp,
    releaseSpeed: mpp ? Math.hypot(arc.vx, arc.vy) * mpp : null,
    apexHeight: mpp && apex ? (arc.y0 - apex.y) * mpp : null,
    impliedGravity: mpp ? arc.g * mpp : null,
  }
}

/** Points along the fitted curve, for drawing */
export function curve(arc: Arc, steps = 64): { x: number; y: number }[] {
  const T = arc.t1 - arc.t0
  return Array.from({ length: steps + 1 }, (_, i) => at(arc, (T * i) / steps))
}
