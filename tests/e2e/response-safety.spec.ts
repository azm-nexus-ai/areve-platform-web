import { expect, test } from "@playwright/test"

test("staging responses protect sensitive routes and stay out of search indexes", async ({ request }) => {
  for (const path of ["/ng/store", "/ng/cart", "/ng/reset-password"]) {
    const response = await request.get(path)
    expect(response.status()).toBe(200)
    const headers = response.headers()
    expect(headers["x-content-type-options"]).toBe("nosniff")
    expect(headers["x-frame-options"]).toBe("DENY")
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'")
    expect(headers["referrer-policy"]).toBe("no-referrer")
    expect(headers["x-robots-tag"]).toContain("noindex")
    expect(headers["x-powered-by"]).toBeUndefined()
  }
  const robots = await request.get("/robots.txt", { maxRedirects: 0 })
  expect(robots.status()).toBe(200)
  expect(robots.headers()["content-type"]).toContain("text/plain")
  expect(await robots.text()).toContain("Disallow: /")
})

test("product metadata shares the visible copy and canonical URL across variants within one market", async ({ page }) => {
  for (const country of ["ng", "de"]) {
    const path = `/${country}/products/sample-reed-diffuser`
    await page.goto(path + "?utm_source=fixture&v_id=sample")
    const copy = (await page.getByTestId("product-description").innerText()).replace(/\s+/g, " ").trim()
    const description = await page.locator('meta[name="description"]').getAttribute("content")
    expect(description?.length).toBeGreaterThan(0)
    expect(copy.startsWith(description!.replace(/…$/, ""))).toBe(true)
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", description!)
    const canonical = new URL((await page.locator('link[rel="canonical"]').getAttribute("href"))!)
    expect(canonical.pathname).toBe(path)
    expect(canonical.search).toBe("")
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", canonical.href)
  }
})
