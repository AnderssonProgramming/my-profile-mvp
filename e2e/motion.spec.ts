import { test, expect } from './fixtures'

test.describe('full motion', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('the loader plays once per session', async ({ page }) => {
    await page.goto('./')
    // rendered on the first visit (it may already be finishing by the time we look)
    const loader = page.locator('.loader')
    await expect(loader).toBeAttached()
    await expect(loader).toBeHidden({ timeout: 15_000 })
    expect(await page.evaluate(() => sessionStorage.getItem('warmed-up'))).toBe('1')

    await page.reload()
    await expect(page.locator('.loader')).toHaveCount(0)
  })

  test('custom cursor on mouse devices only', async ({ page, isMobile }) => {
    await page.goto('./')
    const html = page.locator('html')
    if (isMobile) await expect(html).not.toHaveClass(/has-cursor/)
    else await expect(html).toHaveClass(/has-cursor/)
  })
})

test('reduced motion: no loader, no custom cursor, page scrolls natively', async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('.loader')).toHaveCount(0)
  await expect(page.locator('html')).not.toHaveClass(/has-cursor/)
  await page.locator('#contact').scrollIntoViewIfNeeded()
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(1000)
})

test('nav buttons jump to their section', async ({ page, isMobile }) => {
  test.skip(isMobile, 'links are behind the burger menu on phones')
  await page.goto('./')
  await page.locator('.nav').getByRole('button', { name: /contact|let/i }).first().click()
  await expect(page.locator('#contact')).toBeInViewport()
})

test('reduced motion: court-vision detections are listed without waiting for the scan', async ({ page }) => {
  await page.goto('./')
  const items = page.locator('#court-vision .cv-list li')
  expect(await items.count()).toBeGreaterThan(0)
  for (const li of await items.all()) await expect(li).toHaveClass(/\bis-in\b/)
})

// The hero splat (src/three/SplatFigure.tsx). The tier depends on the GPU, so each is forced.
// A shader that fails to compile makes three.js log a console error, which fails the test.
for (const tier of ['high', 'still', 'off'] as const) {
  test(`hero splat renders cleanly at tier ${tier}`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'the figure is left out on narrow screens')
    await page.addInitScript(() => sessionStorage.setItem('warmed-up', '1'))
    await page.goto(`./?splat=${tier}`)
    await expect(page.locator('.stage canvas, canvas.stage')).toBeAttached({ timeout: 20_000 })
    await page.waitForTimeout(2500) // a few frames, so the splat shaders compile and draw
  })
}
