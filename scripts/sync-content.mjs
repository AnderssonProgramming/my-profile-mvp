// Syncs the shared profile facts (roles, dates, projects, links) from the portfolio,
// which owns them: AnderssonProgramming.github.io/src/content/profile.json,
// published at https://anderssonprogramming.github.io/profile.json.
//
// Sources, in order:
//   1. the sibling checkout ../AnderssonProgramming.github.io (local development)
//   2. the published file (CI)
//   3. the committed copy in src/content/profile.json (offline: build still works)
// Runs before `dev` and `build`.
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const target = fileURLToPath(new URL('../src/content/profile.json', import.meta.url))
const sibling = fileURLToPath(new URL('../../AnderssonProgramming.github.io/src/content/profile.json', import.meta.url))
const published = 'https://anderssonprogramming.github.io/profile.json'

function validate(text, from) {
  const data = JSON.parse(text)
  const ok =
    data.version === 1 &&
    typeof data.person?.fullName === 'string' &&
    Array.isArray(data.experience) &&
    Array.isArray(data.projects) &&
    typeof data.links?.github === 'string'
  if (!ok) throw new Error(`unexpected shape in ${from}`)
  return `${JSON.stringify(data, null, 2)}\n`
}

async function fromSibling() {
  return validate(await readFile(sibling, 'utf8'), sibling)
}

async function fromPublished() {
  const res = await fetch(published, { signal: AbortSignal.timeout(10_000) })
  if (!res.ok) throw new Error(`${published} answered ${res.status}`)
  return validate(await res.text(), published)
}

let next = null
for (const [name, load] of [['sibling checkout', fromSibling], ['published site', fromPublished]]) {
  try {
    next = await load()
    console.log(`[sync-content] profile.json from ${name}`)
    break
  } catch (e) {
    console.log(`[sync-content] ${name} unavailable: ${e.message}`)
  }
}

if (!next) {
  console.log('[sync-content] keeping the committed src/content/profile.json')
} else {
  const current = await readFile(target, 'utf8').catch(() => '')
  if (current !== next) {
    await writeFile(target, next)
    console.log('[sync-content] src/content/profile.json updated: review and commit it')
  }
}
