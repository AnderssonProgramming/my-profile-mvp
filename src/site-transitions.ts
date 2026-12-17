/**
 * Cross-site view transitions between the portfolio (/) and the athlete site
 * (/my-profile-mvp/). Both live on one origin, so the browser can animate a full page
 * navigation between them (CSS: site-transitions.css):
 * - the arriving site expands in a circle from where the visitor clicked;
 * - elements sharing a view-transition-name morph (the logo, a play card into its case study).
 *
 * Shared file: keep this and my-profile-mvp/src/site-transitions.ts identical.
 * Import it from the entry module, which is render-blocking, so the pagereveal listener
 * exists before the first frame.
 */

const KEY = 'vt-origin';
const MAX_AGE_MS = 10_000;

interface ClickOrigin {
  x: number;
  y: number;
  t: number;
}

type PageRevealEvent = Event & { viewTransition?: ViewTransition | null };

/** Links that morph a named element instead (data-vt-morph) skip the circle reveal. */
function rememberClick(e: MouseEvent) {
  const link = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
  if (!link || link.target === '_blank' || link.origin !== location.origin || link.hasAttribute('data-vt-morph')) return;
  const origin: ClickOrigin = { x: (e.clientX / innerWidth) * 100, y: (e.clientY / innerHeight) * 100, t: Date.now() };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(origin));
  } catch {
    // storage unavailable: the transition falls back to a crossfade
  }
}

function takeClick(): ClickOrigin | null {
  try {
    const origin = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as ClickOrigin | null;
    sessionStorage.removeItem(KEY);
    return origin && Date.now() - origin.t < MAX_AGE_MS ? origin : null;
  } catch {
    return null;
  }
}

/**
 * True when this page was reached by a link on the same origin: the only case in which a
 * view transition may be waiting for the first frame. Entry modules render synchronously
 * then, and concurrently otherwise (a synchronous first render costs ~400ms of blocking
 * time on the portfolio's home page).
 */
export function arrivedFromSameOrigin(): boolean {
  try {
    return document.referrer !== '' && new URL(document.referrer).origin === location.origin;
  } catch {
    return false;
  }
}

let installed = false;

export function installSiteTransitions() {
  if (installed) return;
  installed = true;
  addEventListener('click', rememberClick, true);
  addEventListener('pagereveal', (e) => {
    const transition = (e as PageRevealEvent).viewTransition;
    const origin = takeClick();
    if (!transition || !origin) return;
    const root = document.documentElement;
    root.style.setProperty('--vt-x', `${origin.x}%`);
    root.style.setProperty('--vt-y', `${origin.y}%`);
    root.dataset.vt = 'reveal';
    transition.finished.finally(() => delete root.dataset.vt);
  });
}
