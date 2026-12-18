import { test, expect } from '@playwright/test'
for (const width of [320, 390, 768, 1024, 1440, 1920]) {
  test('cinema story, five scroll-driven portraits and reachable contacts at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.route('**/*', (route) =>
      ['127.0.0.1', 'localhost'].includes(new URL(route.request().url()).hostname)
        ? route.continue()
        : route.abort(),
    )
    await page.goto('/')
    await expect(page.locator('.hero .cta')).toBeInViewport()
    await page.evaluate(() => document.fonts.ready)
    const images = page.locator('#galeria img')
    await expect(images).toHaveCount(5)
    await expect
      .poll(() => images.evaluateAll((nodes) => nodes.every((n) => n.complete && n.naturalWidth > 0)))
      .toBe(true)
    for (let i = 0; i < 5; i++) {
      await page
        .locator('#galeria')
        .evaluate(
          (el, i) =>
            window.scrollTo(
              0,
              el.getBoundingClientRect().top +
                window.scrollY +
                (el.offsetHeight - el.firstElementChild.offsetHeight) * (0.025 + (0.95 * i) / 4),
            ),
          i,
        )
      await expect(page.locator('.reelNo strong')).toHaveText('0' + (i + 1))
      await expect
        .poll(() =>
          images.nth(i).evaluate((img) => {
            const box = img.getBoundingClientRect()
            return Math.abs(box.left + box.width / 2 - innerWidth / 2)
          }),
        )
        .toBeLessThan(5)
    }
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
    const cta = page.locator('.contact-cta')
    await expect.poll(() => cta.evaluate((el) => Number(getComputedStyle(el).opacity))).toBe(1)
    const booking = cta.getByRole('link', { name: 'Agendar pelo Site' })
    const whats = cta.getByRole('link', { name: 'Falar pelo WhatsApp' })
    await expect(booking).toHaveAttribute('href', '/agendar')
    await expect(whats).toHaveAttribute('href', /^https:\/\/wa\.me\/5571994096863\?text=/)
    for (const link of [booking, whats]) {
      await expect(link.locator('span')).toBeVisible()
      await expect(link).toBeInViewport()
      expect(
        await link.evaluate((el) => {
          const r = el.getBoundingClientRect(),
            label = el.querySelector('span').getBoundingClientRect()
          return (
            r.left >= 0 &&
            r.right <= innerWidth &&
            label.left >= r.left &&
            label.right <= r.right &&
            [4, r.width / 2, r.width - 4].every((x) =>
              [4, r.height / 2, r.height - 4].every((y) =>
                el.contains(document.elementFromPoint(r.left + x, r.top + y)),
              ),
            )
          )
        }),
      ).toBe(true)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await booking.click()
    await expect(page).toHaveURL(/\/login$/)
    expect(errors).toEqual([])
  })
}
test('reduced motion makes the entire portfolio readable without pinning', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect(page.locator('.stage')).toHaveCSS('position', 'relative')
  await expect(page.locator('.track')).toHaveCSS('display', 'grid')
  await expect(page.locator('.weather')).toBeHidden()
  await expect(page.locator('.fallbackPic')).toBeVisible()
})
