import { useEffect, useRef, useState } from 'react'
import type { ObjectDetector } from '@mediapipe/tasks-vision'
import { brand } from '../lib/brand'
import { curve, fitArc, metrics, track, type Arc, type Box, type ShotMetrics } from '../shot/arc'
import { MODEL, WASM } from '../shot/model'

/**
 * Shot Lab: a visitor's own clip, analysed in their browser. MediaPipe's object detector
 * (EfficientDet-Lite0, COCO "sports ball") finds the ball in each frame, shot/arc.ts tracks it
 * and fits the flight, and the overlay draws the arc, release angle and apex.
 * The video never leaves the device.
 */

const MAX_SECONDS = 12
/** Seconds between analysed frames: 30 per second of video */
const FRAME_STEP = 1 / 30

type Detect = (video: HTMLVideoElement, timestampMs: number) => Box[]

declare global {
  interface Window {
    /** Test hook: replaces the MediaPipe detector (e2e/shot-lab.spec.ts) */
    __shotLabDetector?: Detect
  }
}

type Status =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'analysing'; progress: number }
  | { kind: 'done'; arc: Arc; m: ShotMetrics; seen: number; frames: number }
  | { kind: 'error'; message: string }

let detectorPromise: Promise<ObjectDetector> | null = null
/** MediaPipe wants strictly increasing timestamps across every call, clip after clip */
let clock = 0

const seek = (v: HTMLVideoElement, t: number) =>
  new Promise<void>((resolve) => {
    v.addEventListener('seeked', () => resolve(), { once: true })
    v.currentTime = t
  })

function loadDetector() {
  detectorPromise ??= (async () => {
    const { FilesetResolver, ObjectDetector } = await import('@mediapipe/tasks-vision')
    const files = await FilesetResolver.forVisionTasks(WASM)
    return ObjectDetector.createFromOptions(files, {
      baseOptions: { modelAssetPath: MODEL, delegate: 'GPU' },
      runningMode: 'VIDEO',
      categoryAllowlist: ['sports ball'],
      scoreThreshold: 0.2,
      maxResults: 3,
    })
  })().catch((e) => {
    detectorPromise = null
    throw e
  })
  return detectorPromise
}

async function getDetect(): Promise<Detect> {
  if (window.__shotLabDetector) return window.__shotLabDetector
  const detector = await loadDetector()
  return (video, ms) => {
    clock = Math.max(clock + 1, ms)
    return detector.detectForVideo(video, clock).detections.flatMap((d) => {
      const b = d.boundingBox
      if (!b) return []
      return [{ x: b.originX + b.width / 2, y: b.originY + b.height / 2, w: b.width, h: b.height, score: d.categories[0]?.score ?? 0 }]
    })
  }
}

const fmt = (v: number | null | undefined, digits: number, unit: string) => (v == null || !isFinite(v) ? '—' : `${v.toFixed(digits)}${unit}`)

export default function ShotLab() {
  const video = useRef<HTMLVideoElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [src, setSrc] = useState<string | null>(null)
  const [size, setSize] = useState({ w: 16, h: 9 })
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const run = useRef(0)

  useEffect(() => () => {
    if (src) URL.revokeObjectURL(src)
  }, [src])

  const onFile = (file: File | undefined) => {
    if (!file) return
    run.current++
    setStatus({ kind: 'idle' })
    setSrc(URL.createObjectURL(file))
  }

  // once the clip's metadata is in, analyse it
  const analyse = async () => {
    const v = video.current
    if (!v) return
    const id = ++run.current
    setSize({ w: v.videoWidth, h: v.videoHeight })
    try {
      setStatus({ kind: 'loading' })
      const detect = await getDetect()
      if (id !== run.current) return
      setStatus({ kind: 'analysing', progress: 0 })

      // Step through the clip by seeking rather than playing it: playback can stall (browsers
      // pause muted videos that scroll out of view) and would tie the sampling to its speed
      const frames: { t: number; boxes: Box[] }[] = []
      let duration = v.duration
      if (!isFinite(duration)) {
        // some recorders leave the duration out: seeking far ahead makes the browser work it out
        await seek(v, 1e7)
        duration = v.duration
      }
      const end = Math.min(isFinite(duration) ? duration : MAX_SECONDS, MAX_SECONDS)
      for (let i = 0; i * FRAME_STEP < end - 0.001; i++) {
        if (id !== run.current) return
        const t = i * FRAME_STEP
        await seek(v, t)
        frames.push({ t, boxes: detect(v, Math.round(t * 1000)) })
        if (i % 5 === 0) setStatus({ kind: 'analysing', progress: t / end })
      }
      if (id !== run.current) return

      const samples = track(frames, Math.hypot(v.videoWidth, v.videoHeight))
      const arc = fitArc(samples)
      if (!arc) {
        setStatus({
          kind: 'error',
          message: samples.length
            ? `Found the ball in ${samples.length} of ${frames.length} frames, but not a clean flight. Try a side-on clip with the whole shot in frame.`
            : `No basketball found in ${frames.length} frames. Try a brighter clip where the ball is clearly visible.`,
        })
        return
      }
      const m = metrics(arc)
      // rest on the frame at the top of the arc
      v.currentTime = m.apex?.t ?? arc.t0
      setStatus({ kind: 'done', arc, m, seen: samples.length, frames: frames.length })
    } catch (e) {
      console.error(e)
      if (id === run.current) setStatus({ kind: 'error', message: 'The detector could not run on this device or clip.' })
    }
  }

  // draw the overlay for the finished analysis
  useEffect(() => {
    const c = canvas.current
    if (!c) return
    const g = c.getContext('2d')!
    g.clearRect(0, 0, c.width, c.height)
    if (status.kind !== 'done') return
    const { arc, m } = status
    const unit = Math.max(c.width, c.height) / 400

    g.fillStyle = brand.yellow
    for (const s of arc.samples) {
      g.beginPath()
      g.arc(s.x, s.y, 2.2 * unit, 0, Math.PI * 2)
      g.fill()
    }

    g.strokeStyle = brand.orange
    g.lineWidth = 2.5 * unit
    g.lineCap = 'round'
    g.setLineDash([])
    g.beginPath()
    curve(arc).forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)))
    g.stroke()

    // release: the angle against the horizontal
    const dir = Math.sign(arc.vx) || 1
    const r = 28 * unit
    g.lineWidth = 1.5 * unit
    g.strokeStyle = brand.paper
    g.setLineDash([4 * unit, 4 * unit])
    g.beginPath()
    g.moveTo(arc.x0, arc.y0)
    g.lineTo(arc.x0 + dir * r * 1.6, arc.y0)
    g.stroke()
    g.setLineDash([])
    const a = (m.releaseAngle * Math.PI) / 180
    g.beginPath()
    if (dir > 0) g.arc(arc.x0, arc.y0, r, -a, 0)
    else g.arc(arc.x0, arc.y0, r, Math.PI, Math.PI + a)
    g.stroke()

    g.font = `600 ${11 * unit}px "JetBrains Mono", monospace`
    g.fillStyle = brand.paper
    g.textAlign = dir > 0 ? 'left' : 'right'
    g.fillText(`${m.releaseAngle.toFixed(0)}°`, arc.x0 + dir * (r + 6 * unit), arc.y0 - 8 * unit)

    if (m.apex) {
      g.fillStyle = brand.orange
      g.beginPath()
      g.arc(m.apex.x, m.apex.y, 5 * unit, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = brand.paper
      g.textAlign = 'center'
      g.fillText('APEX', m.apex.x, m.apex.y - 12 * unit)
    }
  }, [status])

  const busy = status.kind === 'loading' || status.kind === 'analysing'
  const done = status.kind === 'done' ? status : null

  return (
    <section className="section cv shotlab" id="shot-lab" aria-labelledby="shot-lab-title">
      <div className="section-head">
        <span className="eyebrow mono">MEDIAPIPE · OBJECT DETECTION IN YOUR BROWSER</span>
        <h2 className="big" id="shot-lab-title">
          YOUR SHOT, <span className="accent">MEASURED.</span>
        </h2>
        <p className="section-lead">
          Drop in a clip of a jump shot. A detector finds the ball in every frame, a least-squares fit traces the flight, and you get the
          release angle, speed and apex. The video never leaves your device.
        </p>
      </div>

      <div className="cv-grid">
        <div className="shotlab-frame" style={{ aspectRatio: `${size.w} / ${size.h}` }}>
          {src ? (
            <>
              <video
                ref={video}
                src={src}
                muted
                playsInline
                preload="auto"
                onLoadedMetadata={analyse}
                onError={() => setStatus({ kind: 'error', message: "This browser can't play that file. Try an MP4 or WebM clip." })}
                aria-label="Your clip"
              />
              <canvas ref={canvas} width={size.w} height={size.h} aria-hidden />
            </>
          ) : (
            <div className="shotlab-empty mono">
              <span>SIDE-ON · WHOLE FLIGHT IN FRAME · ONE SHOT · UP TO {MAX_SECONDS}S</span>
            </div>
          )}
          {status.kind === 'analysing' && (
            <div className="shotlab-progress" role="progressbar" aria-label="Analysing" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(status.progress * 100)}>
              <div style={{ transform: `scaleX(${status.progress})` }} />
            </div>
          )}
        </div>

        <aside className="cv-panel">
          <label className={`btn btn-primary shotlab-pick ${busy ? 'is-busy' : ''}`}>
            <span>{src ? 'Analyse another clip' : 'Choose a clip'}</span>
            <input type="file" accept="video/*" disabled={busy} onChange={(e) => onFile(e.target.files?.[0])} />
          </label>

          <p className="cv-note mono" role="status" aria-live="polite">
            {status.kind === 'idle' && (src ? 'Reading the clip…' : 'Analysed on your device. Nothing is uploaded.')}
            {status.kind === 'loading' && 'Loading the detector (about 4 MB, once)…'}
            {status.kind === 'analysing' && `Tracking the ball… ${Math.round(status.progress * 100)}%`}
            {status.kind === 'done' && `Ball found in ${status.seen} of ${status.frames} frames · fit error ${status.arc.rmse.toFixed(1)} px`}
            {status.kind === 'error' && status.message}
          </p>

          {done && (
            <dl className="shotlab-metrics" aria-label="Shot metrics">
              <div>
                <dt className="mono">RELEASE ANGLE</dt>
                <dd>{fmt(done.m.releaseAngle, 0, '°')}</dd>
              </div>
              <div>
                <dt className="mono">RELEASE SPEED</dt>
                <dd>{fmt(done.m.releaseSpeed, 1, ' m/s')}</dd>
              </div>
              <div>
                <dt className="mono">APEX</dt>
                <dd>{done.m.apex ? fmt(done.m.apexHeight, 2, ' m') : 'not in clip'}</dd>
              </div>
              <div>
                <dt className="mono">ENTRY ANGLE</dt>
                <dd>{fmt(done.m.entryAngle, 0, '°')}</dd>
              </div>
              <div>
                <dt className="mono">FLIGHT TRACKED</dt>
                <dd>{fmt(done.m.flightTime, 2, ' s')}</dd>
              </div>
              <div>
                <dt className="mono">GRAVITY CHECK</dt>
                <dd>{fmt(done.m.impliedGravity, 1, ' m/s²')}</dd>
              </div>
            </dl>
          )}

          <p className="cv-note mono">
            Metres come from the ball&apos;s size (24 cm). If the gravity check is far from 9.8 m/s², the camera wasn&apos;t side-on or the
            ball was hard to see.
          </p>
        </aside>
      </div>
    </section>
  )
}
