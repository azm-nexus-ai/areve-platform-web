import { test } from "node:test"
import assert from "node:assert/strict"
import { refundSummary } from "../refund-summary.ts"

const collection = { id: "pay_col_a", currency_code: "eur", captured_amount: 29.85, refunded_amount: 10 }
const order = { currency_code: "eur", payment_status: "partially_refunded", payment_collections: [collection] }

test("credits reduce order totals without reducing the refund twice", () => {
  assert.deepEqual(refundSummary({ ...order, total: 19.85, credit_line_total: 10 }), { refunded: 10, net: 19.85 })
  assert.deepEqual(refundSummary({ ...order, total: 0, payment_status: "refunded",
    payment_collections: [{ ...collection, refunded_amount: 29.85 }] }), { refunded: 29.85, net: 0 })
  assert.equal(refundSummary({ ...order, payment_status: "captured", credit_line_total: 10 }), null)
})

test("refunds aggregate across unique collections in minor units", () => {
  const split = [{ ...collection, captured_amount: 0.1, refunded_amount: 0.1 },
    { ...collection, id: "pay_col_b", captured_amount: 0.2, refunded_amount: 0.1 }]
  assert.deepEqual(refundSummary({ ...order, payment_collections: split }), { refunded: 0.2, net: 0.1 })
  assert.deepEqual(refundSummary({ ...order, currency_code: "ngn",
    payment_collections: [{ ...collection, currency_code: "ngn" }] }), { refunded: 10, net: 19.85 })
})

test("no misleading amounts for incomplete, duplicated or contradictory payment data", () => {
  for (const change of [{ currency_code: "ngn" }, { captured_amount: undefined }, { refunded_amount: 0 },
    { refunded_amount: 0.005 }, { refunded_amount: -1 }, { refunded_amount: 30 }, { captured_amount: Infinity }]) {
    assert.equal(refundSummary({ ...order, payment_collections: [{ ...collection, ...change }] }), null)
  }
  assert.equal(refundSummary({ ...order, payment_collections: [collection, collection] }), null)
  assert.equal(refundSummary({ ...order, payment_collections: [] }), null)
  assert.equal(refundSummary({ ...order, payment_status: "refunded" }), null)
})
