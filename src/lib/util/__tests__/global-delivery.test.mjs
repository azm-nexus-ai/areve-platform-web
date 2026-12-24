import { test } from "node:test"
import assert from "node:assert/strict"
import { deliveryZone, deliveryAddressRequirements, validateDeliveryCoverage, globalDeliveryCoverage, REVIEW_DELIVERY_COVERAGE } from "../delivery-coverage.ts"
import { checkoutStep } from "../checkout-step.ts"
import { WORLD_COUNTRIES } from "../world-countries.ts"

const base = { code: "global-standard", name: "Global standard", countries: ["de", "gb", "us"], provinces: [], areas: [], postal_prefixes: [], excluded_postal_prefixes: [], postal_code_required: true, priority: 0 }
const coverage = { version: 2, review_only: true, zones: [base] }

test("international addresses use explicit country rules and optional regional fields", () => {
  assert.deepEqual(validateDeliveryCoverage(coverage), [])
  assert.equal(deliveryZone({ country_code: "de", postal_code: "10115" }, coverage), "global-standard")
  assert.equal(deliveryZone({ country_code: "gb", postal_code: "SW1A 1AA" }, coverage), "global-standard")
  assert.equal(deliveryZone({ country_code: "fr", postal_code: "75001" }, coverage), null)
  assert.equal(deliveryZone({ country_code: "de", postal_code: "" }, coverage), null)
  assert.deepEqual(deliveryAddressRequirements("de", coverage), { available: true, province: false, area: false, postal_code: true })
})

test("regional overrides, ambiguity and exclusions have the same safe storefront behavior", () => {
  const special = { ...base, code: "berlin", countries: ["de"], postal_prefixes: ["10"], priority: 10 }
  const address = { country_code: "de", postal_code: "10115" }
  assert.equal(deliveryZone(address, { ...coverage, zones: [base, special] }), "berlin")
  assert.equal(deliveryZone(address, { ...coverage, zones: [base, { ...special, priority: 0 }] }), null)
  assert.equal(deliveryZone(address, { ...coverage, zones: [{ ...base, excluded_postal_prefixes: ["10"] }] }), null)
  assert.ok(validateDeliveryCoverage({ ...coverage, zones: [{ ...base, countries: ["zz"] }] }).length)
})

test("checkout can progress with a valid international address but cannot skip its postal requirement", () => {
  const cart = { email: "global@areve.test", shipping_address: { first_name: "Global", last_name: "Fixture", address_1: "1 Test Street", city: "Berlin", country_code: "de", postal_code: "10115" }, billing_address: { address_1: "1 Test Street" }, shipping_methods: [], payment_collection: { payment_sessions: [] } }
  assert.equal(checkoutStep(cart, "review", coverage), "delivery")
  assert.equal(checkoutStep({ ...cart, shipping_address: { ...cart.shipping_address, postal_code: "" } }, "review", coverage), "address")
  assert.equal(checkoutStep(cart, "review", null), "address")
})

test("country catalogue and legacy conversion preserve configured destinations", () => {
  assert.equal(new Set(WORLD_COUNTRIES.map(country => country.code)).size, WORLD_COUNTRIES.length)
  assert.ok(WORLD_COUNTRIES.some(country => country.code === "de"))
  assert.ok(WORLD_COUNTRIES.some(country => country.code === "ng"))
  const address = { country_code: "ng", province: "Lagos", address_2: "Ikeja" }
  assert.equal(deliveryZone(address, globalDeliveryCoverage(REVIEW_DELIVERY_COVERAGE)), "lagos-mainland")
})
