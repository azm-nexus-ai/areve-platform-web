import test from "node:test"
import assert from "node:assert/strict"
import { verifyMarkets } from "../../../scripts/verify-markets.mjs"

const env = {
  AREVE_ENVIRONMENT: "staging", AREVE_MARKET: "combined", MEDUSA_BACKEND_URL: "https://api.areve.test",
  NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY: "pk_nigeria",
}

function fixture() {
  const regions = [
    { id: "reg_ng", countries: [{ iso_2: "ng" }], currency_code: "ngn" },
    { id: "reg_de", countries: [{ iso_2: "de" }], currency_code: "eur", metadata: {
      areve_preview: true, areve_preview_publishable_key: "pk_germany", areve_sales_channel_id: "sc_germany",
    } },
  ]
  const market = (country_code, currency_code, sales_channel_id) => ({
    config: { country_code, currency_code, sales_channel_id, checkout_available: true },
    products: [{ variants: [{ calculated_price: { currency_code, calculated_amount: 10 }, inventory_quantity: 2 }] }],
    payment_providers: [{ id: country_code === "ng" ? "pp_paystack_paystack" : "pp_stripe_stripe" }],
    coverage: country_code === "ng" ? { version: 1, lagos_areas: [{}] } : { version: 2, zones: [{ countries: ["de"] }] },
    foreign: null,
  })
  const ng = market("ng", "ngn", "sc_nigeria")
  const de = market("de", "eur", "sc_germany")
  de.config.stripe_sandbox_key = "pk_test_example"
  const calls = []
  const request = async (url, opts) => {
    const key = opts.headers["x-publishable-api-key"]
    calls.push({ url, opts, key })
    if (url.pathname === "/ready") return Response.json({ ready: true })
    const shop = key === "pk_germany" ? de : key === "pk_nigeria" ? ng : null
    if (!shop) return new Response(null, { status: 401 })
    const country = shop === de ? "de" : "ng"
    if (url.pathname === "/store/regions") return Response.json({ regions })
    if (url.pathname === "/store/areve/config") return Response.json({ config: shop.config })
    if (url.pathname === "/store/areve/delivery") {
      const match = url.searchParams.get("country_code") === country
      return Response.json({ coverage: match ? shop.coverage : shop.foreign })
    }
    if (url.searchParams.get("region_id") !== "reg_" + country) return new Response(null, { status: 400 })
    if (url.pathname === "/store/payment-providers") return Response.json({ payment_providers: shop.payment_providers })
    if (url.pathname === "/store/products") return Response.json({
      products: shop.products.map(product => ({ handle: url.searchParams.get("handle"), ...product })),
    })
    return new Response(null, { status: 404 })
  }
  return { request, calls, ng, de, regions }
}

test("both real market paths use scoped, uncached GETs only and report no keys", async () => {
  const { request, calls } = fixture()
  const result = await verifyMarkets({ ...env, AREVE_TEST_PRODUCT_HANDLE: "test-product" }, request)
  assert.match(result, /NG\/NGN.*DE\/EUR/)
  assert.doesNotMatch(result, /pk_|sc_|reg_/)
  assert.equal(calls[0].url.pathname, "/ready")
  assert.equal(calls[0].key, undefined)
  for (const { url, opts } of calls) {
    assert.equal(url.origin, env.MEDUSA_BACKEND_URL)
    assert.equal(opts.method ?? "GET", "GET")
    assert.equal(opts.redirect, "error")
    assert.equal(opts.cache, "no-store")
    assert.ok(opts.signal instanceof AbortSignal)
    assert.equal(opts.body, undefined)
  }
  const products = calls.filter(call => call.url.pathname === "/store/products")
  assert.deepEqual(products.map(call => call.key).sort(), ["pk_germany", "pk_nigeria"])
  assert.ok(products.every(call => call.url.searchParams.get("handle") === "test-product"))
})

test("a paused Nigerian checkout does not hide a German failure", async () => {
  const { request, ng, de } = fixture()
  ng.config.checkout_available = false
  de.payment_providers = []
  await assert.rejects(verifyMarkets(env, request), /NG .*checkout unavailable\nDE .*provider mismatch/)
})

test("staging probe refuses live or pinned targets and invalid origins before any network call", async () => {
  const { request, calls } = fixture()
  for (const settings of [
    { AREVE_ENVIRONMENT: "production" }, { AREVE_ENVIRONMENT: undefined },
    { AREVE_MARKET: "ng", AREVE_SALES_CHANNEL_ID: "sc_nigeria" },
    { AREVE_TEST_PRODUCT_HANDLE: "one&other=two" }, { MEDUSA_BACKEND_URL: "https://user@api.areve.test" },
  ]) await assert.rejects(verifyMarkets({ ...env, ...settings }, request))
  assert.equal(calls.length, 0)
})

test("an outage or unsuccessful readiness probe never leaks the response", async () => {
  for (const request of [
    async () => new Response("private response", { status: 503 }),
    async () => { throw Error("private transport error") },
    async () => Response.json({ ready: false }),
    async () => new Response("private response"),
  ]) {
    await assert.rejects(verifyMarkets(env, request), error =>
      /503|not ready|Cannot reach/.test(error.message) && !/private|pk_|api\.areve/.test(error.message))
  }
})

for (const [label, change, reason] of [
  ["duplicate regions", f => f.regions.push(f.regions[1]), /unambiguous/],
  ["disabled sandbox", f => f.regions[1].metadata.areve_preview = false, /preview region/],
  ["shared keys", f => f.regions[1].metadata.areve_preview_publishable_key = "pk_nigeria", /distinct/],
  ["shared channels", f => f.ng.config.sales_channel_id = "sc_germany", /separate sales channels/],
  ["mismatched configuration", f => f.de.config.currency_code = "ngn", /de channel/],
  ["paused checkout", f => f.ng.config.checkout_available = false, /ng checkout/],
  ["payment key in wrong store", f => f.ng.config.stripe_sandbox_key = "pk_test_fixture", /ng unexpected/],
  ["empty provider list", f => f.de.payment_providers = [], /de payment/],
  ["additional provider", f => f.ng.payment_providers.push({ id: "pp_system_default" }), /ng payment/],
  ["empty coverage", f => f.ng.coverage.lagos_areas = [], /ng delivery/],
  ["merged zones", f => f.de.coverage.zones[0].countries.push("ng"), /de delivery/],
  ["foreign delivery", f => f.ng.foreign = f.de.coverage, /ng delivery/],
  ["wrong product", f => f.de.products[0].handle = "another-product", /de test product/],
  ["missing inventory", f => f.ng.products[0].variants[0].inventory_quantity = 0, /ng test product/],
  ["wrong price currency", f => f.de.products[0].variants[0].calculated_price.currency_code = "ngn", /de test product/],
]) {
  test("staging check catches " + label, async () => {
    const context = fixture()
    change(context)
    await assert.rejects(verifyMarkets(env, context.request), reason)
  })
}
