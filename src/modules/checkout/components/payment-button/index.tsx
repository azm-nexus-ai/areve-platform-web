"use client"

import { paymentSteps, stripeCheckout, stripeProvider } from "@lib/util/stripe-sandbox"
import StripeCard from "../stripe-card"
import { Copy } from "@lib/language"
import { isManual, isPaystack } from "@lib/constants"
import { checkPaymentOrder, placeOrder } from "@lib/data/cart"
import { HttpTypes } from "@medusajs/types"
import { Button } from "@medusajs/ui"
import { useSearchParams } from "next/navigation"
import React, { useState } from "react"
import ErrorMessage from "../error-message"

type PaymentButtonProps = {
  cart: HttpTypes.StoreCart
  stripeKey?: string
  "data-testid": string
}

const PaymentButton: React.FC<PaymentButtonProps> = ({
  cart,
  stripeKey,
  "data-testid": dataTestId,
}) => {
  const notReady =
    !cart ||
    !cart.shipping_address ||
    !cart.billing_address ||
    !cart.email ||
    (cart.shipping_methods?.length ?? 0) < 1

  const paymentSession = cart.payment_collection?.payment_sessions?.find(session => paymentSteps.includes(session.status))
  if (paymentSession?.provider_id === stripeProvider) {
    const stripe = stripeCheckout(cart, stripeKey)
    return stripe && !notReady
      ? <StripeCard key={stripe.intentId} {...stripe} />
      : <p role="alert"><Copy en="The card session is unavailable. Please check your basket and payment status." de="Die Kartenzahlung ist nicht verfügbar. Bitte prüfe Warenkorb und Zahlungsstatus." /></p>
  }

  switch (true) {
    case cart.currency_code === "ngn" && isPaystack(paymentSession?.provider_id):
      return (
        <PaystackPaymentButton
          notReady={notReady}
          cart={cart}
          data-testid={dataTestId}
        />
      )
    case (process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_AREVE_REVIEW_MODE === "local") && isManual(paymentSession?.provider_id):
      return (
        <ManualTestPaymentButton notReady={notReady} data-testid={dataTestId} />
      )
    default:
      return <Button disabled><Copy en="Select a payment method" de="Zahlungsart wählen" /></Button>
  }
}

/**
 * Paystack (redirect flow): sends the customer to Paystack's hosted page.
 * Paystack then returns them to the callback URL set in the Paystack dashboard:
 *   <storefront>/ng/checkout/paystack/callback
 * which completes the cart (the backend verifies the transaction with Paystack).
 */
const PaystackPaymentButton = ({
  cart,
  notReady,
  "data-testid": dataTestId,
}: {
  cart: HttpTypes.StoreCart
  notReady: boolean
  "data-testid"?: string
}) => {
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const searchParams = useSearchParams()
  const [hasRequestedCheck, setHasRequestedCheck] = useState(false)
  const session = cart.payment_collection?.payment_sessions?.find(s => isPaystack(s.provider_id))
  const requiresCheck = hasRequestedCheck || searchParams.has("payment") || session?.status === "authorized" || session?.status === "captured"
  const reference = typeof session?.data?.paystackTxRef === "string" ? session.data.paystackTxRef : null
  const checkOrder = async () => {
    setHasRequestedCheck(true); setSubmitting(true); setErrorMessage(null)
    try { const result = await checkPaymentOrder(); setErrorMessage(result.message) }
    catch { setErrorMessage("Order verification is temporarily unavailable. Keep your payment reference and check again before making another payment.") }
    finally { setSubmitting(false) }
  }
  const authorizationUrl = session?.data?.paystackTxAuthorizationUrl as
    | string
    | undefined

  const handlePayment = () => {
    let safeUrl: URL | null = null
    try {
      if (authorizationUrl) {
        const parsed = new URL(authorizationUrl)
        if (parsed.protocol === "https:" && parsed.hostname === "checkout.paystack.com" && !parsed.username && !parsed.password && !parsed.port) {
          safeUrl = parsed
        }
      }
    } catch {
      safeUrl = null
    }
    if (!safeUrl) {
      setErrorMessage("This payment link is unavailable. Check your order status before starting another payment.")
      return
    }
    setSubmitting(true)
    window.location.assign(safeUrl.href)
  }

  return (
    <>
      <Button
        disabled={notReady || submitting}
        isLoading={submitting}
        onClick={requiresCheck ? checkOrder : handlePayment}
        size="large"
        data-testid={dataTestId}
      >
        {requiresCheck ? "Check order status" : "Pay with Paystack"}
      </Button>
      {requiresCheck && reference && <p className="mt-3 break-all text-xs leading-5 text-semantic-text-muted"><Copy en="Payment reference:" de="Zahlungsreferenz" /> <span className="select-all font-mono">{reference}</span></p>}
      {!requiresCheck && <button type="button" onClick={checkOrder} disabled={submitting} className="mt-3 block min-h-11 text-sm underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"><Copy en="Already paid? Check order status" de="Schon bezahlt? Bestellstatus prüfen" /></button>}
      <ErrorMessage
        error={errorMessage}
        data-testid="paystack-payment-error-message"
      />
    </>
  )
}

const ManualTestPaymentButton = ({ notReady }: { notReady: boolean }) => {
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const onPaymentCompleted = async () => {
    await placeOrder()
      .catch((err) => {
        setErrorMessage(err.message)
      })
      .finally(() => {
        setSubmitting(false)
      })
  }

  const handlePayment = () => {
    setSubmitting(true)

    onPaymentCompleted()
  }

  return (
    <>
      <Button
        disabled={notReady}
        isLoading={submitting}
        onClick={handlePayment}
        size="large"
        data-testid="submit-order-button"
      >
        <Copy en="Place review order" de="Testbestellung aufgeben" />
      </Button>
      <ErrorMessage
        error={errorMessage}
        data-testid="manual-payment-error-message"
      />
    </>
  )
}

export default PaymentButton
