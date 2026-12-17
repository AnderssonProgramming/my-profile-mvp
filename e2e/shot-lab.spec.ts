import { test, expect } from './fixtures'
import { MODEL } from '../src/shot/model'
import type { Box } from '../src/shot/arc'
import { webm } from './webm'

declare global {
  interface Window {
    __shotLabDetector?: (video: HTMLVideoElement, timestampMs: number) => Box[]
  }
}

// Shot Lab. The test builds a synthetic clip (a ball on a known arc) and a scripted detector
// stands in for MediaPipe (window.__shotLabDetector), so the video pipeline, tracking, fit,
// overlay and metrics run for real without downloading the model.

const W = 640
const H = 360
// launched at 50°, 330 px/s, gravity 400 px/s², from (90, 300)
const ARC = { x0: 90, y0: 300, angle: 50, speed: 330, g: 400 }

test('measures a shot from a clip', async ({ page, isMobile }) => {
  test.skip(isMobile, 'same flow on phones')
  test.setTimeout(60_000)
  await page.addInitScript(
    ({ ARC }) => {
      const a = (ARC.angle * Math.PI) / 180
      window.__shotLabDetector = (_video: HTMLVideoElement, ts: number) => {
        const t = ts / 1000
        return [
          {
            x: ARC.x0 + ARC.speed * Math.cos(a) * t,
            y: ARC.y0 - ARC.speed * Math.sin(a) * t + 0.5 * ARC.g * t * t,
            w: 18,
            h: 18,
            score: 0.8,
          },
        ]
      }
    },
    { ARC },
  )
  await page.goto('./')
  const lab = page.locator('#shot-lab')
  await lab.scrollIntoViewIfNeeded()
  await expect(lab.getByText('Nothing is uploaded')).toBeVisible()

  // a 1.6 s clip: frames drawn and VP8-encoded in the page (WebCodecs), muxed into WebM here
  const encoded = await page.evaluate(
    async ({ W, H, ARC }) => {
      const a = (ARC.angle * Math.PI) / 180
      const out: { b64: string; ms: number; key: boolean }[] = []
      const enc = new VideoEncoder({
        output: (chunk) => {
          const bytes = new Uint8Array(chunk.byteLength)
          chunk.copyTo(bytes)
          let bin = ''
          for (const x of bytes) bin += String.fromCharCode(x)
          out.push({ b64: btoa(bin), ms: chunk.timestamp / 1000, key: chunk.type === 'key' })
        },
        error: (e) => console.error(e),
      })
      enc.configure({ codec: 'vp8', width: W, height: H, bitrate: 400_000, framerate: 30 })
      const c = new OffscreenCanvas(W, H)
      const g = c.getContext('2d')!
      for (let i = 0; i < 48; i++) {
        const t = i / 30
        g.fillStyle = '#10141c'
        g.fillRect(0, 0, W, H)
        g.fillStyle = '#e8590c'
        g.beginPath()
        g.arc(ARC.x0 + ARC.speed * Math.cos(a) * t, ARC.y0 - ARC.speed * Math.sin(a) * t + 0.5 * ARC.g * t * t, 9, 0, Math.PI * 2)
        g.fill()
        const frame = new VideoFrame(c, { timestamp: Math.round(t * 1e6) })
        enc.encode(frame, { keyFrame: i === 0 })
        frame.close()
      }
      await enc.flush()
      return out
    },
    { W, H, ARC },
  )
  const clip = webm(
    encoded.map((e) => ({ data: Buffer.from(e.b64, 'base64'), ms: e.ms, key: e.key })),
    W,
    H,
  )
  await lab.locator('input[type=file]').setInputFiles({ name: 'shot.webm', mimeType: 'video/webm', buffer: clip })

  const metrics = lab.getByRole('definition')
  await expect(lab.getByLabel('Shot metrics')).toBeVisible({ timeout: 30_000 })
  const release = Number((await metrics.nth(0).textContent())!.replace('°', ''))
  expect(Math.abs(release - ARC.angle)).toBeLessThanOrEqual(2)
  await expect(metrics.nth(2)).toHaveText(/m$/) // the apex is inside the clip
  await expect(lab.getByRole('status')).toContainText(/Ball found in \d+ of \d+ frames/)
  // the file input, named by its label, now offers another clip
  await expect(lab.getByLabel('Analyse another clip')).toBeEnabled()

  // the overlay was drawn
  const inked = await lab.locator('canvas').evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
    let n = 0
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++
    return n
  })
  expect(inked).toBeGreaterThan(500)
  if (process.env.SHOT_SHOT) await lab.screenshot({ path: process.env.SHOT_SHOT })
})

test('the ball detector model is still published', async ({ request }) => {
  const res = await request.head(MODEL)
  expect(res.ok()).toBe(true)
})
