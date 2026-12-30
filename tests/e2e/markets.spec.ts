import { expect, test } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"

test.skip(process.env.AREVE_E2E_REVIEW !== "local", "Isolated two-market fixtures only")

test("navigation targets do not overlap and content stays aligned from phone to wide screen", async ({ page }) => {
  test.setTimeout(90000)
  for (const country of ["ng", "de"]) {
    await page.goto("/" + country)
    await page.evaluate(() => document.fonts.ready)
    for (const width of [320, 359, 360, 375, 390, 511, 512, 768, 820, 1024, 1180, 1440, 1708, 1920, 2560, 3425, 3440, 3840]) {
      await page.setViewportSize({ width, height: width === 768 ? 1024 : 820 })
      const geometry = await page.evaluate(() => {
        const logo = document.querySelector<HTMLElement>('[data-testid="nav-store-link"]')!
        const left = logo.previousElementSibling!
        const menu = left.querySelector('[data-testid="nav-menu-button"]')!.getBoundingClientRect()
        // Headless UI may append a hidden placeholder until hydration finishes.
        const search = left.querySelector('button[aria-label="Search"], button[aria-label="Suche"]')!.getBoundingClientRect()
        const cart = document.querySelector('[data-testid="nav-cart-link"]')!.getBoundingClientRect()
        const mark = logo.getBoundingClientRect()
        const title = document.querySelector("main h1")!.getBoundingClientRect()
        return {
          overlap: menu.right > search.left || search.right > mark.left || mark.right > cart.left,
          smallestTarget: Math.min(...[menu, search, mark, cart].flatMap(rect => [rect.width, rect.height])),
          center: Math.abs((mark.left + mark.right) / 2 - document.documentElement.clientWidth / 2),
          gutter: Math.abs(title.left - menu.left),
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        }
      })
      expect(geometry, country + " at " + width).toMatchObject({ overlap: false, overflow: 0 })
      expect(geometry.smallestTarget, "navigation touch targets at " + width).toBeGreaterThanOrEqual(44)
      expect(geometry.gutter, "matching edges at " + width).toBeLessThan(1)
      expect(geometry.center, "centred logo at " + width).toBeLessThan(1)
    }
  }
})

test("phone catalogue controls remain legible without zooming or horizontal scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  for (const path of ["/ng", "/ng/store", "/de/store"]) {
    await page.goto(path)
    const sizes = await page.locator("main select:visible, main input[type=search]:visible").evaluateAll(
      controls => controls.map(control => parseFloat(getComputedStyle(control).fontSize))
    )
    expect(sizes.length, path).toBeGreaterThan(0)
    expect(Math.min(...sizes), path).toBeGreaterThanOrEqual(16)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBe(true)
  }
})

test("the gift study and its controls stay on the page grid on ultrawide displays", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  for (const route of ["/de", "/ng", "/de/world", "/ng/world"]) {
    await page.goto(route)
    const stage = page.getByTestId("gift-study")
    await stage.scrollIntoViewIfNeeded()
    await page.evaluate(() => document.fonts.ready)
    for (const width of [1440, 1920, 2560, 3425, 3440, 3840]) {
      await page.setViewportSize({ width, height: 1440 })
      const geometry = await stage.evaluate(el => {
        const figure = el.closest("figure")!
        const media = figure.getBoundingClientRect()
        const text = figure.previousElementSibling!.querySelector("h1, h2")!.getBoundingClientRect()
        const menu = document.querySelector('[data-testid="nav-menu-button"]')!.getBoundingClientRect()
        const cart = document.querySelector('[data-testid="nav-cart-link"]')!.getBoundingClientRect()
        const buttons = Array.from(figure.querySelectorAll("button"), b => b.getBoundingClientRect())
        const center = document.documentElement.clientWidth / 2
        return {
          leftEdge: Math.abs(text.left - menu.left),
          rightEdge: Math.abs(media.right - cart.right),
          center: Math.abs(media.left - center),
          controlsInside: buttons.every(b => b.left >= center && b.right <= cart.right),
          width: media.width,
        }
      })
      const label = route + " at " + width
      expect(geometry.leftEdge, label).toBeLessThan(1)
      expect(geometry.rightEdge, label).toBeLessThan(1)
      expect(geometry.center, label).toBeLessThan(1)
      expect(geometry.controlsInside, label).toBe(true)
      expect(geometry.width, label).toBeLessThanOrEqual(672)
    }
  }
})

test("a Stripe callback outside the sandbox drops all return parameters without creating a checkout", async ({ request }) => {
  const response = await request.get("/de/checkout/stripe/callback?payment_intent=pi_fixture&payment_intent_client_secret=fixture&redirect_status=succeeded", { maxRedirects: 0 })
  expect(response.status()).toBe(303)
  expect(response.headers().location).toBe("/de/cart")
  expect(response.headers()["cache-control"]).toContain("no-store")
  expect(response.headers()["referrer-policy"]).toBe("no-referrer")
  expect(response.headers()["set-cookie"] ?? "").not.toContain("_medusa_cart_id")
})

test("German language switch preserves the page and isolates the other market", async ({ page }) => {
  await page.goto("/de/store?q=Geschenkbox")
  await expect(page.getByTestId("products-list").locator('a[href="/de/products/sample-gift-box"]').first()).toBeVisible()
  await expect(page.getByTestId("store-page-title")).toContainText("Geschenkbox")
  await page.goto("/de/store?q=Arc")
  await expect(page.locator("html")).toHaveAttribute("lang", "de")
  await expect(page.getByTestId("store-page-title")).toContainText("Suchergebnisse")
  await expect(page).toHaveTitle(/Alle Produkte/)
  await expect(page.getByTestId("products-list")).toHaveCount(1)
  await expect(page.getByTestId("products-list")).toContainText("€")
  await expect(page.getByText(/Lagos/)).toHaveCount(0)
  await page.getByTestId("nav-menu-button").click()
  await page.getByLabel("Sprache").selectOption("en")
  await expect(page.locator("html")).toHaveAttribute("lang", "en")
  await expect(page.getByTestId("store-page-title")).toContainText("Search results")
  await expect(page).toHaveTitle(/Store/)
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await expect(page.getByRole("status").filter({ hasText: "Showing" })).toBeVisible()
  await expect(page).toHaveURL(/\/de\/store\?q=Arc$/)
  await expect(page.getByTestId("products-list")).toHaveCount(1)
  await expect(page.getByTestId("products-list")).toContainText("€")
  await page.reload()
  await expect(page.locator("html")).toHaveAttribute("lang", "en")
  await page.goto("/ng/store")
  await page.getByTestId("nav-menu-button").click()
  await expect(page.getByRole("dialog").locator("select")).toHaveCount(1)
  await page.getByLabel("Shipping to").selectOption("de")
  await expect(page).toHaveURL(/\/de\/store$/)
  await expect(page.locator("html")).toHaveAttribute("lang", "en")
})

test("live search, saved gifts and an enlarged product image work without a mouse", async ({ page }) => {
  await page.goto("/de/store")
  await page.getByRole("button", { name: "Suche", exact: true }).first().click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("Produkte suchen").fill("Servierschale")
  await expect(dialog.getByText("Arc Serving Bowl")).toBeVisible()
  await dialog.getByLabel("Produkte suchen").fill("Linen")
  await dialog.getByLabel("Produkte suchen").fill("Serving Bowl")
  await expect(dialog.getByText("Arc Serving Bowl")).toBeVisible()
  await expect(dialog.getByText(/Linen/)).toHaveCount(0)
  await page.keyboard.press("Escape")
  const save = page.getByRole("button", { name: /Merken · Arc Serving Bowl/ })
  await save.press("Enter")
  await expect(save).toHaveAttribute("aria-pressed", "true")
  await page.reload()
  const panel = page.locator("details").filter({ hasText: "Geschenkfinder" })
  await panel.locator("summary").click()
  await panel.getByLabel("Nur gemerkte Artikel").check()
  await panel.getByLabel(/Höchstpreis/).fill("32,94")
  await panel.getByRole("button", { name: "Geschenke finden" }).click()
  await expect(panel).toContainText("Keine verfügbaren Artikel")
  await panel.getByLabel(/Höchstpreis/).fill("32,95")
  await panel.getByRole("button", { name: "Geschenke finden" }).click()
  await panel.getByRole("link", { name: /Arc Serving Bowl/ }).click()
  const enlarge = page.getByRole("button", { name: "Bild vergrößern" })
  await enlarge.press("Enter")
  await expect(dialog).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(enlarge).toBeFocused()
  await page.goto("/ng/store")
  await expect(page.locator("summary").filter({ hasText: "Gift finder" })).toContainText("Saved (0)")
})

test("German basket reflows at 320px with accessible cart controls", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto("/de/store")
  await page.getByTestId("quick-add").filter({ hasText: "Arc Serving Bowl" }).click()
  await expect(page.getByText("Hinzugefügt", { exact: true })).toBeVisible()
  await page.goto("/de/cart")
  await expect(page.getByRole("heading", { name: "Dein Warenkorb" })).toBeVisible()
  const card = page.getByRole("figure", { name: "Vorschau der Grußkarte" })
  await expect(card.getByRole("status")).toContainText("Keine Nachricht hinzugefügt")
  const flip = card.getByRole("button", { name: "Karte wenden", exact: true })
  await flip.click()
  await expect(flip).toHaveAttribute("aria-pressed", "true")
  const quantity = page.getByRole("combobox", { name: "Menge für Arc Serving Bowl" })
  const remove = page.getByRole("button", { name: "Arc Serving Bowl aus dem Warenkorb entfernen" })
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 820 })
    for (const control of [quantity, remove]) {
      const box = (await control.boundingBox())!
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
    }
    const gap = await quantity.evaluate((el: HTMLSelectElement) => {
      const styles = getComputedStyle(el)
      const context = document.createElement("canvas").getContext("2d")!
      context.font = styles.fontSize + " " + styles.fontFamily
      const end = el.getBoundingClientRect().left + parseFloat(styles.paddingLeft) + context.measureText("99").width
      return el.nextElementSibling!.getBoundingClientRect().left - end
    })
    expect(gap).toBeGreaterThanOrEqual(6)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0)
    expect(await page.locator(".cart-items").evaluate(item => item.scrollWidth - item.clientWidth)).toBeLessThan(2)
  }
  await page.getByTestId("product-unit-price").hover()
  const audit = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()
  expect(audit.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }))).toEqual([])
  await quantity.selectOption("2")
  await expect(quantity).toBeEnabled()
  await expect(page.getByTestId("product-price")).toContainText("65,90")
  await page.reload()
  await expect(quantity).toHaveValue("2")
  await remove.click()
  await expect(page.getByTestId("product-row")).toHaveCount(0)
})
