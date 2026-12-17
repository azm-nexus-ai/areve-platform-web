import type { HttpTypes } from "@medusajs/types"
import { stripeProvider } from "./stripe-sandbox"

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

// These amounts are a signed-webhook projection in EUR cents. Show a failed
// attempt as history, never as an additional balance or a request to pay.
export function refundProgress(order: Receipt) {
  const collection = order.payment_collections?.[0]
  if (order.currency_code !== "eur" || order.payment_collections?.length !== 1 ||
      collection?.currency_code !== "eur" || collection.payments?.length !== 1 ||
      collection.payments[0].provider_id !== stripeProvider) return null
  const snapshot = collection.metadata?.areve_stripe_refunds as Record<string, unknown> | undefined
  if (!snapshot) return null
  const { succeeded, pending, failed } = snapshot
  const valid = (value: unknown): value is number =>
    typeof value === "number" && Number.isSafeInteger(value) && value >= 0
  const captured = minorUnits(collection.captured_amount)
  if (!valid(succeeded) || !valid(pending) || !valid(failed) || !captured ||
      succeeded !== minorUnits(collection.refunded_amount) || succeeded + pending > captured ||
      succeeded === captured || (!pending && !failed)) return null
  return { pending: pending / 100, failed: failed > 0 }
}
