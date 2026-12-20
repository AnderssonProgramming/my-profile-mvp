import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { en, es, type Copy } from './copy'

/*
 * English and Spanish. The choice lives in localStorage under 'lang', the same key the
 * portfolio uses (both sites share one origin), so switching on one site carries over to the
 * other. index.html applies the same rules to <html lang> before any JavaScript runs.
 */

export type Lang = 'en' | 'es'
export const LANGS: Lang[] = ['en', 'es']
const KEY = 'lang'

export function initialLang(): Lang {
  try {
    const q = new URLSearchParams(location.search).get('lang')
    if (q === 'en' || q === 'es') return q
    const saved = localStorage.getItem(KEY)
    if (saved === 'en' || saved === 'es') return saved
  } catch {
    // storage blocked: fall through to the browser language
  }
  return navigator.language?.toLowerCase().startsWith('es') ? 'es' : 'en'
}

const copies: Record<Lang, Copy> = { en, es }

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: Copy }>({ lang: 'en', setLang: () => {}, t: en })

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, set] = useState<Lang>(initialLang)
  const setLang = useCallback((l: Lang) => {
    set(l)
    try {
      localStorage.setItem(KEY, l)
    } catch {
      // not persisted; the switch still applies to this visit
    }
  }, [])
  useEffect(() => {
    document.documentElement.lang = lang
    document.title = copies[lang].meta.title
    document.querySelector('meta[name="description"]')?.setAttribute('content', copies[lang].meta.description)
  }, [lang])
  const value = useMemo(() => ({ lang, setLang, t: copies[lang] }), [lang, setLang])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useLang = () => useContext(Ctx)
export const useT = () => useContext(Ctx).t
