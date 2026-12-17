import AxeBuilder from '@axe-core/playwright'
import { test, expect } from './fixtures'

// WCAG 2.1 A + AA plus axe best practices, whole page (reduced motion: every section rendered).
test('no WCAG 2.1 AA or best-practice violations', async ({ page }) => {
  test.setTimeout(60_000) // axe walks a large DOM
  await page.goto('./')
  for (const s of await page.locator('main section').all()) await s.scrollIntoViewIfNeeded()

  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
    .exclude('canvas')
    .analyze()

  const summary = violations.map((v) => ({
    rule: v.id,
    impact: v.impact,
    help: v.help,
    targets: v.nodes.slice(0, 5).map((n) => n.target.join(' ')),
  }))
  expect(summary).toEqual([])
})
