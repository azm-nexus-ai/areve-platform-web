import { readFile } from "node:fs/promises"
import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test.skip(process.env.AREVE_E2E_REVIEW !== "local", "Requires the isolated local review stack")

test("newly enabled destination supports international billing and a complete review order", async ({ page, playwright }, info) => {
  test.setTimeout(90_000)
  const parse = (text: string) => Object.fromEntries(text.split("\n").filter(line => line.includes("=")).map(line => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1)]))
  const env = parse(await readFile("../areve-platform-api/.env.review", "utf8"))
  expect(env.AREVE_REVIEW_MODE).toBe("local")
  expect(env.MEDUSA_BACKEND_URL).toBe("http://127.0.0.1:59010")
  const login = await playwright.request.newContext({ baseURL: env.MEDUSA_BACKEND_URL })
  const authenticated = await login.post("/auth/user/emailpass", { data: { email: "owner@areve.test", password: env.AREVE_REVIEW_ADMIN_PASSWORD } })
  expect(authenticated.ok()).toBe(true)
  const admin = await playwright.request.newContext({ baseURL: env.MEDUSA_BACKEND_URL, extraHTTPHeaders: { authorization: `Bearer ${(await authenticated.json()).token}` } })
  await login.dispose()
  const get = async (path: string) => { const response = await admin.get(path); expect(response.ok(), await response.text()).toBe(true); return response.json() }
  const post = async (path: string, data: unknown) => { const response = await admin.post(path, { data }); expect(response.ok(), await response.text()).toBe(true); return response.json() }
  const store = (await get("/admin/stores?fields=id,metadata")).stores[0]
  const saveCoverage = async (value: unknown) => {
    const path = `/admin/areve/stores/${store.id}/settings/delivery-coverage`
    const current = await get(path)
    return post(path, { value, expected_revision: current.revision })
  }
  const region = (await get("/admin/regions?fields=id,*countries")).regions.find((item: any) => item.countries.some((country: any) => country.iso_2 === "ng"))
  const options = (await get("/admin/shipping-options?fields=id,type.code,service_zone.id,service_zone.fulfillment_set_id,service_zone.geo_zones.*")).shipping_options
  const zone = options.find((option: any) => option.type.code === "lagos-mainland").service_zone
  const zonePath = `/admin/fulfillment-sets/${zone.fulfillment_set_id}/service-zones/${zone.id}`
  const originalGeo = zone.geo_zones.map((geo: any) => ({ id: geo.id, type: geo.type, country_code: geo.country_code, ...(geo.province_code ? { province_code: geo.province_code } : {}), ...(geo.city ? { city: geo.city } : {}), ...(geo.postal_expression ? { postal_expression: geo.postal_expression } : {}) }))
  const countries = region.countries.map((country: any) => country.iso_2)
  // Warm the market cache before enabling the destination. All rates, stock and
  // payments below are isolated review fixtures, not a real courier/EUR claim.
  await page.goto("/ng")
  try {
    await post(`/admin/regions/${region.id}`, { countries: Array.from(new Set([...countries, "de"])) })
    await post(zonePath, { geo_zones: [...originalGeo, { type: "country", country_code: "de" }] })
    await saveCoverage({ version: 2, review_only: true, zones: [{ code: "lagos-mainland", name: "Synthetic global standard", countries: ["de"], provinces: [], areas: [], postal_prefixes: [], excluded_postal_prefixes: ["999"], postal_code_required: true, priority: 0 }] })
    await page.goto("/de/products/review-arc-bowl")
    await expect(page).toHaveURL(/\/de\/products\/review-arc-bowl$/)
    const add = page.getByTestId("add-product-button").first()
    await expect(add).toBeEnabled(); await add.click()
    await expect.poll(async () => (await page.context().cookies()).some(cookie => cookie.name === "_medusa_cart_id" && cookie.value)).toBe(true)
    await expect(add).toBeEnabled()
    await page.goto("/de/checkout")
    await page.getByTestId("shipping-country-select").selectOption("de")
    const fields = { "shipping-first-name-input": "Global", "shipping-last-name-input": "Review", "shipping-address-input": "1 Fictional Street", "shipping-city-input": "Berlin", "shipping-postal-code-input": "10115", "shipping-email-input": `global-${Date.now()}-${info.project.name}@areve.test`, "shipping-phone-input": "+493000000000" }
    for (const [id, value] of Object.entries(fields)) await page.getByTestId(id).fill(value)
    await expect(page.getByTestId("shipping-province-input")).not.toHaveAttribute("required")
    await expect(page.getByTestId("shipping-area-input")).not.toHaveAttribute("required")
    await expect(page.getByTestId("shipping-postal-code-input")).toHaveAttribute("required")
    await page.getByTestId("billing-address-checkbox").uncheck()
    const billing = { "billing-first-name-input": "Global", "billing-last-name-input": "Buyer", "billing-address-input": "2 Fictional Street", "billing-city-input": "London", "billing-postal-input": "SW1A 1AA" }
    for (const [id, value] of Object.entries(billing)) await page.getByTestId(id).fill(value)
    const billingCountry = page.getByTestId("billing-country-select")
    await expect(billingCountry.locator("option")).toHaveCount(251)
    await billingCountry.selectOption("gb")
    const accessibility = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()
    expect(accessibility.violations.map(v => ({ id: v.id, targets: v.nodes.map(n => n.target) }))).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await page.getByTestId("submit-address-button").click()
    await expect(page).toHaveURL(/\/de\/checkout\?step=delivery$/)
    await expect(page.getByTestId("shipping-address-summary")).toContainText("10115, Berlin")
    await expect(page.getByTestId("billing-address-summary")).toContainText("GB")
    await page.getByTestId("delivery-option-radio").click()
    await page.getByTestId("submit-delivery-option-button").click()
    await expect(page).toHaveURL(/step=payment/)
    await page.getByRole("radio", { name: "Simulated payment — review only" }).click()
    await page.getByTestId("submit-payment-button").click()
    await expect(page).toHaveURL(/step=review/)
    await page.getByRole("button", { name: "Place review order", exact: true }).click()
    await expect(page).toHaveURL(/\/de\/order\/order_[^/]+\/confirmed$/, { timeout: 30_000 })
    await expect(page.getByRole("heading", { name: "Your order is confirmed." })).toBeVisible()
    const orderId = new URL(page.url()).pathname.split("/")[3]
    const persisted = (await get(`/admin/orders/${orderId}?fields=id,*shipping_address,*billing_address`)).order
    expect(persisted.shipping_address).toMatchObject({ country_code: "de", postal_code: "10115", province: "", address_2: "" })
    expect(persisted.billing_address).toMatchObject({ country_code: "gb", postal_code: "SW1A 1AA", city: "London" })
    await page.screenshot({ path: `../brand-review/global-checkout-${info.project.name}.png`, fullPage: true })
  } finally {
    try { await saveCoverage(store.metadata?.areve_delivery_coverage ?? null) }
    finally {
      try { await post(zonePath, { geo_zones: originalGeo }); await post(`/admin/regions/${region.id}`, { countries }) }
      finally { await admin.dispose() }
    }
  }
})
