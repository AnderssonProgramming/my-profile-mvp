import { test, expect } from './fixtures'

// Some browsers cannot create a WebGL context (GPU blocklisted, hardware acceleration off).
// The 3D layers must fail on their own; the page itself has to stay up.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      if (/webgl/i.test(type)) return null
      return (original as (...a: unknown[]) => unknown).call(this, type, ...rest)
    } as typeof original
  })
})

test('the page survives a browser without WebGL', async ({ page, pageErrors }) => {
  await page.goto('./')
  await expect(page.locator('main')).toBeVisible()
  await expect(page.locator('section#contact')).toBeAttached()

  // the court explains itself instead of taking the page down
  const court = page.locator('#court')
  await court.scrollIntoViewIfNeeded()
  await court.getByRole('button', { name: /Tip-off/ }).click()
  await expect(court.getByText(/needs WebGL/)).toBeVisible()
  await expect(page.locator('main')).toBeVisible()

  // three.js and React report the failed context; that is expected here, nothing else is
  const unexpected = pageErrors.filter((e) => !/WebGL|error occurred in the <Canvas>|WebGLBoundary/i.test(e))
  expect(unexpected).toEqual([])
  pageErrors.length = 0
})
