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

test('footer: legal lines, instagram, actions', async ({ page }) => {
  await page.goto('/about')
  const footer = page.getByRole('contentinfo')
  await expect(footer.getByText('© 2024 BIKEZLO MOTORRAD INDIA LLP.')).toBeVisible()
  await expect(footer.getByText('All rights reserved.')).toBeVisible()
  await expect(footer.getByText('CIN: U74999HR2019PTC077781')).toBeVisible()
  const ig = footer.getByRole('link', { name: '2rueprice.com on Instagram' })
  await expect(ig).toHaveAttribute('href', 'https://www.instagram.com/2rueprice.official/')
  await expect(ig).toHaveAttribute('target', '_blank')
  await expect(ig).toHaveAttribute('rel', 'noopener noreferrer')
  await expect(footer.getByRole('link', { name: 'Get Instant Quotes' })).toHaveAttribute('href', '/sell')
  await expect(footer.getByRole('link', { name: 'Browse Bikes' })).toHaveAttribute('href', '/buy')
  await expect(footer.getByText('2rueprice.com Hub, Kapra (ECIL), Hyderabad')).toBeVisible()
  await expect(footer.getByText(/SSV|GearUp/)).toHaveCount(0)
  await expect(footer.getByText('Yellareddyguda Road, Arun Nagar, Kapra')).toBeVisible()
  await page.setViewportSize({ width: 1440, height: 900 })
  await footer.scrollIntoViewIfNeeded()
  await page.screenshot({ path: 'e2e/screenshots/footer-1440.png' })
})

const pages = [
  { link: 'Privacy policy', url: /\/privacy$/, h1: 'Privacy Policy' },
  { link: 'Terms & conditions', url: /\/terms$/, h1: 'Terms & Conditions' },
  { link: 'Account deletion', url: /\/account-deletion$/, h1: 'Account Deletion Policy' },
]
for (const p of pages) {
  test(`footer link: ${p.link}`, async ({ page }) => {
    await page.goto('/about')
    await page.getByRole('contentinfo').getByRole('link', { name: p.link, exact: true }).click()
    await expect(page).toHaveURL(p.url)
    await expect(page.getByRole('heading', { level: 1, name: p.h1 })).toBeVisible()
  })
}

test('account deletion: Go to Profile targets danger zone', async ({ page }) => {
  await page.goto('/account-deletion')
  await expect(page.getByRole('link', { name: 'Go to Profile' })).toHaveAttribute('href', '/profile#danger-zone')
})

test('footer: how buying works scrolls to the landing section', async ({ page }) => {
  await page.goto('/about')
  await page.getByRole('contentinfo').getByRole('link', { name: 'How buying works' }).click()
  await expect(page).toHaveURL(/\/#how-it-works$/)
  await expect(page.locator('#how-it-works')).toBeInViewport()
})
