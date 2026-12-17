"use client"

import { checkPaymentOrder } from "@lib/data/cart"
import { useText } from "@lib/language"
import { stripeResponseAction } from "@lib/util/stripe-sandbox"
import { Button } from "@medusajs/ui"
import type { Stripe, StripeElements, StripePaymentElement } from "@stripe/stripe-js"
import { useEffect, useRef, useState } from "react"

type Props = { publishableKey: string; clientSecret: string; intentId: string; cents: number }
type Phase = "authenticate" | "loading" | "ready" | "unavailable" | "checking" | "pending" | "paying"

export default function StripeCard({ publishableKey, clientSecret, intentId, cents }: Props) {
  const t = useText()
  const locale = t("en", "de") as "en" | "de"
  const total = new Intl.NumberFormat(locale === "de" ? "de-DE" : "en-DE", {
    style: "currency", currency: "EUR",
  }).format(cents / 100)
  const resume = useRef<Stripe | null>(null)
  const host = useRef<HTMLDivElement>(null)
  const checkout = useRef<{ stripe: Stripe; elements: StripeElements } | null>(null)
  const lock = useRef(false)
  const [attempt, setAttempt] = useState({ authenticationFailed: false })
  const [phase, setPhase] = useState<Phase>("loading")
  const [complete, setComplete] = useState(false)
  const [error, setError] = useState<string>()
  const pending = phase === "pending" || phase === "checking"
  const busy = phase === "checking" || phase === "paying"

  useEffect(() => {
    let disposed = false
    let element: StripePaymentElement | undefined
    setPhase("loading")
    setComplete(false)
    setError(undefined)
    const timeout = window.setTimeout(unavailable, 20000)
    function unavailable() {
      if (disposed) return
      window.clearTimeout(timeout)
      setPhase("unavailable")
    }
    async function mount() {
      // Only a valid German review session loads Stripe.js. Card details stay
      // in Stripe's hosted iframe and are never submitted to an AREVÉ action.
      const { loadStripe } = await import("@stripe/stripe-js/pure")
      if (disposed) return
      const stripe = await loadStripe(publishableKey)
      if (!stripe || disposed) return unavailable()
      const result = await stripe.retrievePaymentIntent(clientSecret)
      if (disposed || !host.current) return
      const action = stripeResponseAction(result, intentId, cents)
      if (!result.paymentIntent || action === "unavailable") return unavailable()
      if (action === "authenticate") {
        window.clearTimeout(timeout)
        resume.current = stripe
        setPhase("authenticate")
        return
      }
      if (action !== "pay") {
        window.clearTimeout(timeout)
        setPhase("pending")
        return
      }

      if (attempt.authenticationFailed || result.paymentIntent.last_payment_error?.code === "payment_intent_authentication_failure") {
        setError(locale === "de"
          ? "Die Bankbestätigung ist fehlgeschlagen. Versuche es erneut oder verwende eine andere Testkarte."
          : "Bank verification failed. Try again or use a different test card.")
      }

      const elements = stripe.elements({
        clientSecret, locale, appearance: {
          theme: "flat",
          variables: { colorPrimary: "#594331", colorText: "#262521", colorBackground: "#fbf9f4", borderRadius: "2px" },
        },
      })
      checkout.current = { stripe, elements }
      element = elements.create("payment", {
        wallets: { applePay: "never", googlePay: "never" },
      })
      element.on("ready", () => {
        if (disposed) return
        window.clearTimeout(timeout)
        setPhase("ready")
      })
      element.on("change", event => {
        if (disposed) return
        setComplete(event.complete)
        if (!event.empty) setError(undefined)
      })
      element.on("loaderror", unavailable)
      element.mount(host.current)
    }
    mount().catch(unavailable)
    return () => {
      disposed = true
      window.clearTimeout(timeout)
      resume.current = null
      checkout.current = null
      element?.destroy()
    }
  }, [attempt, cents, clientSecret, intentId, locale, publishableKey])

  const verify = async () => {
    setPhase("checking")
    try {
      // Only the cookie-bound server action can redirect to a confirmed order.
      await checkPaymentOrder()
    } catch {
      setError(t("Order status temporarily unavailable.", "Bestellstatus vorübergehend nicht verfügbar."))
    } finally {
      lock.current = false
      setPhase("pending")
    }
  }

  const submit = async () => {
    if (busy || lock.current) return
    if (pending) {
      lock.current = true
      return verify()
    }
    const bank = phase === "authenticate" ? resume.current : null
    const current = checkout.current
    const confirm = bank
      ? () => bank.handleNextAction({ clientSecret })
      : current && complete && phase === "ready"
        ? () => current.stripe.confirmPayment({
            elements: current.elements, redirect: "if_required",
            confirmParams: { return_url: window.location.origin + "/de/checkout/stripe/callback" },
          })
        : null
    if (!confirm) return
    lock.current = true
    setPhase("paying")
    setError(undefined)
    try {
      const result = await confirm()
      const action = stripeResponseAction(result, intentId, cents)
      if (action === "complete") return await verify()
      if (action === "reload" || (bank && action === "correct")) {
        setPhase("loading")
        setAttempt({ authenticationFailed: true })
        return
      }
      if (action === "correct") {
        setError(result.error?.message || t("Check your test card.", "Bitte prüfe deine Testkarte."))
        setPhase("ready")
        return
      }
      setPhase("pending")
    } catch {
      // The bank may have approved the payment before the network failed.
      setPhase("pending")
    } finally {
      lock.current = false
    }
  }

  return (
    <section className="min-w-0 space-y-4" aria-busy={busy}>
      <h3 className="text-base font-medium">{t("Stripe test payment", "Stripe-Testzahlung")}</h3>
      <div ref={host} hidden={pending || phase === "unavailable"} />
      {phase === "loading" && <p role="status">{t("Loading secure card form…", "Sicheres Kartenformular wird geladen …")}</p>}
      {error && <p role="alert" className="text-sm text-semantic-text-error">{error}</p>}
      {pending && <p role="status" className="text-sm leading-6">
        {t("Check the existing order before paying again. You can refresh to retrieve the latest card status.",
          "Prüfe zuerst den Bestellstatus. Lade die Seite neu, um den Kartenstatus zu aktualisieren.")}
      </p>}
      {phase === "unavailable" ? (
        <>
          <p role="alert">{t("Card status unavailable. Please try loading it again.", "Kartenstatus nicht verfügbar. Bitte versuche es erneut.")}</p>
          <Button type="button" onClick={() => setAttempt({ authenticationFailed: false })}>{t("Reload", "Erneut laden")}</Button>
        </>
      ) : (
        <Button type="button" size="large" data-testid="submit-order-button" onClick={submit}
          disabled={busy || (!pending && phase !== "authenticate" && (!complete || phase !== "ready"))} isLoading={busy}>
          {pending ? t("Check order status", "Bestellstatus prüfen")
            : phase === "authenticate" ? t("Continue bank verification", "Bankbestätigung fortsetzen")
            : t("Test payment of " + total, total + " als Test zahlen")}
        </Button>
      )}
    </section>
  )
}
