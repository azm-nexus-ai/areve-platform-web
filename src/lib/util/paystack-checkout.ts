import type { HttpTypes } from "@medusajs/types"
import { paymentSteps } from "./stripe-sandbox"

// The payment collection can also contain old or cancelled attempts. Never
// take a redirect or reference from a different session than the one reviewed.
export function paystackCheckout(cart: HttpTypes.StoreCart) {
  const active = cart.payment_collection?.payment_sessions?.filter(s => paymentSteps.includes(s.status))
  const session = active?.length === 1 ? active[0] : undefined
  const data = session?.data
  if (!session || session.provider_id !== "pp_paystack_paystack" || !data ||
      cart.currency_code !== "ngn" || cart.shipping_address?.country_code !== "ng" ||
      !cart.id || data.areveCartId !== cart.id || !session.id || data.session_id !== session.id ||
      typeof data.paystackTxRef !== "string" || !/^[a-zA-Z0-9._=-]{1,128}$/.test(data.paystackTxRef)) {
    return { reference: null, url: null }
  }
  const reference = data.paystackTxRef
  const kobo = Math.round(cart.total * 100)
  if (session.status !== "pending" || session.currency_code !== "ngn" ||
      session.amount !== cart.total || !Number.isSafeInteger(kobo) || kobo <= 0 ||
      Math.abs(cart.total * 100 - kobo) > 0.000001 ||
      data.areveExpectedAmount !== kobo || data.areveExpectedCurrency !== "NGN" ||
      data.areveCountryCode !== "ng" || typeof data.paystackTxAuthorizationUrl !== "string") {
    return { reference, url: null }
  }
  try {
    const url = new URL(data.paystackTxAuthorizationUrl)
    if (url.origin === "https://checkout.paystack.com" && url.protocol === "https:" &&
        !url.username && !url.password && url.pathname !== "/") {
      return { reference, url: url.href }
    }
  } catch { /* An incomplete link still permits checking the existing order. */ }
  return { reference, url: null }
}
