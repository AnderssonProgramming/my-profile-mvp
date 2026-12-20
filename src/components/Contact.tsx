import { useEffect, useRef, useState } from 'react'
import { gsap } from '../lib/motion'
import { profile } from '../data'
import { useLang } from '../i18n'
import Magnetic from './Magnetic'

/** "14:32" in Bogotá, refreshed every 20 s */
function useBogotaTime(lang: string) {
  const format = () =>
    new Intl.DateTimeFormat(lang === 'es' ? 'es-CO' : 'en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Bogota' }).format(new Date())
  const [time, setTime] = useState(format)
  useEffect(() => {
    setTime(format())
    const id = setInterval(() => setTime(format()), 20_000)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- format only depends on lang
  }, [lang])
  return time
}

export default function Contact() {
  const { t, lang } = useLang()
  const root = useRef<HTMLElement>(null)
  const [w, setW] = useState(0)
  const [copied, setCopied] = useState(false)
  const time = useBogotaTime(lang)
  const words = t.contact.words

  useEffect(() => {
    const id = setInterval(() => setW((i) => (i + 1) % words.length), 1600)
    return () => clearInterval(id)
  }, [words.length])

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.contact-title > span', {
        yPercent: 100,
        stagger: 0.1,
        duration: 1.4,
        ease: 'expo.out',
        scrollTrigger: { trigger: '.contact-title', start: 'top 85%' },
      })
      gsap.fromTo(
        '.contact-ball',
        { y: -400, scale: 0.6 },
        { y: 0, scale: 1, ease: 'bounce.out', duration: 1.8, scrollTrigger: { trigger: '.contact', start: 'top 60%' } },
      )
    }, root)
    return () => ctx.revert()
  }, [lang])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      location.href = `mailto:${profile.email}`
    }
  }

  return (
    <section ref={root} className="section contact" id="contact">
      <div className="contact-ball" aria-hidden />
      <span className="eyebrow mono">{t.contact.eyebrow}</span>
      <h2 className="contact-title" aria-label={`${t.contact.lets} ${words.join(' / ')} ${t.contact.together}`}>
        <span aria-hidden>{t.contact.lets}</span>
        <span className="contact-word" key={w} aria-hidden>
          {words[w % words.length]}
        </span>
        <span className="outline" aria-hidden>
          {t.contact.together}
        </span>
      </h2>
      <p className="section-lead">{t.contact.lead}</p>
      <div className="contact-ctas">
        <Magnetic strength={0.5}>
          <button className="btn btn-primary btn-xl" onClick={copy} data-cursor={copied ? 'COPIED' : 'COPY'}>
            <span>{copied ? t.contact.copied : profile.email}</span>
          </button>
        </Magnetic>
      </div>
      <div className="contact-links">
        <Magnetic>
          {/* same tab, so the cross-site view transition can run */}
          <a className="btn btn-ghost" href={profile.portfolio}>
            <span>{t.contact.portfolio} ↗</span>
          </a>
        </Magnetic>
      </div>
      <footer className="footer mono">
        <span>
          © {new Date().getFullYear()} {profile.fullName}
        </span>
        <span>
          {t.contact.trainedIn} · {t.contact.localTime} <time>{time}</time> COT
        </span>
      </footer>
    </section>
  )
}
