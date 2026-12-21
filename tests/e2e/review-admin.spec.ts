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
    const path = `${env.MEDUSA_BACKEND_URL}/admin/areve/stores/${saved.id}/settings/delivery-coverage`
    const current = (await page.request.get(path)).json()
    const restored = await page.request.post(path, { data: { value: saved.metadata?.areve_delivery_coverage ?? null, expected_revision: (await current).revision } })
    expect(restored.ok()).toBe(true)
  }
})

test("concurrent Owner editors retain drafts and load saved settings explicitly", async ({ page, context }, info) => {
  test.setTimeout(90_000)
  test.skip(info.project.name !== "desktop", "Two staff editor sessions are exercised on desktop")
  const env = Object.fromEntries((await readFile("../areve-platform-api/.env.review", "utf8")).split("\n").filter(line => line.includes("=")).map(line => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1)]))
  expect(env.MEDUSA_BACKEND_URL).toBe("http://127.0.0.1:59010")
  await page.goto(`${env.MEDUSA_BACKEND_URL}/app/login`)
  await page.getByPlaceholder("Email", { exact: true }).fill("owner@areve.test")
  await page.getByPlaceholder("Password", { exact: true }).fill(env.AREVE_REVIEW_ADMIN_PASSWORD)
  await page.getByRole("button", { name: "Continue with Email", exact: true }).click()
  await page.waitForURL(url => !url.pathname.includes("login"))
  const store = (await (await page.request.get(`${env.MEDUSA_BACKEND_URL}/admin/stores?fields=id,metadata`)).json()).stores[0]
  const settingPath = (setting: string) => `${env.MEDUSA_BACKEND_URL}/admin/areve/stores/${store.id}/settings/${setting}`
  const originalContent = await (await page.request.get(settingPath("storefront-content"))).json()
  const second = await context.newPage()
  const coverageA = page.getByTestId("delivery-coverage-widget"), coverageB = second.getByTestId("delivery-coverage-widget")
  const homeA = page.getByTestId("storefront-content-widget"), homeB = second.getByTestId("storefront-content-widget")
  try {
    await Promise.all([page.goto(`${env.MEDUSA_BACKEND_URL}/app/settings/store`), second.goto(`${env.MEDUSA_BACKEND_URL}/app/settings/store`)])
    await coverageA.getByLabel("Zone name", { exact: true }).first().fill("Saved by first Owner")
    await coverageB.getByLabel("Zone name", { exact: true }).first().fill("Unsaved second draft")
    await coverageA.getByRole("button", { name: "Save coverage", exact: true }).click()
    await expect(page.getByText("Coverage saved. New quotes and checkout use the approved destinations immediately.")).toBeVisible()
    await coverageB.getByRole("button", { name: "Save coverage", exact: true }).click()
    await expect(coverageB.getByRole("alert")).toContainText("changed in another session")
    await expect(coverageB.getByLabel("Zone name", { exact: true }).first()).toHaveValue("Unsaved second draft")
    await expect(coverageB.getByRole("button", { name: "Save coverage", exact: true })).toBeDisabled()

    // Saving a different field from the stale page preserves current coverage.
    await homeB.getByLabel("Headline", { exact: true }).fill("Saved seasonal collection")
    await homeB.getByRole("button", { name: "Save", exact: true }).click()
    await expect(second.getByText("Saved changes for Nigeria · English.")).toBeVisible()
    const savedCoverage = await (await page.request.get(settingPath("delivery-coverage"))).json()
    expect(savedCoverage.value.zones[0].name).toBe("Saved by first Owner")
    await homeA.getByLabel("Headline", { exact: true }).fill("Unsaved homepage draft")
    await homeA.getByRole("button", { name: "Save", exact: true }).click()
    await expect(homeA.getByRole("alert")).toContainText("changed in another session")
    await expect(homeA.getByLabel("Headline", { exact: true })).toHaveValue("Unsaved homepage draft")

    // A conflict must stay with its own edition. Each unsaved draft survives
    // switching both the delivery market and the German shop's language.
    const edition = homeA.getByLabel("Market and language")
    const headline = homeA.getByLabel("Headline", { exact: true })
    await edition.selectOption("storefront-content-de")
    await expect(homeA.getByRole("button", { name: "Save", exact: true })).toBeEnabled()
    await headline.fill("Winter in Berlin")
    await edition.selectOption("storefront-content-de-en")
    await expect(headline).not.toHaveValue("Winter in Berlin")
    await headline.fill("Winter in Germany")
    await edition.selectOption("storefront-content-de")
    await expect(headline).toHaveValue("Winter in Berlin")
    await edition.selectOption("storefront-content-de-en")
    await expect(headline).toHaveValue("Winter in Germany")
    await edition.selectOption("storefront-content")
    await expect(headline).toHaveValue("Unsaved homepage draft")
    await expect(homeA.getByRole("alert")).toContainText("changed in another session")

    await coverageB.getByRole("button", { name: "Load latest saved coverage", exact: true }).click()
    await expect(coverageB.getByLabel("Zone name", { exact: true }).first()).toHaveValue("Saved by first Owner")
    await homeA.getByRole("button", { name: "Load latest saved content", exact: true }).click()
    await expect(homeA.getByLabel("Headline", { exact: true })).toHaveValue("Saved seasonal collection")
    await expect(homeA.getByRole("button", { name: "Save", exact: true })).toBeEnabled()
    const accessibility = await new AxeBuilder({ page }).include('[data-testid="storefront-content-widget"]').include('[data-testid="delivery-coverage-widget"]').withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()
    expect(accessibility.violations.map(v => ({ id: v.id, targets: v.nodes.map(n => n.target) }))).toEqual([])
  } finally {
    for (const [setting, value] of [["delivery-coverage", store.metadata?.areve_delivery_coverage ?? null], ["storefront-content", originalContent.value]] as const) {
      // Explicit null restores the default homepage when no content was saved.
      const current = await (await page.request.get(settingPath(setting))).json()
      const restored = await page.request.post(settingPath(setting), { data: { value, expected_revision: current.revision } })
      expect(restored.ok(), await restored.text()).toBe(true)
    }
    await second.close()
  }
})
