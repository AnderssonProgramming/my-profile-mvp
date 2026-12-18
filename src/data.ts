import facts from './content/profile.json' with { type: 'json' }

/*
 * Facts (names, roles, dates, projects, links) come from src/content/profile.json, which
 * scripts/sync-content.mjs copies from the portfolio, so the two sites can't disagree.
 * This file adds only this site's voice: the athlete framing, short bios and play names,
 * keyed by the ids in profile.json.
 */

type Fact = (typeof facts.experience)[number]
type ProjectFact = (typeof facts.projects)[number]

function byId<T extends { id: string }>(list: T[], id: string): T {
  const item = list.find((x) => x.id === id)
  if (!item) throw new Error(`profile.json has no entry "${id}"`)
  return item
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const mon = (iso: string) => MONTHS[Number(iso.slice(5, 7)) - 1]
const month = (iso: string) => `${mon(iso)} ${iso.slice(0, 4)}`

/** 'Jul 2026 — now' · 'Sep — Oct 2025' · 'Feb 2025 — Sep 2026' */
function span(entries: Fact[]) {
  const start = entries.map((e) => e.start).sort()[0]
  if (entries.some((e) => e.current)) return `${month(start)} — now`
  const end = entries.map((e) => e.end ?? e.start).sort().at(-1)!
  return start.slice(0, 4) === end.slice(0, 4) ? `${mon(start)} — ${month(end)}` : `${month(start)} — ${month(end)}`
}

/**
 * Both sites are served from one origin (anderssonprogramming.github.io), so links to the
 * portfolio are root-relative: they stay on whichever host serves both, and same-origin
 * navigation is what lets the cross-site view transition run.
 */
const PORTFOLIO_PATH = new URL(facts.links.portfolio).pathname

export const profile = {
  first: facts.person.firstName.toUpperCase(),
  last: facts.person.lastName.toUpperCase(),
  fullName: facts.person.fullName,
  role: 'Software Engineer · Athlete',
  location: facts.person.location,
  email: facts.person.email,
  github: facts.links.github,
  linkedin: facts.links.linkedin,
  portfolio: PORTFOLIO_PATH,
  cv: facts.links.atsCv,
  values: ['Discipline', 'Dedication', 'Teamwork'],
  traits: ['Leadership', 'Passion', 'Communication'],
}

/** Rotating hero line: the professional headline, then the athlete side */
export const roles = [...facts.headline, 'HYROX Athlete', 'Hooper']

export const disciplines = [
  {
    id: 'gym',
    tag: '01 / STRENGTH',
    title: 'GYM',
    color: 'var(--orange)',
    stat: { value: 1, suffix: '%', label: 'better, every single day' },
    line: 'Progressive overload, applied to everything.',
    body: 'Same mindset as refactoring: show up, add a little weight, keep the form clean. Compounding beats intensity.',
    perks: ['Push · Pull · Legs', 'Form over ego', 'Track every set'],
  },
  {
    id: 'hyrox',
    tag: '02 / ENDURANCE',
    title: 'HYROX',
    color: 'var(--yellow)',
    stat: { value: 8, suffix: 'km', label: 'run + 8 stations' },
    line: 'Fitness racing: where the gym meets the long run.',
    body: 'Eight kilometres split by eight brutal stations. Pacing, recovery and stubbornness — the same skills behind a long sprint to production.',
    perks: ['Long-distance runner', 'Hybrid training', 'Pace the race'],
  },
  {
    id: 'basketball',
    tag: '03 / TEAM',
    title: 'BASKETBALL',
    color: 'var(--blue)',
    stat: { value: 5, suffix: 'v5', label: 'team-first, always' },
    line: 'Read the court. Make the extra pass.',
    body: 'Basketball taught me leadership and communication before any job did: call the play, trust the team, own the miss, take the next shot.',
    perks: ['Court vision', 'Leadership', 'Clutch under pressure'],
  },
]

export const hyroxStations = [
  { n: '01', name: 'SkiErg', dist: '1000 m', dev: 'Warm-up: read the codebase' },
  { n: '02', name: 'Sled Push', dist: '50 m', dev: 'Pushing to prod, carefully' },
  { n: '03', name: 'Sled Pull', dist: '50 m', dev: 'Pull requests, reviewed' },
  { n: '04', name: 'Burpee Broad Jumps', dist: '80 m', dev: 'Big leaps, small commits' },
  { n: '05', name: 'Rowing', dist: '1000 m', dev: 'Everyone rowing the same way' },
  { n: '06', name: 'Farmers Carry', dist: '200 m', dev: 'Carrying the legacy code' },
  { n: '07', name: 'Sandbag Lunges', dist: '100 m', dev: 'Heavy tests, steady steps' },
  { n: '08', name: 'Wall Balls', dist: '100 reps', dev: 'Ship it. Then ship it again.' },
]

const nasa = facts.achievements.nasaSpaceApps
const eciRoles = facts.experience.filter((e) => !e.milestone && e.org.startsWith('Escuela Colombiana')).length

export const stats = [
  { value: nasa.rank, prefix: 'TOP ', suffix: '', label: `NASA Space Apps ${nasa.year} · out of ${nasa.teams} teams worldwide` },
  { value: eciRoles, prefix: '', suffix: '', label: 'Teaching & research roles at Escuela Colombiana de Ingeniería' },
  { value: 85, prefix: '', suffix: '+', label: 'Languages, frameworks and tools in the stack' },
  { value: 1, prefix: '', suffix: '', label: 'Paper & poster presented at WEEF 2026, Cartagena' },
]

/** The season, as told here. Grouped entries (the monitor terms) collapse into one card. */
const timeline: { ids: string[]; title?: string; org?: string; badge?: string; body: string }[] = [
  {
    ids: ['accenture'],
    body: 'QA for BPM business processes with CAP and Bonita across Community and Enterprise environments. I design and execute test cases across the full transactional flow.',
  },
  {
    ids: ['research-assistant'],
    body: 'Literature review, experiments and documented findings in software engineering, feeding evidence-based practice into Data Models (MYSD) and OOP (DOPO).',
  },
  {
    ids: ['nasa-finalist'],
    org: 'Team ECI Centauri',
    body: 'Top 45 of 18,000+ teams. React + Three.js 3D exoplanet UI, FastAPI serving a CNN trained on Kepler & TESS data, Azure CI/CD for the judges.',
  },
  {
    ids: ['monitor-fundamentals', 'monitor-oop', 'monitor-databases'],
    title: 'Academic Monitor · Teaching Assistant',
    org: 'Databases · OOP · Software Engineering Fundamentals',
    body: 'Three terms coaching students in relational modelling, SQL, Java, SOLID and clean architecture, and defining the tooling used in course projects.',
  },
  {
    ids: ['acofi-member'],
    badge: 'ACTIVE',
    body: "Contributing to engineering-education initiatives in Colombia's engineering faculty association.",
  },
]

export const experience = timeline.map((t) => {
  const entries = t.ids.map((id) => byId(facts.experience, id))
  const [first] = entries
  const badge =
    t.badge ??
    (first.milestone ? 'MILESTONE' : entries.length > 1 ? `${entries.length} TERMS` : first.current ? 'CURRENT' : 'ALUMNI')
  return { when: span(entries), title: t.title ?? first.title, org: t.org ?? first.org, body: t.body, badge }
})

/** Projects as basketball plays. Title, tags and link (case study, else repo) come from profile.json. */
const plays: { id: string; kicker: string; body: string; play: string }[] = [
  {
    id: 'eci-centauri',
    kicker: 'NASA Space Apps · Global Finalist',
    body: 'AI exoplanet detection: 3D planets, interactive light curves, Claude chatbot and a CNN trained on Kepler & TESS.',
    play: 'BUZZER BEATER',
  },
  {
    id: 'agentic-security-auditor',
    kicker: 'Multi-agent · LangGraph + Claude',
    body: 'Scans with npm audit, Trivy, Semgrep and Gitleaks, triages by CVSS, auto-patches, re-validates and gates the deploy in CI.',
    play: 'FULL-COURT PRESS',
  },
  {
    id: 'macenplast-voice-picking',
    kicker: 'Real warehouse · PWA',
    body: 'Spoken Spanish pick instructions over Bluetooth, barcode confirmation with Poka-Yoke blocking, and offline support.',
    play: 'PICK & ROLL',
  },
  {
    id: 'compass-agentic-harness',
    kicker: 'Agentic onboarding assistant',
    body: 'A chat for junior devs that runs on Claude or local Ollama, built under an AI harness where the agent works to a written contract.',
    play: 'COURT VISION',
  },
  {
    id: 'twitter-microservices',
    kicker: 'Monolith → Serverless',
    body: 'An architectural evolution from a Spring Boot monolith to a serverless AWS Lambda ecosystem secured with Auth0.',
    play: 'FAST BREAK',
  },
  {
    id: 'rag-langchain',
    kicker: 'LangChain · Pinecone',
    body: 'A modular LangChain pipeline with HuggingFace local embeddings and Pinecone vector storage.',
    play: 'ALLEY-OOP',
  },
]

/** 'Compass | Agentic Onboarding Assistant' → 'Compass' */
const shortTitle = (p: ProjectFact) => p.title.split(' | ')[0]
const repoUrl = (p: ProjectFact) => (p.links.find((l) => l.name === 'Repository') ?? p.links[0]).url
/** The portfolio's case-study page when there is one, else the repository */
const playUrl = (p: ProjectFact) =>
  'caseStudy' in p && p.caseStudy ? `${PORTFOLIO_PATH}projects/${p.id}/` : repoUrl(p)

export const projects = plays.map((play) => {
  const p = byId(facts.projects, play.id)
  return { id: p.id, caseStudy: 'caseStudy' in p && !!p.caseStudy, title: shortTitle(p), kicker: play.kicker, body: play.body, tags: p.tags.slice(0, 4), url: playUrl(p), play: play.play }
})

export const stack = [
  'TypeScript', 'React', 'Next.js', 'Three.js', 'Java', 'Spring', 'Python', 'FastAPI', 'Kotlin',
  'NestJS', 'PostgreSQL', 'MongoDB', 'Redis', 'Docker', 'AWS', 'Azure', 'TensorFlow', 'Claude',
  'LangGraph', 'D3.js', 'Angular', 'Supabase', 'GitHub Actions', 'Vercel',
]

export const offCourt = ['Motorcycle rider 🏍️', 'Dance lover 🕺', 'Long-distance runner 🏃', 'Gym enthusiast 💪', 'Basketball player 🏀', 'HYROX athlete ⚡']
