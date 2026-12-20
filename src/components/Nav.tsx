import { useEffect, useState } from 'react'
import { scrollToTarget } from '../lib/motion'
import { LANGS, useLang } from '../i18n'
import Magnetic from './Magnetic'

const links = ['disciplines', 'hyrox', 'lab', 'offclock', 'court'] as const

export default function Nav() {
  const { t, lang, setLang } = useLang()
  const [progress, setProgress] = useState(0)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const on = () => {
      const max = document.documentElement.scrollHeight - innerHeight
      setProgress(max > 0 ? scrollY / max : 0)
    }
    addEventListener('scroll', on, { passive: true })
    on()
    return () => removeEventListener('scroll', on)
  }, [])
  const go = (href: string) => {
    setOpen(false)
    scrollToTarget(href)
  }
  return (
    <header className={`nav ${open ? 'is-open' : ''}`}>
      <button className="nav-logo site-logo" onClick={() => go('#top')} data-cursor="TOP">
        <span className="nav-logo-ball" />
        AS<span className="accent">.</span>
        <span className="sr-only"> {t.nav.top}</span>
      </button>
      <nav className="nav-links" aria-label={t.nav.sections}>
        {links.map((id) => (
          <button key={id} onClick={() => go(`#${id}`)} className="nav-link">
            <span data-text={t.nav.links[id]}>{t.nav.links[id]}</span>
          </button>
        ))}
      </nav>
      <div className="nav-lang mono" role="group" aria-label={t.nav.language}>
        {LANGS.map((code) => (
          <button key={code} type="button" lang={code} aria-pressed={lang === code} onClick={() => setLang(code)} className={lang === code ? 'is-on' : ''}>
            <span aria-hidden>{code.toUpperCase()}</span>
            <span className="sr-only">{t.nav.names[code]}</span>
          </button>
        ))}
      </div>
      <Magnetic>
        <button className="btn btn-small" onClick={() => go('#contact')}>
          <span>{t.nav.talk}</span>
        </button>
      </Magnetic>
      <button className="nav-burger" onClick={() => setOpen((o) => !o)} aria-label={t.nav.menu} aria-expanded={open}>
        <i />
        <i />
      </button>
      <div className="nav-progress" style={{ transform: `scaleX(${progress})` }} />
    </header>
  )
}
