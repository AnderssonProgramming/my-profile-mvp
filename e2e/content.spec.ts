import facts from '../src/content/profile.json' with { type: 'json' }
import { experience, projects, profile } from '../src/data'
import { test, expect } from './fixtures'

// The page must render what data.ts derives from profile.json (shared with the portfolio).

test.beforeEach(async ({ page }) => {
  await page.goto('./')
})

test('hero and every section render', async ({ page }) => {
  await expect(page).toHaveTitle(/Andersson/)
  await expect(page.locator('main')).toBeVisible()
  for (const id of ['top', 'disciplines', 'hyrox', 'lab', 'court-vision', 'career', 'projects', 'court', 'contact']) {
    await expect(page.locator(`section#${id}`), id).toBeAttached()
  }
})

test('timeline matches the shared facts', async ({ page }) => {
  const items = page.locator('#career .tl-item')
  await expect(items).toHaveCount(experience.length)
  for (const [i, e] of experience.entries()) {
    const item = items.nth(i)
    await item.scrollIntoViewIfNeeded()
    await expect(item.locator('h3')).toHaveText(e.title)
    await expect(item.locator('.tl-meta')).toContainText(e.when)
    await expect(item.locator('.tl-badge')).toHaveText(e.badge)
  }
  // the current role really is current in profile.json
  const current = facts.experience.find((x) => x.current)!
  await expect(items.first().locator('h3')).toHaveText(current.title)
  await expect(items.first().locator('.tl-badge')).toHaveText('CURRENT')
})

test('plays link to the repositories in profile.json', async ({ page }) => {
  const cards = page.locator('#projects a.play')
  await expect(cards).toHaveCount(projects.length)
  for (const [i, p] of projects.entries()) {
    await expect(cards.nth(i).locator('h3')).toHaveText(p.title)
    await expect(cards.nth(i)).toHaveAttribute('href', p.url)
  }
})

test('contact links point at the shared profile', async ({ page }) => {
  const contact = page.locator('#contact')
  await contact.scrollIntoViewIfNeeded()
  await expect(contact.getByRole('link', { name: /GitHub/ })).toHaveAttribute('href', facts.links.github)
  await expect(contact.getByRole('link', { name: /LinkedIn/ })).toHaveAttribute('href', facts.links.linkedin)
  await expect(contact.getByRole('link', { name: /Portfolio/ })).toHaveAttribute('href', new URL(facts.links.portfolio).pathname)
  await expect(contact.getByRole('link', { name: /Download CV/ })).toHaveAttribute('href', facts.links.atsCv)
  await expect(contact.getByRole('button', { name: profile.email })).toBeVisible()
})

test('new-tab links are safe and images load', async ({ page }) => {
  const unsafe = await page.locator('a[target="_blank"]').evaluateAll((links) =>
    links.filter((a) => !/noopener|noreferrer/.test(a.getAttribute('rel') ?? '')).map((a) => a.getAttribute('href')),
  )
  expect(unsafe).toEqual([])

  const imgs = page.locator('img')
  for (let i = 0; i < (await imgs.count()); i++) await imgs.nth(i).scrollIntoViewIfNeeded()
  const broken = await imgs.evaluateAll((list) =>
    (list as HTMLImageElement[]).filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src),
  )
  expect(broken).toEqual([])
})

test('plays open the portfolio case study when one exists', async ({ page }) => {
  const withCaseStudy = facts.projects.filter((p) => 'caseStudy' in p && p.caseStudy).map((p) => p.id)
  expect(withCaseStudy.length).toBeGreaterThan(0)
  const hrefs = await page.locator('#projects a.play').evaluateAll((as) => as.map((a) => a.getAttribute('href')))
  for (const href of hrefs) {
    const id = href?.match(/\/projects\/([^/]+)\/$/)?.[1]
    if (id) expect(withCaseStudy).toContain(id)
    else expect(href).toMatch(/^https:\/\/github\.com\//)
  }
  // all six current plays have case studies
  expect(hrefs.every((h) => h?.startsWith(`${new URL(facts.links.portfolio).pathname}projects/`))).toBe(true)
})
