import type { HttpTypes } from "@medusajs/types"

type Receipt = Pick<HttpTypes.StoreOrder, "currency_code" | "payment_collections" | "payment_status">

export function hasRecordedRefund(order: Pick<Receipt, "payment_status">) {
  return order.payment_status === "refunded" || order.payment_status === "partially_refunded"
}

function minorUnits(amount?: number) {
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount < 0) return null
  const cents = Math.round(amount * 100)
  return Number.isSafeInteger(cents) && Math.abs(amount * 100 - cents) < 0.000001 ? cents : null
}

// Order credits reduce the order total. Only the payment ledger can tell us
// how much was returned. Count each collection once, including split payments.
export function refundSummary(order: Receipt) {
  if (!hasRecordedRefund(order)) return null
  if (!["eur", "ngn"].includes(order.currency_code) || !order.payment_collections?.length) return null
  let captured = 0
  let refunded = 0
  const seen = new Set<string>()
  for (const collection of order.payment_collections) {
    if (!collection.id || seen.has(collection.id) || collection.currency_code !== order.currency_code) return null
    seen.add(collection.id)
    const paid = minorUnits(collection.captured_amount)
    const returned = minorUnits(collection.refunded_amount)
    if (paid === null || returned === null || returned > paid) return null
    captured += paid
    refunded += returned
    if (!Number.isSafeInteger(captured) || !Number.isSafeInteger(refunded)) return null
  }
  if (!refunded || (order.payment_status === "refunded") !== (captured === refunded)) return null
  return { refunded: refunded / 100, net: (captured - refunded) / 100 }
}
