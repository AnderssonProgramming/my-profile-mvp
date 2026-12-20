import { useEffect, useRef, useState } from 'react'
import clip from '../assets/court-loop.mp4'
import poster from '../assets/court-loop.jpg'

/**
 * My own game footage, looping muted behind the court section. Decoration only:
 * - nothing downloads until the section is near the screen (preload="none", no src before that)
 * - it pauses off screen and while the 3D court is running
 * - reduced motion or data saver: the still frame, never the video
 */
export default function CourtLoop({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [src, setSrc] = useState<string>()
  const [near, setNear] = useState(false)

  useEffect(() => {
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || nav.connection?.saveData) return
    const io = new IntersectionObserver(
      ([e]) => {
        setNear(e.isIntersecting)
        if (e.isIntersecting) setSrc(clip)
      },
      { rootMargin: '300px 0px' },
    )
    io.observe(ref.current!)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const v = ref.current!
    if (!src) return
    if (near && !paused) v.play().catch(() => {})
    else v.pause()
  }, [src, near, paused])

  return (
    <div className="court-loop" aria-hidden>
      <video ref={ref} src={src} poster={poster} muted loop playsInline preload="none" tabIndex={-1} disablePictureInPicture />
    </div>
  )
}
