import { test } from "node:test"
import assert from "node:assert/strict"
import { orderStatus } from "../order-status.ts"

test("packing, dispatch, delivery and payment remain separate", () => {
  const packed = orderStatus({ fulfillment_status: "fulfilled", payment_status: "captured" })
  assert.equal(packed.delivery.en, "Packed, awaiting dispatch")
  assert.equal(packed.payment.de, "Zahlung eingegangen")
  assert.equal(packed.dispatched, false)
  for (const stage of ["partially_shipped", "shipped", "partially_delivered"]) {
    assert.equal(orderStatus({ fulfillment_status: stage }).dispatched, true)
  }
  const done = orderStatus({ fulfillment_status: "delivered" })
  assert.equal(done.delivery.de, "Zugestellt")
  assert.equal(done.dispatched, false)
})

test("cancellation supersedes shipment without implying a refund", () => {
  for (const stage of ["not_fulfilled", "shipped", "canceled"]) {
    const status = orderStatus({ status: "canceled", fulfillment_status: stage, payment_status: "captured" })
    assert.equal(status.delivery.en, "Order cancelled")
    assert.equal(status.payment.en, "Payment received")
    assert.equal(status.dispatched, false)
  }
  assert.equal(orderStatus({ payment_status: "refunded" }).payment.en, "Fully refunded")
  assert.equal(orderStatus({ fulfillment_status: "canceled" }).cancelled, false)
})

test("missing and unfamiliar values never advertise successful payment or delivery", () => {
  for (const value of [undefined, "unknown", "toString"]) {
    const status = orderStatus({ fulfillment_status: value, payment_status: value })
    assert.equal(status.delivery.en, "Status unavailable")
    assert.equal(status.payment.en, "Status unavailable")
    assert.equal(status.dispatched, false)
  }
})
