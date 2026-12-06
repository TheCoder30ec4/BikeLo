import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route(
    (url) => url.hostname === 'api.e2e.test',
    (route) => {
      const req = route.request()
      if (!['fetch', 'xhr'].includes(req.resourceType())) return route.continue()
      if (new URL(req.url()).pathname.startsWith('/bikes')) return route.fulfill({ json: [] })
      return route.fulfill({ status: 401, json: { detail: 'Not authenticated' } })
    },
  )
})

test('navbar order', async ({ page }) => {
  await page.goto('/')
  const links = page.getByRole('navigation', { name: 'Main' }).getByRole('link')
  await expect(links).toHaveText(['Buy', 'Sell', 'Spare Parts', 'Insurance', 'About Us'])
})

test('landing section order', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('h1').first()).toBeVisible()
  const heads = ['Brands we deal in', 'From listing to your garage', 'Buy a bike that has been checked', 'One place for the whole deal']
  const ys: number[] = []
  for (const name of heads) {
    const box = await page.getByRole('heading', { name, exact: true }).boundingBox()
    expect(box, name).toBeTruthy()
    ys.push(box!.y + (await page.evaluate(() => window.scrollY)))
  }
  expect([...ys].sort((a, b) => a - b)).toEqual(ys)
})

test('footer office card', async ({ page }) => {
  await page.goto('/')
  const footer = page.getByRole('contentinfo')
  await expect(footer.getByRole('link', { name: 'sales@2rueprice.com' }).first()).toHaveAttribute('href', 'mailto:sales@2rueprice.com')
  await expect(footer.getByRole('link', { name: '+91 9177877996' }).first()).toHaveAttribute('href', 'tel:+919177877996')
  await expect(footer.getByRole('link', { name: 'Open in Google Maps' })).toHaveAttribute('target', '_blank')
})

test('services list links Spare parts to /parts', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('link', { name: /Spare parts.*Shop parts/ })).toHaveAttribute('href', '/parts')
})
