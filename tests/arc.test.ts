// Unit tests for the Shot Lab's arc maths. Node runs them directly: npm run test:unit
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fitArc, metrics, track, BALL_DIAMETER_M, type Box, type Sample } from '../src/shot/arc.ts'

// A side-on shot filmed at 60 fps: 45° release at 7.5 m/s, ball 30 px wide (so 1 px ≈ 8 mm)
const PX_PER_M = 30 / BALL_DIAMETER_M
const G = 9.81 * PX_PER_M
const V = 7.5 * PX_PER_M
const ANGLE = (45 * Math.PI) / 180
const truth = (t: number) => ({
  x: 200 + V * Math.cos(ANGLE) * t,
  y: 700 - V * Math.sin(ANGLE) * t + 0.5 * G * t * t,
})

function shot(frames: number, noise = 0, seed = 7): Sample[] {
  let s = seed
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5) * 2
  return Array.from({ length: frames }, (_, i) => {
    const t = i / 60
    const p = truth(t)
    return { t, x: p.x + rand() * noise, y: p.y + rand() * noise, d: 30 }
  })
}

const close = (actual: number, expected: number, tolerance: number, what: string) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${what}: ${actual.toFixed(3)} not within ${tolerance} of ${expected}`)

test('recovers release angle, speed, apex and gravity from a clean arc', () => {
  const arc = fitArc(shot(70))!
  assert.ok(arc, 'an arc')
  const m = metrics(arc)
  close(m.releaseAngle, 45, 0.01, 'release angle')
  close(m.releaseSpeed!, 7.5, 0.01, 'release speed')
  close(m.impliedGravity!, 9.81, 0.01, 'gravity')
  // apex height for v sin θ: (v sin θ)² / 2g
  close(m.apexHeight!, (7.5 * Math.sin(ANGLE)) ** 2 / (2 * 9.81), 0.01, 'apex height')
  assert.ok(m.entryAngle > 0, 'coming down at the end')
})

test('stays accurate with a few pixels of detection jitter', () => {
  const m = metrics(fitArc(shot(70, 3))!)
  close(m.releaseAngle, 45, 2, 'release angle')
  close(m.impliedGravity!, 9.81, 0.6, 'gravity')
})

test('ignores a few wild detections', () => {
  const samples = shot(70)
  for (const i of [10, 31, 52]) samples[i] = { ...samples[i], x: samples[i].x + 260, y: samples[i].y - 190 }
  const arc = fitArc(samples)!
  assert.equal(arc.samples.length, 67)
  close(metrics(arc).releaseAngle, 45, 0.01, 'release angle')
})

test('no apex when the clip starts after the top of the arc', () => {
  const late = shot(80).slice(50)
  const m = metrics(fitArc(late)!)
  assert.equal(m.apex, null)
  assert.ok(m.releaseAngle < 0, 'already falling')
})

test('rejects too few points and arcs that bend upwards', () => {
  assert.equal(fitArc(shot(4)), null)
  const upside = shot(40).map((s) => ({ ...s, y: 1400 - s.y }))
  assert.equal(fitArc(upside), null)
})

test('tracking follows the ball and skips a second object', () => {
  const frames = shot(40).map((s, i) => {
    const boxes: Box[] = [{ x: s.x, y: s.y, w: 30, h: 30, score: 0.6 }]
    // a more confident decoy far away, from frame 5 on
    if (i >= 5) boxes.push({ x: 1500, y: 200, w: 30, h: 30, score: 0.9 })
    return { t: s.t, boxes }
  })
  const tracked = track(frames, Math.hypot(1920, 1080))
  assert.equal(tracked.length, 40)
  assert.ok(tracked.every((s) => s.x < 1000))
})
