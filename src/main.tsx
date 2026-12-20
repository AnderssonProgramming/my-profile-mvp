import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import App from './App'
import { LanguageProvider } from './i18n'
import './styles.css'
import { arrivedFromSameOrigin, installSiteTransitions } from './site-transitions'

installSiteTransitions()

// Arriving from the other site, a view transition animates to the first frame, so render
// the app synchronously into it (this script then blocks rendering: see vite.config.ts).
// Otherwise render concurrently, which keeps the main thread free.
const root = createRoot(document.getElementById('root')!)
const app = (
  <StrictMode>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </StrictMode>
)
if (arrivedFromSameOrigin()) flushSync(() => root.render(app))
else root.render(app)
