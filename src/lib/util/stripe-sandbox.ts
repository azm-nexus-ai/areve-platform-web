import type { HttpTypes } from "@medusajs/types"
import type { PaymentIntentOrSetupIntentResult } from "@stripe/stripe-js"

export const stripeProvider = "pp_stripe_stripe"
export const paymentSteps = ["pending", "authorized", "captured", "requires_more", "pending_authorization"]

export function previewStripeKey(value: unknown, environment: string | undefined, country: string) {
  return environment === "preview" && country === "de" && typeof value === "string" &&
    /^pk_test_[a-zA-Z0-9]{16,}$/.test(value) ? value : undefined
}

export function stripeCheckout(cart: HttpTypes.StoreCart, key?: string) {
  const sessions = cart.payment_collection?.payment_sessions?.filter(s => paymentSteps.includes(s.status))
  const session = sessions?.[0]
  const intent = session?.data
  const metadata = intent?.metadata as Record<string, unknown> | undefined
  if (!key || !/^pk_test_[a-zA-Z0-9]{16,}$/.test(key) ||
      cart.shipping_address?.country_code !== "de" || cart.currency_code !== "eur" ||
      sessions?.length !== 1 || session?.provider_id !== stripeProvider || session.currency_code !== "eur" ||
      session.amount !== cart.total || !cart.total || intent?.currency !== "eur" || intent.livemode !== false ||
      intent.amount !== Math.round(cart.total * 100) || metadata?.areve_market !== "de" ||
      metadata.areve_cart_id !== cart.id || metadata.session_id !== session.id ||
      typeof intent.id !== "string" || !/^pi_[a-zA-Z0-9]+$/.test(intent.id) ||
      typeof intent.client_secret !== "string" || !intent.client_secret.startsWith(intent.id + "_secret_") ||
      !/^pi_[a-zA-Z0-9]+_secret_[a-zA-Z0-9]+$/.test(intent.client_secret)) return null

  return { publishableKey: key, intentId: intent.id, clientSecret: intent.client_secret, cents: intent.amount }
}

export function paymentAction(status?: string) {
  if (status === "succeeded") return "complete"
  if (status === "requires_action") return "authenticate"
  if (status === "requires_payment_method" || status === "requires_confirmation") return "pay"
  return "check"
}

// A failed challenge can surface as an invalid_request_error. Only a fresh
// retrieval of the same unpaid intent can reopen the card form after 3DS.
export function stripeResponseAction(result: PaymentIntentOrSetupIntentResult, intentId: string, cents: number) {
  const { paymentIntent, error } = result
  if (error?.code === "payment_intent_authentication_failure") return "reload"
  if (error?.type === "card_error" || error?.type === "validation_error") return "correct"
  if (!paymentIntent || paymentIntent.id !== intentId || paymentIntent.livemode !== false ||
      paymentIntent.currency !== "eur" || paymentIntent.amount !== cents) return "unavailable"
  return paymentAction(paymentIntent.status)
}
