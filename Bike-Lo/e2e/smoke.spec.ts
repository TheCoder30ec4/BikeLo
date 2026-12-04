import { test, expect, type Page } from '@playwright/test'

const SHOTS = 'e2e/screenshots'

const bikes = [
  { id: 1, make: 'Hero', model_name: 'Roadster 350', year: 2021, km_driven: 12000, ownership: 1, price: 150000, insurance: true, is_new: false, description: null, is_ad: false, image_count: 0, created_at: '2024-01-01T00:00:00Z', updated_at: null, images: [] },
  { id: 2, make: 'Yamaha', model_name: 'MT-15', year: 2022, km_driven: 8000, ownership: 1, price: 160000, insurance: true, is_new: false, description: null, is_ad: false, image_count: 0, created_at: '2024-01-02T00:00:00Z', updated_at: null, images: [] },
]

// Mock API calls only (fetch/xhr), never page or asset requests.
async function mockApi(page: Page) {
  await page.route(
    (url) => url.hostname === 'api.e2e.test',
    (route) => {
      const req = route.request()
      if (!['fetch', 'xhr'].includes(req.resourceType())) return route.continue()
      const u = new URL(req.url())
      if (u.pathname.startsWith('/bikes')) {
        const one = u.pathname.match(/^\/bikes\/(\d+)/)
        return route.fulfill({ json: one ? bikes.find((b) => b.id === +one[1]) ?? bikes[0] : bikes })
      }
      return route.fulfill({ status: 401, json: { detail: 'Not authenticated' } })
    },
  )
}

test.beforeEach(async ({ page }) => {
  await mockApi(page)
})

test('brand: title and no theme toggle', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/2TruePrice/)
  await expect(page.getByRole('button', { name: /theme|dark mode|light mode/i })).toHaveCount(0)
})

test('home: headline and bike svg parts', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('h1').first()).toBeVisible()
  await expect(page.locator('svg [data-part]').first()).toBeAttached()
  expect(await page.locator('svg [data-part]').count()).toBeGreaterThanOrEqual(25)
})

for (const width of [1024, 1280, 1366, 1440]) {
  test(`hero layout @${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    const h1 = page.locator('.hero-section h1')
    // front wheel is the rightmost part; the svg box itself may extend past the viewport via whitespace
    const svg = page.locator('.hero-section [data-part="front-wheel"]')
    await expect(svg).toBeAttached()
    await page.waitForTimeout(1200)
    const [hb, sb] = [await h1.boundingBox(), await svg.boundingBox()]
    expect(hb && sb).toBeTruthy()
    expect(sb!.x).toBeGreaterThanOrEqual(0)
    expect(sb!.x + sb!.width).toBeLessThanOrEqual(width)
    expect(sb!.y).toBeGreaterThanOrEqual(0)
    const apart = sb!.x >= hb!.x + hb!.width || hb!.x >= sb!.x + sb!.width || sb!.y >= hb!.y + hb!.height || hb!.y >= sb!.y + sb!.height
    expect(apart, `svg ${JSON.stringify(sb)} overlaps h1 ${JSON.stringify(hb)}`).toBe(true)
  })
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })
  test('final frame, no part at opacity 0', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('svg [data-part]').first()).toBeAttached()
    const hidden = await page.$$eval('svg [data-part]', (els) =>
      els
        .map((e) => [e.getAttribute('data-part'), getComputedStyle(e).opacity] as const)
        // blueprint layer and exhaust puffs fade out by design in the final frame
        .filter(([p, o]) => o === '0' && !['blueprint-grid', 'dimension-lines', 'exhaust-puffs'].includes(p ?? '')),
    )
    expect(hidden).toEqual([])
  })
})

test('buy lists mocked bikes', async ({ page }) => {
  await page.goto('/buy')
  await expect(page.getByText(/Roadster 350/).first()).toBeVisible()
  await expect(page.getByText(/MT-15/).first()).toBeVisible()
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${SHOTS}/buy.png`, fullPage: true })
})

test('login and signup render', async ({ page }) => {
  await page.goto('/login')
  await expect(page.locator('input[type="password"]').first()).toBeVisible()
  await page.screenshot({ path: `${SHOTS}/login.png`, fullPage: true })
  await page.goto('/signup')
  await expect(page.locator('input[type="password"]').first()).toBeVisible()
})

test('unknown route shows 404', async ({ page }) => {
  await page.goto('/no-such-page')
  await expect(page.getByRole('heading', { name: 'Wrong turn' })).toBeVisible()
  await expect(page).toHaveTitle(/2TruePrice/)
})

test('screenshots: home desktop and mobile', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.waitForTimeout(8000)
  await page.screenshot({ path: `${SHOTS}/home-desktop-1440x900.png` })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.reload()
  await page.waitForTimeout(8000)
  await page.screenshot({ path: `${SHOTS}/home-mobile-390x844.png` })
})

test('screenshots: hero timeline', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const t0 = Date.now()
  await page.goto('/')
  for (const s of [0.5, 2, 4, 7]) {
    await page.waitForTimeout(Math.max(0, s * 1000 - (Date.now() - t0)))
    await page.screenshot({ path: `${SHOTS}/hero-${s}s.png` })
  }
})
