import facts from '../src/content/profile.json' with { type: 'json' }
import { profile } from '../src/data'
import { en, es } from '../src/copy'
import { test, expect } from './fixtures'

// This is the off-the-clock site: hobbies only. The professional story (roles, projects, CV)
// lives on the portfolio, and the facts that are shared come from profile.json.

test.beforeEach(async ({ page }) => {
  await page.goto('./')
})

test('hero and every section render', async ({ page }) => {
  await expect(page).toHaveTitle(/Andersson/)
  await expect(page.locator('main')).toBeVisible()
  for (const id of ['top', 'disciplines', 'hyrox', 'lab', 'court-vision', 'offclock', 'playbook', 'court', 'contact']) {
    await expect(page.locator(`section#${id}`), id).toBeAttached()
  }
})

test('no professional content: no work roles, projects, CV or professional socials', async ({ page }) => {
  const text = (await page.locator('body').innerText()).toLowerCase()
  for (const role of facts.headline) expect(text, role).not.toContain(role.toLowerCase())
  for (const p of facts.projects) expect(text, p.title).not.toContain(p.title.split(' | ')[0].toLowerCase())
  expect(text).not.toContain('nasa')
  await expect(page.locator(`a[href="${facts.links.atsCv}"], a[href$=".pdf"]`)).toHaveCount(0)
  await expect(page.locator(`a[href="${facts.links.github}"], a[href="${facts.links.linkedin}"]`)).toHaveCount(0)
})

test('the off-the-clock season and the playbook show the hobbies', async ({ page }) => {
  const items = page.locator('#offclock .tl-item')
  await expect(items).toHaveCount(en.offclock.items.length)
  for (const [i, e] of en.offclock.items.entries()) await expect(items.nth(i).locator('h3')).toHaveText(e.title)
  const plays = page.locator('#playbook .play')
  await expect(plays).toHaveCount(en.playbook.items.length)
  // plays are cards now, not links out
  await expect(page.locator('#playbook a')).toHaveCount(0)
})

test('contact: copy the email, one link to the professional portfolio', async ({ page }) => {
  const contact = page.locator('#contact')
  await contact.scrollIntoViewIfNeeded()
  await expect(contact.getByRole('link')).toHaveCount(1)
  await expect(contact.getByRole('link', { name: /portfolio/i })).toHaveAttribute('href', new URL(facts.links.portfolio).pathname)
  await expect(contact.getByRole('button', { name: profile.email })).toBeVisible()
  await expect(contact.locator('time')).toHaveText(/\d{1,2}:\d{2}/)
  await expect(contact).not.toContainText(/Built with/i)
})

test('switches to Spanish and remembers it (shared with the portfolio)', async ({ page }) => {
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await page.getByRole('button', { name: 'Español' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
  await expect(page.locator('#disciplines')).toContainText(es.disciplines.items[1].line)
  expect(await page.evaluate(() => localStorage.getItem('lang'))).toBe('es')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
  await expect(page).toHaveTitle(es.meta.title)
})

test('?lang=es renders Spanish from the first paint', async ({ page }) => {
  await page.goto('./?lang=es')
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
  await expect(page.locator('#offclock h3').first()).toHaveText(es.offclock.items[0].title)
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

// Spanish runs longer than English: nothing may stick out sideways at common widths
for (const lang of ['en', 'es']) {
  test(`no horizontal overflow from 320px to 1920px (${lang})`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'widths are set explicitly; run once')
    test.setTimeout(120_000)
    for (const width of [320, 375, 414, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(`./?lang=${lang}`)
      await page.waitForFunction(() => !document.querySelector('.loader'), null, { timeout: 15_000 }).catch(() => {})
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(overflow, `${width}px`).toBeLessThanOrEqual(0)
    }
  })
}

test('court footage: muted, decorative, loads only when the section is near', async ({ page }) => {
  // the suite defaults to reduced motion, where the clip never loads
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./')
  const video = page.locator('#court .court-loop video')
  await expect(video).not.toHaveAttribute('src', /.+/)
  await expect(page.locator('#court .court-loop')).toHaveAttribute('aria-hidden', 'true')
  await video.scrollIntoViewIfNeeded()
  await expect(video).toHaveAttribute('src', /court-loop.*\.mp4$/)
  expect(await video.evaluate((v: HTMLVideoElement) => v.muted && v.loop)).toBe(true)
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused), { timeout: 15_000 }).toBe(true)
})

test('court footage: reduced motion keeps the still frame', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  await page.locator('#court').scrollIntoViewIfNeeded()
  const video = page.locator('#court .court-loop video')
  await expect(video).toHaveAttribute('poster', /court-loop.*\.jpg$/)
  await page.waitForTimeout(1000)
  await expect(video).not.toHaveAttribute('src', /.+/)
})
