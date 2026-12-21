import { useEffect, useRef } from 'react'
import { gsap } from '../lib/motion'
import { useT } from '../i18n'

export default function Stats() {
  const t = useT()
  const root = useRef<HTMLElement>(null)
  useEffect(() => {
    const ctx = gsap.context(() => {
      root.current!.querySelectorAll<HTMLElement>('.stat').forEach((card) => {
        const num = card.querySelector<HTMLElement>('.stat-num')!
        const end = Number(num.dataset.value)
        const decimals = (num.dataset.value ?? '').split('.')[1]?.length ?? 0
        const o = { v: 0 }
        gsap.from(card, {
          y: 80,
          opacity: 0,
          duration: 1.2,
          ease: 'expo.out',
          scrollTrigger: { trigger: card, start: 'top 88%' },
        })
        gsap.to(o, {
          v: end,
          duration: 2,
          ease: 'power4.out',
          scrollTrigger: { trigger: card, start: 'top 88%' },
          onUpdate: () => (num.textContent = o.v.toFixed(decimals)),
        })
      })
      // marquee speeds up / reverses with scroll direction
      const rows = gsap.utils.toArray<HTMLElement>('.stack-row .marquee-track')
      rows.forEach((row, i) => {
        gsap.to(row, {
          xPercent: i % 2 ? 25 : -25,
          ease: 'none',
          scrollTrigger: { trigger: '.stack', start: 'top bottom', end: 'bottom top', scrub: 0.5 },
        })
      })
    }, root)
    return () => ctx.revert()
  }, [t])

  const words = t.stats.marquee
  return (
    <section ref={root} className="section stats">
      <div className="section-head">
        <span className="eyebrow mono">{t.stats.eyebrow}</span>
        <h2 className="big">
          {t.stats.title} <span className="accent">{t.stats.accent}</span>
        </h2>
      </div>
      <div className="stats-grid">
        {t.stats.items.map((s) => (
          <div key={s.label} className="stat">
            <div className="stat-value">
              {s.prefix && <span className="stat-prefix">{s.prefix}</span>}
              {/* the final number is in the markup for screen readers; the count-up is visual */}
              <span className="sr-only">{`${s.prefix}${s.value}${s.suffix}`}</span>
              <span className="stat-num" data-value={s.value} aria-hidden>
                0
              </span>
              <span className="accent" aria-hidden>
                {s.suffix}
              </span>
            </div>
            <p>{s.label}</p>
          </div>
        ))}
      </div>
      <div className="stack" aria-label={t.stats.marqueeLabel} role="group">
        {[0, 1].map((r) => (
          <div key={r} className="stack-row" aria-hidden={r === 1}>
            <div className="marquee-track">
              {/* second row and the loop duplicates are decoration; the first copy is read once */}
              {[...words, ...words].map((w, i) => (
                <span key={i} className={i % 3 === r ? 'hot' : ''} aria-hidden={r === 1 || i >= words.length}>
                  {w}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
