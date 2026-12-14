import { readFile } from "node:fs/promises"
import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test.skip(process.env.AREVE_E2E_REVIEW !== "local", "Requires the isolated local review stack")

test("Germany charges EUR, accepts international billing and preserves the Nigerian cart and stock", async ({ page, playwright }, info) => {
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
  const stock = async () => {
    const { products } = await get("/admin/products?handle=review-arc-bowl&fields=variants.inventory_items.inventory.location_levels.*")
    const levels = products[0].variants[0].inventory_items[0].inventory.location_levels
    return Object.fromEntries(levels.map((level: any) => [level.location_id, Number(level.stocked_quantity) - Number(level.reserved_quantity)]))
  }
  const locations = (await get("/admin/stock-locations")).stock_locations
  const warehouse = (name: string) => locations.find((location: any) => location.name === name).id
  try {
    // Repeated order tests reserve real units in the private fixture. Replenish
    // this specific synthetic SKU only when near exhaustion, before measuring.
    const { products } = await get("/admin/products?handle=review-arc-bowl&fields=variants.inventory_items.inventory_item_id")
    const id = products[0].variants[0].inventory_items[0].inventory_item_id
    const { inventory_item } = await get(`/admin/inventory-items/${id}?fields=id,sku,*location_levels`)
    expect(inventory_item.sku).toMatch(/^ARV-REV-/)
    for (const level of inventory_item.location_levels) {
      if (![warehouse("Lagos Store"), warehouse("Germany Warehouse")].includes(level.location_id)) continue
      if (Number(level.stocked_quantity) - Number(level.reserved_quantity) >= 6) continue
      const replenished = await admin.post(`/admin/inventory-items/${id}/location-levels/${level.location_id}`, {
        data: { stocked_quantity: Number(level.stocked_quantity) + 20 },
      })
      expect(replenished.ok()).toBe(true)
    }
    const before = await stock()
    await page.goto("/ng/store?q=Serving+Bowl")
    const quick = page.getByTestId("quick-add").filter({ hasText: "Arc Serving Bowl" })
    await expect(quick).toBeEnabled()
    await quick.click()
    await expect(page.getByText("Added to cart", { exact: true })).toBeVisible()
    await page.goto("/ng/cart")
    await expect(page.getByTestId("product-row")).toContainText("Arc Serving Bowl")
    await expect(page.getByTestId("product-row")).toContainText(/NGN|₦/)
    await page.goto("/de/products/review-arc-bowl")
    expect(new URL(page.url()).pathname).toBe("/de/products/review-arc-bowl")
    const add = page.getByTestId("add-product-button").first()
    await expect(add).toBeEnabled(); await add.click()
    await expect.poll(async () => (await page.context().cookies()).some(cookie => cookie.name === "_medusa_cart_id_de" && cookie.value)).toBe(true)
    await expect(add).toBeEnabled()
    await page.goto("/de/cart")
    await expect(page.getByTestId("product-row")).toContainText("32,95")
    await expect(page.getByTestId("product-row")).toContainText("€")
    const german = info.project.name === "mobile"
    if (!german) {
      await page.getByTestId("nav-menu-button").click()
      await page.getByLabel("Sprache").selectOption("en")
    }
    await expect(page.locator("html")).toHaveAttribute("lang", german ? "de" : "en")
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
    await page.getByRole("radio", { name: german ? "Simulierte Zahlung im Testbetrieb" : "Simulated payment — review only" }).click()
    await page.getByTestId("submit-payment-button").click()
    await expect(page).toHaveURL(/step=review/)
    await page.getByRole("button", { name: german ? "Testbestellung aufgeben" : "Place review order", exact: true }).click()
    await expect(page).toHaveURL(/\/de\/order\/order_[^/]+\/confirmed$/, { timeout: 30_000 })
    await expect(page.getByRole("heading", { name: german ? "Deine Bestellung ist bestätigt." : "Your order is confirmed." })).toBeVisible()
    const orderId = new URL(page.url()).pathname.split("/")[3]
    const persisted = (await get(`/admin/orders/${orderId}?fields=id,total,currency_code,*shipping_address,*billing_address`)).order
    expect(persisted.currency_code).toBe("eur")
    expect(Number(persisted.total)).toBeCloseTo(37.90)
    const after = await stock()
    expect(after[warehouse("Germany Warehouse")]).toBe(before[warehouse("Germany Warehouse")] - 1)
    expect(after[warehouse("Lagos Store")]).toBe(before[warehouse("Lagos Store")])
    expect(persisted.shipping_address).toMatchObject({ country_code: "de", postal_code: "10115", province: "", address_2: "" })
    expect(persisted.billing_address).toMatchObject({ country_code: "gb", postal_code: "SW1A 1AA", city: "London" })
    await page.screenshot({ path: `../brand-review/global-checkout-${info.project.name}.png`, fullPage: true })
    await page.goto("/ng/cart")
    await expect(page.getByTestId("product-row")).toContainText(/NGN|₦/)
    await expect(page.getByTestId("product-row")).toContainText("Arc Serving Bowl")
  } finally {
    await admin.dispose()
  }
})
