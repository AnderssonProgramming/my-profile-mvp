import { useEffect, useRef, type PointerEvent } from 'react'
import { gsap } from '../lib/motion'
import { useT } from '../i18n'
import type { Copy } from '../copy'

/*
 * The off-the-clock season and the training playbook. Same layout as before (a scrubbed
 * timeline and basketball-play cards), now about the hobbies: the professional timeline and
 * projects live on the portfolio only.
 */

export function Timeline() {
  const t = useT()
  const root = useRef<HTMLElement>(null)
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.tl-line-fill',
        { scaleY: 0 },
        { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.tl', start: 'top 60%', end: 'bottom 60%', scrub: true } },
      )
      gsap.utils.toArray<HTMLElement>('.tl-item').forEach((el) => {
        gsap.from(el, {
          x: el.classList.contains('right') ? 120 : -120,
          opacity: 0,
          duration: 1.2,
          ease: 'expo.out',
          scrollTrigger: { trigger: el, start: 'top 80%', toggleClass: { targets: el, className: 'is-in' } },
        })
      })
    }, root)
    return () => ctx.revert()
  }, [t])

  return (
    <section ref={root} className="section career" id="offclock">
      <div className="section-head">
        <span className="eyebrow mono">{t.offclock.eyebrow}</span>
        <h2 className="big">
          {t.offclock.title} <span className="outline">{t.offclock.outline}</span>
        </h2>
      </div>
      <div className="tl">
        <div className="tl-line">
          <div className="tl-line-fill" />
        </div>
        {t.offclock.items.map((e, i) => (
          <article key={e.title} className={`tl-item ${i % 2 ? 'right' : 'left'}`}>
            <div className="tl-dot" />
            <div className="tl-card">
              <div className="tl-meta mono">
                <span>{e.when}</span>
                <span className="tl-badge">{e.badge}</span>
              </div>
              <h3>{e.title}</h3>
              <p className="tl-org">{e.org}</p>
              <p>{e.body}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function PlayCard({ p, i }: { p: Copy['playbook']['items'][number]; i: number }) {
  const ref = useRef<HTMLElement>(null)
  const move = (e: PointerEvent<HTMLElement>) => {
    const r = ref.current!.getBoundingClientRect()
    ref.current!.style.setProperty('--mx', `${e.clientX - r.left}px`)
    ref.current!.style.setProperty('--my', `${e.clientY - r.top}px`)
  }
  return (
    <article ref={ref} className="play" onPointerMove={move} data-cursor={p.kicker.toUpperCase()}>
      <div className="play-spot" />
      <svg className="play-diagram" viewBox="0 0 120 80" aria-hidden>
        <circle cx={20 + (i % 3) * 10} cy="60" r="4" />
        <circle cx="60" cy={20 + (i % 2) * 10} r="4" />
        <circle cx="100" cy="55" r="4" />
        <path d={`M${20 + (i % 3) * 10} 60 Q 40 ${10 + i * 5} 60 ${20 + (i % 2) * 10} T 100 55`} />
        <path className="x" d="M85 20l8 8m0-8l-8 8" />
      </svg>
      <span className="play-name mono">
        PLAY {String(i + 1).padStart(2, '0')} · {p.play}
      </span>
      <h3>{p.title}</h3>
      <span className="play-kicker">{p.kicker}</span>
      <p>{p.body}</p>
      <ul>
        {p.tags.map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>
    </article>
  )
}

export function Projects() {
  const t = useT()
  const root = useRef<HTMLElement>(null)
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.play', {
        y: 120,
        opacity: 0,
        rotate: (i) => (i % 2 ? 4 : -4),
        stagger: 0.1,
        duration: 1.3,
        ease: 'expo.out',
        scrollTrigger: { trigger: '.plays', start: 'top 80%' },
      })
    }, root)
    return () => ctx.revert()
  }, [t])
  return (
    <section ref={root} className="section projects" id="playbook">
      <div className="section-head">
        <span className="eyebrow mono">{t.playbook.eyebrow}</span>
        <h2 className="big">
          {t.playbook.title} <span className="accent">{t.playbook.accent}</span>
        </h2>
      </div>
      <div className="plays">
        {t.playbook.items.map((p, i) => (
          <PlayCard key={p.title} p={p} i={i} />
        ))}
      </div>
    </section>
  )
}
