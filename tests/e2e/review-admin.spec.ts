import { readFile } from "node:fs/promises"
import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test.skip(process.env.AREVE_E2E_REVIEW !== "local", "Requires the isolated local review stack")

test("Owner session survives navigation and saved coverage survives a reload", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Staff console verification uses its desktop layout")
  const env = Object.fromEntries((await readFile("../areve-platform-api/.env.review", "utf8")).split("\n").filter(line => line.includes("=")).map(line => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1)]))
  expect(env.AREVE_REVIEW_MODE).toBe("local")
  expect(env.MEDUSA_BACKEND_URL).toBe("http://127.0.0.1:59010")
  await page.goto(`${env.MEDUSA_BACKEND_URL}/app/login`)
  await page.getByPlaceholder("Email", { exact: true }).fill("owner@areve.test")
  await page.getByPlaceholder("Password", { exact: true }).fill(env.AREVE_REVIEW_ADMIN_PASSWORD)
  await page.getByRole("button", { name: "Continue with Email", exact: true }).click()
  await page.waitForURL(url => !url.pathname.includes("login"))
  await page.goto(`${env.MEDUSA_BACKEND_URL}/app/settings/store`)
  await expect(page.getByRole("heading", { name: "Delivery coverage", exact: true })).toBeVisible()
  const saved = (await (await page.request.get(`${env.MEDUSA_BACKEND_URL}/admin/stores?fields=id,metadata`)).json()).stores[0]
  try {
    const mainland = page.getByRole("group", { name: "Lagos Mainland", exact: true })
    await mainland.getByText("Regional conditions and postal exclusions", { exact: true }).click()
    await expect(mainland.getByLabel("Areas / districts", { exact: true })).toHaveValue("Ikeja\nYaba")
    await expect(mainland.getByLabel("Approved destination countries")).toHaveValues(["ng"])
    await expect(page.getByRole("checkbox", { name: /Test coverage only/ })).toBeChecked()
    const accessibility = await new AxeBuilder({ page }).include('[data-testid="delivery-coverage-widget"]').withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()
    expect(accessibility.violations.map(v => ({ id: v.id, targets: v.nodes.map(n => n.target) }))).toEqual([])
    await page.getByRole("button", { name: "Save coverage", exact: true }).click()
    await expect(page.getByText("Coverage saved. New quotes and checkout use the approved destinations immediately.")).toBeVisible()
    await page.reload()
    await mainland.getByText("Regional conditions and postal exclusions", { exact: true }).click()
    await expect(mainland.getByLabel("Areas / districts", { exact: true })).toHaveValue("Ikeja\nYaba")
    const updated = (await (await page.request.get(`${env.MEDUSA_BACKEND_URL}/admin/stores/${saved.id}?fields=metadata`)).json()).store
    expect(updated.metadata.areve_delivery_coverage.version).toBe(2)
    await page.screenshot({ path: "../brand-review/delivery-admin.png", fullPage: true })
  } finally {
    const restored = await page.request.post(`${env.MEDUSA_BACKEND_URL}/admin/stores/${saved.id}`, { data: { metadata: saved.metadata } })
    expect(restored.ok()).toBe(true)
  }
})
