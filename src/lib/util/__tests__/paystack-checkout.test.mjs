import { test } from "node:test"
import assert from "node:assert/strict"
import { paystackCheckout } from "../paystack-checkout.ts"

const url = "https://checkout.paystack.com/fixture"
const reference = "arv_test"
const session = {
  status: "pending", provider_id: "pp_paystack_paystack", currency_code: "ngn", amount: 48500, id: "payses_test",
  data: {
    paystackTxRef: reference, paystackTxAuthorizationUrl: url, session_id: "payses_test",
    areveExpectedAmount: 4850000, areveExpectedCurrency: "NGN", areveCountryCode: "ng", areveCartId: "cart_test",
  },
}
const cart = (...sessions) => ({
  id: "cart_test", total: 48500, currency_code: "ngn", shipping_address: { country_code: "ng" },
  payment_collection: { payment_sessions: sessions },
})
const changed = data => ({ ...session, data: { ...session.data, ...data } })

test("Paystack uses only the one active matching session even after an earlier cancellation", () => {
  const old = { ...changed({ paystackTxRef: "old", paystackTxAuthorizationUrl: url + "-old" }), status: "canceled" }
  assert.deepEqual(paystackCheckout(cart(old, session)), { reference, url })
  for (const data of [cart(), cart(old), cart(session, session), cart(changed({ session_id: "other" })),
    cart(changed({ areveCartId: "other" })), cart({ ...session, provider_id: "pp_system_default" }),
    { ...cart(session), currency_code: "eur" }, { ...cart(session), shipping_address: { country_code: "de" } }]) {
    assert.deepEqual(paystackCheckout(data), { reference: null, url: null })
  }
})

test("Paystack offers a status check without a payment link on inconsistent or already paid attempts", () => {
  for (const data of [cart(changed({ areveExpectedAmount: 48500 })), cart(changed({ areveExpectedCurrency: "EUR" })),
    cart(changed({ areveCountryCode: "de" })), cart({ ...session, amount: 45000 }),
    cart({ ...session, currency_code: "eur" }), { ...cart(session), total: 45000 },
    ...["authorized", "captured", "requires_more"].map(status => cart({ ...session, status }))]) {
    assert.deepEqual(paystackCheckout(data), { reference, url: null })
  }
})

test("a redirect must use Paystack checkout over HTTPS", () => {
  for (const link of [undefined, "", "https://checkout.paystack.com/", "https://checkout.paystack.com.test/pay",
    "http://checkout.paystack.com/pay", "https://u@checkout.paystack.com/pay", "https://checkout.paystack.com:1234/pay"]) {
    assert.equal(paystackCheckout(cart(changed({ paystackTxAuthorizationUrl: link }))).url, null)
  }
})
