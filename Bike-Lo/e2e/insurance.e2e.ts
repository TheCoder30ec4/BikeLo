import { test, expect, type Page } from '@playwright/test'

async function mockApi(page: Page, signedIn: boolean) {
  await page.route(
    (url) => url.hostname === 'api.e2e.test',
    (route) => {
      const req = route.request()
      if (!['fetch', 'xhr'].includes(req.resourceType())) return route.continue()
      const { pathname } = new URL(req.url())
      if (pathname.startsWith('/bikes')) return route.fulfill({ json: [] })
      if (pathname.endsWith('/me') && signedIn) {
        return route.fulfill({ json: { id: 1, name: 'Asha', email: 'a@b.co', phone: '9999999999', role: 'user', status: 'active' } })
      }
      return route.fulfill({ status: 401, json: { detail: 'Not authenticated' } })
    },
  )
  if (signedIn) {
    await page.addInitScript(() => {
      localStorage.setItem('2trueprice_access_token', 't')
      localStorage.setItem('2trueprice_refresh_token', 'r')
    })
  }
}

test('landing Get insured CTA goes to /insurance, signed out shows login gate', async ({ page }) => {
  await mockApi(page, false)
  await page.goto('/')
  await page.getByRole('link', { name: /Insurance.*Get insured/ }).click()
  await expect(page).toHaveURL(/\/insurance$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Get insured' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Log in to request a quote' })).toHaveAttribute('href', '/login')
})

test('signed in sees the form and fields switch with new/used', async ({ page }) => {
  await mockApi(page, true)
  await page.goto('/insurance')
  const form = page.getByRole('form', { name: 'Insurance quote request' })
  await expect(form).toBeVisible()
  await expect(form.getByLabel('Registration number')).toBeVisible()
  await form.getByRole('button', { name: 'New bike' }).click()
  await expect(form.getByLabel(/Ex-showroom/)).toBeVisible()
  await expect(form.getByLabel('Registration number')).toHaveCount(0)
})

test('footer Bike insurance link works', async ({ page }) => {
  await mockApi(page, false)
  await page.goto('/about')
  await page.getByRole('contentinfo').getByRole('link', { name: 'Bike insurance' }).click()
  await expect(page).toHaveURL(/\/insurance$/)
})
