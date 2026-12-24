import { test } from "node:test"
import assert from "node:assert/strict"
import { getProductPrice } from "../get-product-price.ts"

const item = (id, amount, currency = "eur") => ({
  id,
  calculated_price: { calculated_amount: amount, original_amount: amount, currency_code: currency },
})
const product = (...variants) => ({ id: "fixture", variants })

test("a single price needs no starting-price label, even with multiple variants", () => {
  const first = item("a", 24.9)
  for (const variants of [[], [first], [first, item("b", 24.9)], [first, { id: "pending" }]]) {
    assert.equal(getProductPrice({ product: product(...variants) }).showStartingPrice, false)
  }
})

test("show the lower price as a starting price only before selection, in either market", () => {
  for (const [currency, low, high] of [["eur", 89, 109], ["ngn", 150000, 185000]]) {
    const bedding = product(item("king", high, currency), item("double", low, currency))
    const initial = getProductPrice({ product: bedding })
    assert.equal(initial.showStartingPrice, true)
    assert.equal(initial.cheapestPrice.calculated_price_number, low)
    const selection = getProductPrice({ product: bedding, variantId: "king" })
    assert.equal(selection.showStartingPrice, false)
    assert.equal(selection.variantPrice.calculated_price_number, high)
  }
})
