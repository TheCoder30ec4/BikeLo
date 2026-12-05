import { test, expect, type Page } from '@playwright/test'

const ID = '7a1d2e3f-4b5c-4d6e-8f90-a1b2c3d4e5f6'
const ID2 = '9c8b7a65-4321-4fed-bcba-0987654321ab'
const IMG = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30" fill="#ccc"/></svg>')
const mk = (id: string, name: string, brand: string, price: number, condition: string, created_at: string) => ({
  id, name, brand, compatible_models: 'Splendor, Passion', price, condition, description: 'Genuine part, fits most 100cc models.',
  is_available: true, image_count: 1, created_at, updated_at: null, images: [{ id: 1, url: IMG, created_at }],
})
const parts = [
  mk(ID, 'Brake pad set', 'Bosch', 450, 'New', '2024-01-01T00:00:00Z'),
  mk(ID2, 'Chain sprocket kit', 'TVS', 2400, 'Used', '2024-02-01T00:00:00Z'),
]

async function mockApi(page: Page, role: 'admin' | 'user' | null) {
  await page.route(
    (url) => url.hostname === 'api.e2e.test',
    (route) => {
      const req = route.request()
      if (!['fetch', 'xhr'].includes(req.resourceType())) return route.continue()
      const { pathname } = new URL(req.url())
      if (pathname === `/spare-parts/${ID}`) return route.fulfill({ json: parts[0] })
      if (pathname.startsWith('/spare-parts')) return route.fulfill({ json: parts })
      if (pathname === '/leads/capture') {
        const body = req.postDataJSON()
        expect(body.part_id).toBe(ID)
        expect(body.bike_id).toBeUndefined()
        return route.fulfill({ status: 202, json: { message: 'Enquiry received. Check your email.' } })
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

test('catalog lists parts and a brand filter narrows them', async ({ page }) => {
  await mockApi(page, null)
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/parts')
  await expect(page.locator('article')).toHaveCount(2)
  await page.getByRole('button', { name: 'TVS', exact: true }).click()
  await expect(page.locator('article')).toHaveCount(1)
  await expect(page.locator('article').first()).toContainText('Chain sprocket kit')
  await page.getByRole('button', { name: 'Remove filter TVS' }).click()
  await expect(page.locator('article')).toHaveCount(2)
  await page.getByRole('link', { name: 'Brake pad set' }).click()
  await expect(page).toHaveURL(new RegExp(`/parts/${ID}$`))
})

test('detail: enquire closes the dialog and shows a toast', async ({ page }) => {
  await mockApi(page, 'user')
  await page.goto(`/parts/${ID}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Brake pad set')
  await expect(page.locator('footer')).toHaveCount(0)
  await page.getByRole('button', { name: 'Enquire' }).click()
  await page.getByRole('button', { name: 'Send request' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByText('Enquiry received. Check your email.')).toBeVisible()
})

test('detail: admin sees Edit with the replace-images note, user does not', async ({ page }) => {
  await mockApi(page, 'admin')
  await page.goto(`/parts/${ID}`)
  await page.getByRole('button', { name: 'Edit' }).click()
  await expect(page.getByRole('dialog').getByLabel('Name')).toHaveValue('Brake pad set')
  await expect(page.getByText(/replaces all 1 current/)).toBeVisible()
})

test('detail: plain users never see Edit or Delete', async ({ page }) => {
  await mockApi(page, 'user')
  await page.goto(`/parts/${ID}`)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Edit' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Delete' })).toHaveCount(0)
})
