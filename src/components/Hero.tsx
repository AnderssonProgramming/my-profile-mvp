import { useEffect, useRef, useState } from 'react'
import { gsap, motion, scrollToTarget } from '../lib/motion'
import { profile } from '../data'
import Magnetic from './Magnetic'
import PlayerCard from './PlayerCard'
import { useT } from '../i18n'

function Split({ text, className }: { text: string; className?: string }) {
  return (
    <span className={className}>
      {/* screen readers get the word once; the per-letter spans are only for animation */}
      <span className="sr-only">{text}</span>
      {[...text].map((c, i) => (
        <span key={i} className="char-mask" aria-hidden>
          <span className="char">{c === ' ' ? ' ' : c}</span>
        </span>
      ))}
    </span>
  )
}

export default function Hero({ ready }: { ready: boolean }) {
  const t = useT()
  const root = useRef<HTMLElement>(null)
  const [role, setRole] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setRole((r) => (r + 1) % t.hero.roles.length), 2400)
    return () => clearInterval(id)
  }, [t])

  useEffect(() => {
    if (!ready) return
    const ctx = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: 'expo.out' } })
        .from('.hero .char', { yPercent: 115, rotate: 12, duration: 1.4, stagger: 0.035 })
        .from('.hero-kicker > *', { y: 20, opacity: 0, stagger: 0.08, duration: 1 }, 0.3)
        .from('.hero-sub, .hero-ctas, .hero-meta', { y: 30, opacity: 0, stagger: 0.1, duration: 1.2 }, 0.6)
        .from('.hero-ticker', { yPercent: 100, duration: 1.2 }, 0.8)
        .from('.pcard-wrap', { y: 220, rotateY: -180, rotateZ: -12, opacity: 0, duration: 1.8 }, 0.5)

      // drives the 3D ball + parallax as the hero scrolls away
      gsap.to(motion, {
        hero: 1,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
      })
      gsap.to('.hero-title', {
        yPercent: -40,
        opacity: 0,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom 20%', scrub: true },
      })
      // scroll-out lives on the inner card so it doesn't fight the intro tween on the wrapper
      gsap.to('.pcard', {
        yPercent: -60,
        rotateZ: 8,
        opacity: 0,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom 30%', scrub: true },
      })
      gsap.to('.hero-title-line:nth-child(2)', {
        xPercent: 18,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
      })
    }, root)
    return () => ctx.revert()
  }, [ready])

  return (
    <section ref={root} className="hero" id="top">
      <div className="hero-kicker">
        <span className="pill pill-live">
          <i /> {t.hero.pill}
        </span>
        <span className="mono">{profile.location} · {t.hero.coords}</span>
      </div>

      <PlayerCard />

      <h1 className="hero-title">
        <Split className="hero-title-line" text={profile.first} />
        <Split className="hero-title-line outline" text={profile.last} />
      </h1>

      <div className="hero-bottom">
        <p className="hero-sub">
          {t.hero.tagline} <span className="accent">{t.hero.values}</span>
          <br />
          <span className="sr-only">
            {t.hero.rolesLabel}: {t.hero.roles.join(', ')}
          </span>
          <span className="hero-role" key={role} aria-hidden>
            {t.hero.roles[role % t.hero.roles.length]}
          </span>
        </p>
        <div className="hero-ctas">
          <Magnetic>
            <button className="btn btn-primary" onClick={() => scrollToTarget('#shot')} data-cursor="PLAY">
              <span>{t.hero.shot}</span>
            </button>
          </Magnetic>
          <Magnetic>
            <button className="btn btn-ghost" onClick={() => scrollToTarget('#court')} data-cursor="VR">
              <span>{t.hero.court}</span>
            </button>
          </Magnetic>
        </div>
        <div className="hero-meta mono">
          {t.hero.meta.map((m, i) => (
            <span key={m}>
              {i > 0 && <span aria-hidden>/ </span>}
              {m}
            </span>
          ))}
        </div>
      </div>

      <div className="hero-ticker" aria-hidden>
        <div className="marquee-track">
          {[...t.hero.ticker, ...t.hero.ticker, ...t.hero.ticker].map((item, i) => (
            <span key={i}>
              {item} <b>✦</b>
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
