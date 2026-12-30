import { test } from "node:test"
import assert from "node:assert/strict"
import { catalogueLabel } from "../catalogue-label.ts"
import { translator, germanStorefront, marketLanguage, cartCookieName, marketMatchesCurrency } from "../market.ts"
import { deliveryZone } from "../delivery-coverage.ts"

test("catalogue labels preserve custom names and the English shop", () => {
  assert.equal(catalogueLabel("Home Fragrance", translator("de")), "Raumdüfte")
  assert.equal(catalogueLabel("Décor", translator("de")), "Dekoration")
  assert.equal(catalogueLabel("Home Fragrance", translator("en")), "Home Fragrance")
  assert.equal(catalogueLabel("Arewa Designs", translator("de")), "Arewa Designs")
})

test("German language choice never changes Nigeria or the legacy cart namespace", () => {
  assert.equal(marketLanguage("de"), "de")
  assert.equal(marketLanguage("de", "en"), "en")
  assert.equal(marketLanguage("ng", "de"), "en")
  assert.equal(cartCookieName("ng"), "_medusa_cart_id")
  assert.notEqual(cartCookieName("ng"), cartCookieName("de"))
  assert.throws(() => cartCookieName("de/../ng"))
  assert.equal(marketMatchesCurrency("de", "ngn"), false)
  assert.equal(marketMatchesCurrency("ng", "eur"), false)
  assert.equal(marketMatchesCurrency("de", "eur"), true)
})

test("German postcodes preserve leading zeroes, even if a generic zone does not require them", () => {
  const coverage = { version: 2, review_only: true, zones: [{ code: "de-standard", countries: ["de"], postal_code_required: false, postal_prefixes: [], excluded_postal_prefixes: [], provinces: [], areas: [], priority: 0 }] }
  for (const postal_code of ["", "1011", "101155", "ABCDE", "12 34"]) {
    assert.equal(deliveryZone({ country_code: "de", postal_code }, coverage), null)
  }
  assert.equal(deliveryZone({ country_code: "de", postal_code: "01067" }, coverage), "de-standard")
})

test("market discovery only accepts public storefront identifiers in a preview", () => {
  const old = process.env.VERCEL_ENV
  try {
    process.env.VERCEL_ENV = "preview"
    const meta = { areve_preview: true, areve_sales_channel_id: "sc_example", areve_preview_publishable_key: "pk_example" }
    assert.deepEqual(germanStorefront(meta), { key: "pk_example", channel: "sc_example" })
    assert.equal(germanStorefront({ ...meta, areve_preview_publishable_key: "invalid" }), null)
    assert.equal(germanStorefront({ ...meta, areve_sales_channel_id: "wrong" }), null)
  } finally {
    if (old) process.env.VERCEL_ENV = old
    else delete process.env.VERCEL_ENV
  }
})
