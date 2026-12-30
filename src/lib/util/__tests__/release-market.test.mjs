import { test } from "node:test"
import { readFileSync } from "node:fs"
import assert from "node:assert/strict"
import { acceptsRegion, storefrontTarget } from "../../../../storefront-target.js"
import { acceptsMarketRequest, belongsToMarket, marketCookie, marketLanguage, regionMarket } from "../market.ts"
import { verifyStore } from "../../../../scripts/verify-store.mjs"

const env = country => ({
  AREVE_MARKET: country, AREVE_ENVIRONMENT: "staging", MEDUSA_BACKEND_URL: "https://api.areve.test",
  NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY: "pk_local_" + country, AREVE_SALES_CHANNEL_ID: "sc_market_" + country,
})
const region = country => ({
  countries: [{ iso_2: country }], currency_code: country === "ng" ? "ngn" : "eur",
  metadata: country === "de" ? { areve_sales_channel_id: "sc_market_de" } : {},
})

test("a main merge cannot trigger a simultaneous Vercel release", () => {
  const config = JSON.parse(readFileSync(new URL("../../../../vercel.json", import.meta.url), "utf8"))
  assert.deepEqual(config.git.deploymentEnabled, { main: false })
  assert.equal(config.buildCommand, "npm run build")
})

test("combined review stays available, live builds and invalid markets fail closed", () => {
  assert.equal(storefrontTarget({}), null)
  assert.throws(() => storefrontTarget({ AREVE_ENVIRONMENT: "prod" }))
  for (const bad of ["", "DE", "both", "us", " de", "ng/de"]) {
    assert.throws(() => storefrontTarget(env(bad)))
  }
  for (const market of ["combined", undefined]) {
    assert.throws(() => storefrontTarget({ AREVE_ENVIRONMENT: "production", AREVE_MARKET: market }))
  }
  assert.throws(() => storefrontTarget({ ...env("ng"), AREVE_SALES_CHANNEL_ID: "" }))
  assert.throws(() => storefrontTarget({ ...env("de"), NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY: "" }))
  assert.equal(acceptsMarketRequest(null, "de.areve.cc", "de"), false)
  assert.equal(acceptsMarketRequest(null, "localhost", "de"), true)
  assert.equal(marketLanguage("ng", "de"), "en")
  assert.equal(marketLanguage("de", "en"), "en")
  assert.equal(marketLanguage("de"), "de")
  for (const key of ["_medusa_jwt", "_medusa_cart_id", "_areve_receipt"]) {
    assert.notEqual(marketCookie(key, "de"), marketCookie(key, "ng"))
  }
})

for (const country of ["ng", "de"]) {
  const other = country === "ng" ? "de" : "ng"
  const setup = env(country)
  const target = storefrontTarget(setup)
  const local = region(country)
  test(country + " cannot serve the other host, path, currency, channel or sample region in production", () => {
    const host = country + ".areve.cc"
    const prod = { ...setup, AREVE_ENVIRONMENT: "production", NEXT_PUBLIC_BASE_URL: "https://" + host }
    assert.throws(() => storefrontTarget({ ...prod, NEXT_PUBLIC_BASE_URL: "https://" + other + ".areve.cc" }))
    assert.equal(acceptsRegion(storefrontTarget(prod), { ...local, metadata: { ...local.metadata, areve_preview: true } }), false)
    assert.equal(acceptsMarketRequest(target, host, ""), true)
    assert.equal(acceptsMarketRequest(target, host, other.toUpperCase()), false)
    assert.equal(acceptsMarketRequest(target, other + ".areve.cc", country), false)
    assert.deepEqual(regionMarket(local, country, target), { key: target.key, channel: target.channel })
    assert.equal(regionMarket(region(other), other, target), undefined)
    assert.equal(regionMarket({ ...local, currency_code: region(other).currency_code }, country, target), undefined)
    assert.equal(regionMarket({ ...local, metadata: { areve_sales_channel_id: env(other).AREVE_SALES_CHANNEL_ID } }, country, target), undefined)
    const cart = { sales_channel_id: target.channel, currency_code: target.currency }
    assert.equal(belongsToMarket(country, target.channel, cart), true)
    assert.equal(belongsToMarket(country, target.channel, { ...cart, sales_channel_id: "sc_wrong" }), false)
    assert.equal(belongsToMarket(country, target.channel, { ...cart, currency_code: region(other).currency_code }), false)
  })

  test(country + " release preflight rejects a valid Medusa key for a different channel", async () => {
    const config = { country_code: country, currency_code: local.currency_code, sales_channel_id: target.channel }
    const request = async () => Response.json({ regions: [local, region(other)], config, collections: [], product_categories: [], products: [] })
    await verifyStore(setup, request)
    config.sales_channel_id = env(other).AREVE_SALES_CHANNEL_ID
    await assert.rejects(verifyStore(setup, request), /not assigned/)
  })
}
