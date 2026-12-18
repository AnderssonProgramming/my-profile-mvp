import { test, expect } from './fixtures'

// AI Coach with Chrome's synthetic webcam. Downloads the MediaPipe runtime and pose model from
// their CDNs, as the real page does, so this needs network access.
test('AI Coach starts and stops the camera', async ({ page, context, isMobile }) => {
  test.skip(isMobile, 'one run is enough: the flow is the same')
  test.setTimeout(60_000)
  await context.grantPermissions(['camera'])
  await page.goto('./')

  const lab = page.locator('#lab')
  await lab.scrollIntoViewIfNeeded()
  await lab.getByRole('button', { name: 'Start the camera' }).click()
  await expect(lab.getByRole('button', { name: 'Stop camera' })).toBeVisible({ timeout: 45_000 })
  expect(await lab.locator('video').evaluate((v: HTMLVideoElement) => v.videoWidth > 0 && !v.paused)).toBe(true)

  // switching exercises updates the selected tab
  const tabs = lab.getByRole('tab')
  await tabs.nth(1).click()
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true')

  await lab.getByRole('button', { name: 'Stop camera' }).click()
  await expect(lab.getByRole('button', { name: 'Start the camera' })).toBeVisible()
  expect(await lab.locator('video').evaluate((v: HTMLVideoElement) => v.srcObject === null || (v.srcObject as MediaStream).getTracks().every((t) => t.readyState === 'ended'))).toBe(true)
})
