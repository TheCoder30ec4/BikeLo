import { test, expect, type Page } from '@playwright/test'

const mk = (id: number, make: string, model_name: string, year: number, price: number, created_at: string, ownership = 1) => ({
  id, make, model_name, year, km_driven: 12000, ownership, price, insurance: true, is_new: false, description: null,
  is_ad: false, image_count: 0, created_at, updated_at: null, images: [],
})

const bikes = [
  mk(1, 'Hero', 'Roadster 350', 2021, 150000, '2024-01-01T00:00:00Z'),
  mk(2, 'Yamaha', 'MT-15', 2019, 90000, '2024-03-01T00:00:00Z', 2),
  mk(3, 'Honda', 'CB350', 2023, 220000, '2024-02-01T00:00:00Z'),
]

async function mockApi(page: Page) {
  await page.route(
    (url) => url.hostname === 'api.e2e.test',
    (route) => {
      const req = route.request()
      if (!['fetch', 'xhr'].includes(req.resourceType())) return route.continue()
      if (new URL(req.url()).pathname.startsWith('/bikes')) return route.fulfill({ json: bikes })
      return route.fulfill({ status: 401, json: { detail: 'Not authenticated' } })
    },
  )
}

const titles = (page: Page) => page.locator('article').evaluateAll((els) => els.map((e) => e.textContent ?? ''))

test.beforeEach(async ({ page }) => {
  await mockApi(page)
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/buy')
  await expect(page.getByText(/Roadster 350/).first()).toBeVisible()
})

test('brand filter narrows results, chip removes it', async ({ page }) => {
  await expect(page.locator('article')).toHaveCount(3)
  await page.getByRole('button', { name: 'Yamaha', exact: true }).click()
  await expect(page.locator('article')).toHaveCount(1)
  await expect(page.locator('article').first()).toContainText('MT-15')
  await expect(page.getByTestId('result-count')).toHaveText('1 inspected bike')
  await page.getByRole('button', { name: 'Remove filter Yamaha' }).click()
  await expect(page.locator('article')).toHaveCount(3)
})

test('clear all resets every filter', async ({ page }) => {
  await page.getByRole('button', { name: 'Honda', exact: true }).click()
  await page.getByRole('button', { name: '₹1L–2L' }).click()
  await expect(page.locator('article')).toHaveCount(0)
  await page.getByRole('button', { name: 'Clear all' }).click()
  await expect(page.locator('article')).toHaveCount(3)
})

test('sort changes order', async ({ page }) => {
  const order = async () => (await titles(page)).map((t) => ['MT-15', 'CB350', 'Roadster 350'].find((m) => t.includes(m)))
  await page.getByLabel('Sort by').selectOption('price-asc')
  expect(await order()).toEqual(['MT-15', 'Roadster 350', 'CB350'])
  await page.getByLabel('Sort by').selectOption('price-desc')
  expect(await order()).toEqual(['CB350', 'Roadster 350', 'MT-15'])
  await page.getByLabel('Sort by').selectOption('year-desc')
  expect(await order()).toEqual(['CB350', 'Roadster 350', 'MT-15'])
  await page.getByLabel('Sort by').selectOption('newest')
  expect(await order()).toEqual(['MT-15', 'CB350', 'Roadster 350'])
})

test('mobile sheet shows live count and closes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: /^Filters/ }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Yamaha', exact: true }).click()
  await expect(dialog.getByRole('button', { name: 'Show 1 bike' })).toBeVisible()
  await dialog.getByRole('button', { name: 'Show 1 bike' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.locator('article')).toHaveCount(1)
})
