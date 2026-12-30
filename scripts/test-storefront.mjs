// Exercise a disposable CI build with a loopback-only catalogue. No cloud credentials.
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { once } from "node:events"
import { createServer } from "node:http"
import { setTimeout as wait } from "node:timers/promises"
import { verifyStore } from "./verify-store.mjs"

const key = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
assert.ok(/^pk_ci_local_(store|de|ng)$/.test(key ?? "") && process.env.AREVE_ENVIRONMENT === "staging",
  "Run this test only after a disposable CI build with the local fixture key")
const markets = ["ng", "de"]
const regions = markets.map(code => ({
  id: "reg_market_" + code, currency_code: code === "de" ? "eur" : "ngn",
  countries: [{ iso_2: code, display_name: code === "de" ? "Germany" : "Nigeria" }],
  metadata: code === "ng" ? {} : { areve_sales_channel_id: "sc_market_de" },
}))
async function listen(server) {
  server.listen(0, "127.0.0.1")
  await once(server, "listening")
  return server.address().port
}

async function check(country) {
  const other = country === "ng" ? "de" : "ng"
  const channel = "sc_market_" + country
  const region = regions.find(r => r.countries[0].iso_2 === country)
  const title = "Atelier " + country.toUpperCase()
  const endpoints = {
    "/store/regions": { regions },
    "/store/areve/config": { config: {
      country_code: country, currency_code: region.currency_code, sales_channel_id: channel,
      checkout_available: false, account_registration_available: false,
    } },
    "/store/areve/delivery": { coverage: null },
    "/store/collections": { collections: [{ id: "pcol_1", handle: "atelier", title }], count: 1 },
    "/store/product-categories": { product_categories: [], count: 0 },
    "/store/products": { products: [], count: 0 },
  }
  const identity = new Set()
  const bad = []
  const queries = []
  let outage = false
  let coldStart = false
  const api = createServer((req, res) => {
    const { pathname, searchParams } = new URL(req.url, "http://127.0.0.1")
    if (outage && pathname === "/store/regions") {
      res.writeHead(503).end()
      return
    }
    const privateRequest = pathname === "/store/customers/me" || pathname === "/store/carts/cart_" + country
    const record = privateRequest ? { cart: null, customer: null } : endpoints[pathname]
    if (privateRequest) {
      if (req.headers.authorization !== "Bearer fixture-" + country) bad.push("wrong market session")
      identity.add(pathname)
    }
    if (req.method !== "GET" || !record || req.headers["x-publishable-api-key"] !== key) {
      bad.push(pathname)
      res.writeHead(400).end()
      return
    }
    if (pathname === "/store/products" && searchParams.has("region_id")) {
      queries.push([searchParams.get("region_id"), req.headers["x-medusa-locale"]])
    }
    const respond = () => res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(record))
    if (coldStart && pathname === "/store/regions") {
      // Reproduce the measured six-second staging startup without waking a hosted service.
      coldStart = false
      setTimeout(respond, 6100)
    } else {
      respond()
    }
  })
  let child
  try {
    const backendPort = await listen(api)
    const reservation = createServer()
    const port = await listen(reservation)
    const base = "http://127.0.0.1:" + port
    const env = {
      ...process.env, AREVE_MARKET: country, AREVE_SALES_CHANNEL_ID: channel,
      NEXT_PUBLIC_BASE_URL: base, MEDUSA_BACKEND_URL: "http://127.0.0.1:" + backendPort,
      NEXT_TELEMETRY_DISABLED: "1", LAWDE_API_KEY: "", LAWDE_APP_ID: "",
    }
    await new Promise(resolve => reservation.close(resolve))
    await verifyStore(env)
    child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)],
      { env, stdio: ["ignore", "ignore", "inherit"] })
    const get = (path, init = {}) => fetch(base + path, { redirect: "manual", signal: AbortSignal.timeout(10000), ...init })
    for (let attempt = 0; attempt < 100; attempt++) {
      if (child.exitCode !== null) throw Error("Next exited before the smoke test")
      const ready = await get("/favicon.ico", { method: "HEAD" }).catch(() => null)
      if (ready) break
      await wait(100)
    }
    const spoof = { "x-vercel-ip-country": other, "x-areve-country": other, "x-areve-channel": "sc_market_" + other,
      "x-areve-public-key": "pk_ci_local_spoof" }
    outage = true
    const down = await get("/" + country + "/checkout?reference=fixture-reference", { headers: { ...spoof, accept: "text/html" } })
    assert.equal(down.status, 503)
    assert.equal(down.headers.get("content-language"), country === "de" ? "de" : "en")
    const warning = await down.text()
    assert.ok(warning.includes(country === "de" ? "nicht erneut" : "do not pay again"))
    assert.ok(!warning.includes("fixture-reference"))
    outage = false
    coldStart = true
    const root = await get("/", { headers: spoof })
    assert.equal(coldStart, false)
    assert.equal(root.status, 307, country + " root redirect after a cold start")
    assert.equal(new URL(root.headers.get("location"), base).pathname, "/" + country)
    for (const [path, method] of [["/" + other + "/store", "GET"], ["/" + other + "/cart", "POST"],
      ["/cart", "POST"], ["/" + country + "/checkout/" + (country === "ng" ? "stripe" : "paystack") + "/callback", "GET"]]) {
      const result = await get(path, { method, headers: spoof })
      assert.equal(result.status, 404, method + " " + path)
      assert.equal(result.headers.get("location"), null)
    }
    for (const lang of country === "de" ? ["de", "en"] : ["en"]) {
      const headers = { ...spoof, cookie: "_areve_language_de=" + (country === "ng" ? "de" : lang) }
      const page = await get("/" + country + "/collections/atelier", { headers })
      assert.equal(page.status, 200, country + " collection")
      const html = await page.text()
      assert.ok(html.includes('<html lang="' + lang + '"') && html.includes(title), country + " rendered collection and language")
      assert.ok(!html.includes("Atelier " + other.toUpperCase()) && !html.includes('id="__next_error__"'), "Unexpected collection or runtime error")
    }
    assert.ok(queries.length && queries.every(([id]) => id === region.id), country + " product queries use this region")
    if (country === "de") assert.deepEqual(new Set(queries.map(([, locale]) => locale)), new Set(["de", "en"]))
    // Even on a shared review origin each request must select only its own
    // cart and sign-in cookie. These values never leave the loopback API.
    const demoCookies = "_medusa_cart_id=cart_ng; _medusa_cart_id_de=cart_de; " +
      "_medusa_jwt=fixture-ng; _medusa_jwt_de=fixture-de"
    const basket = await get("/" + country + "/cart", { headers: { ...spoof, cookie: demoCookies } })
    assert.equal(basket.status, 200)
    assert.ok(!(await basket.text()).includes('id="__next_error__"'))
    assert.deepEqual(identity, new Set(["/store/customers/me", "/store/carts/cart_" + country]))
    assert.deepEqual(bad, [])
    console.log(country.toUpperCase() + " passed routing, provider, catalogue, session, cart and locale checks")
  } finally {
    if (child && child.exitCode === null && !child.signalCode) {
      const exit = once(child, "exit")
      const timer = setTimeout(() => child.kill("SIGKILL"), 4000)
      child.kill("SIGTERM")
      await exit
      clearTimeout(timer)
    }
    api.close()
    api.closeAllConnections()
  }
}
for (const market of markets) {
  if (key === "pk_ci_local_store" || key === "pk_ci_local_" + market) await check(market)
}
