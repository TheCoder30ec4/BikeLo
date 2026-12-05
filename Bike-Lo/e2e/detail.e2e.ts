import { test, expect, type Page } from '@playwright/test'

const ID = '3f2b8c1e-5d4a-4b7e-9a10-2c6d8e0f1a23'
const IMG = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30" fill="#ccc"/></svg>')
const bike = {
  id: ID, make: 'Hero', model_name: 'Roadster 350', year: 2021, km_driven: 12000, ownership: 1, price: 150000, insurance: true,
  is_new: false, description: 'Single owner, full service history, new tyres fitted last month.', is_ad: false, image_count: 2,
  created_at: '2024-01-01T00:00:00Z', updated_at: null,
  images: [{ id: 11, url: IMG, created_at: '2024-01-01T00:00:00Z' }, { id: 12, url: IMG + '#2', created_at: '2024-01-01T00:00:00Z' }],
}

async function mockApi(page: Page, role: 'admin' | 'user' | null) {
  await page.route(
    (url) => url.hostname === 'api.e2e.test',
    (route) => {
      const req = route.request()
      if (!['fetch', 'xhr'].includes(req.resourceType())) return route.continue()
      const { pathname } = new URL(req.url())
      if (pathname === `/bikes/${ID}`) return route.fulfill({ json: bike })
      if (pathname.startsWith('/bikes')) return route.fulfill({ json: [bike] })
      if (pathname === '/leads/capture') {
        expect(req.postDataJSON().bike_id).toBe(ID)
        return route.fulfill({ status: 202, json: { message: 'Request received. Check your email.' } })
      }
      if (pathname.endsWith('/me') && role) {
        return route.fulfill({ json: { id: 1, name: 'Asha', email: 'a@b.co', phone: '9999999999', role, status: 'active' } })
      }
      return route.fulfill({ status: 401, json: { detail: 'Not authenticated' } })
    },
  )
  if (role) {
    await page.addInitScript(() => {
      localStorage.setItem('2trueprice_access_token', 't')
      localStorage.setItem('2trueprice_refresh_token', 'r')
    })
  }
}

test('detail: description sits below the gallery, fits one viewport, no footer', async ({ page }) => {
  await mockApi(page, null)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`/buy/${ID}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Hero Roadster 350/)
  const [g, d] = [await page.getByTestId('gallery').locator('img').first().boundingBox(), await page.getByTestId('description').boundingBox()]
  expect(g && d).toBeTruthy()
  expect(d!.y).toBeGreaterThanOrEqual(g!.y + g!.height)
  await expect(page.locator('footer')).toHaveCount(0)
  const overflow = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)
  expect(overflow).toBeLessThanOrEqual(0)
  await page.screenshot({ path: 'e2e/screenshots/detail.png' })
})

test('detail: footer still on /buy', async ({ page }) => {
  await mockApi(page, null)
  await page.goto('/buy')
  await expect(page.locator('footer')).toHaveCount(1)
})

test('detail: guests and users never see Edit', async ({ page }) => {
  await mockApi(page, 'user')
  await page.goto(`/buy/${ID}`)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Edit' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Delete' })).toHaveCount(0)
})

test('detail: admin sees Edit and the sheet with image manager', async ({ page }) => {
  await mockApi(page, 'admin')
  await page.goto(`/buy/${ID}`)
  await page.getByRole('button', { name: 'Edit' }).click()
  await expect(page.getByRole('dialog').getByLabel('Make')).toHaveValue('Hero')
  await expect(page.getByText('Cover', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Delete photo 1' })).toBeEnabled()
})

test('detail: booking closes the dialog and shows a toast', async ({ page }) => {
  await mockApi(page, 'user')
  await page.goto(`/buy/${ID}`)
  await page.getByRole('button', { name: 'Book this bike' }).click()
  await page.getByRole('button', { name: 'Send request' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByText('Request received. Check your email.')).toBeVisible()
})
