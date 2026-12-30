import { test } from "node:test"
import assert from "node:assert/strict"
import { paymentAction, previewStripeKey, stripeCheckout, stripeProvider, stripeResponseAction } from "../stripe-sandbox.ts"

const key = "pk_test_" + "a".repeat(24)
const metadata = { session_id: "payses_example", areve_cart_id: "cart_example", areve_market: "de" }
const data = { amount: 2985, currency: "eur", id: "pi_example", client_secret: "pi_example_secret_fixture", metadata, livemode: false }
const session = { id: metadata.session_id, provider_id: stripeProvider, amount: 29.85, currency_code: "eur", status: "pending", data }
const cart = { id: metadata.areve_cart_id, total: 29.85, currency_code: "eur", shipping_address: { country_code: "de" },
  payment_collection: { payment_sessions: [session] } }

test("only a German preview may consume a Stripe test publishable key", () => {
  assert.equal(previewStripeKey(key, "preview", "de"), key)
  for (const [value, environment, country] of [[key, "production", "de"], [key, "preview", "ng"],
    [key.replace("test", "live"), "preview", "de"], [key.replace("pk_", "sk_"), "preview", "de"], [null, "preview", "de"]]) {
    assert.equal(previewStripeKey(value, environment, country), undefined)
  }
})

test("only the exact active test intent can mount the card form", () => {
  assert.equal(stripeCheckout(cart, key).cents, 2985)
  assert.equal(stripeCheckout(cart), null)
  for (const change of [{ total: 29.84 }, { currency_code: "ngn" }, { id: "cart_other" },
    { shipping_address: { country_code: "ng" } }, { payment_collection: { payment_sessions: [session, session] } }]) {
    assert.equal(stripeCheckout({ ...cart, ...change }, key), null)
  }
  for (const change of [{ livemode: true }, { id: "pi_other" }, { amount: 2984 }, { currency: "usd" },
    { metadata: { ...metadata, session_id: "payses_other" } }, { client_secret: "other" }]) {
    const payment_collection = { payment_sessions: [{ ...session, data: { ...data, ...change } }] }
    assert.equal(stripeCheckout({ ...cart, payment_collection }, key), null)
  }
})

test("authentication resumes, uncertain and paid intents never start another payment", () => {
  assert.equal(paymentAction("requires_action"), "authenticate")
  assert.equal(paymentAction("requires_payment_method"), "pay")
  assert.equal(paymentAction("succeeded"), "complete")
  for (const status of ["processing", "canceled", "requires_capture", undefined]) {
    assert.equal(paymentAction(status), "check")
  }
})

test("failed 3DS requires a fresh intent before another payment attempt", () => {
  const act = result => stripeResponseAction(result, data.id, data.amount)
  for (const type of ["invalid_request_error", "card_error"]) {
    assert.equal(act({ error: { type, code: "payment_intent_authentication_failure" } }), "reload")
  }
  assert.equal(act({ error: { type: "validation_error" } }), "correct")
  assert.equal(act({ error: { type: "card_error", code: "card_declined" } }), "correct")
  assert.equal(act({ error: { type: "api_connection_error" } }), "unavailable")
  assert.equal(act({ setupIntent: {} }), "unavailable")
  for (const [status, action] of [["requires_payment_method", "pay"], ["requires_action", "authenticate"],
    ["processing", "check"], ["succeeded", "complete"]]) {
    const paymentIntent = { ...data, status }
    assert.equal(act({ paymentIntent }), action)
    for (const change of [{ id: "pi_elsewhere" }, { livemode: true }, { amount: 1 }, { currency: "ngn" }]) {
      assert.equal(act({ paymentIntent: { ...paymentIntent, ...change } }), "unavailable")
    }
  }
})
