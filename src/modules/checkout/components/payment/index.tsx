"use client"

import { paymentSteps, stripeProvider } from "@lib/util/stripe-sandbox"
import { useText } from "@lib/language"
import { Copy } from "@lib/language"
import { RadioGroup } from "@headlessui/react"
import { paymentInfoMap as paymentProviders, isPaystack } from "@lib/constants"
import { initiatePaymentSession } from "@lib/data/cart"
import { CheckCircleSolid, CreditCard } from "@medusajs/icons"
import { Button, Container, Heading, Text, clx } from "@medusajs/ui"
import ErrorMessage from "@modules/checkout/components/error-message"
import PaymentContainer from "@modules/checkout/components/payment-container"
import Divider from "@modules/common/components/divider"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useCallback, useEffect, useState, useTransition } from "react"

const Payment = ({
  cart,
  availablePaymentMethods,
}: {
  cart: any
  availablePaymentMethods: any[]
}) => {
  const activeSession = cart.payment_collection?.payment_sessions?.find(
    (paymentSession: any) => paymentSteps.includes(paymentSession.status)
  )

  const t = useText()
  const paymentInfoMap = {
    ...paymentProviders,
    [stripeProvider]: { ...paymentProviders[stripeProvider], title: t("Test card (Stripe)", "Testkarte (Stripe)") },
    pp_system_default: { ...paymentProviders.pp_system_default, title: t("Simulated payment — review only", "Simulierte Zahlung im Testbetrieb") },
  } as typeof paymentProviders
  const [initializing, setInitializing] = useState(false)
  const [navigating, startTransition] = useTransition()
  const isLoading = initializing || navigating
  const [error, setError] = useState<string | null>(null)
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(
    activeSession?.provider_id ?? ""
  )

  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const isOpen = searchParams.get("step") === "payment"

  const setPaymentMethod = (method: string) => {
    setError(null)
    setSelectedPaymentMethod(method)
  }

  const paidByGiftcard =
    cart?.gift_cards && cart?.gift_cards?.length > 0 && cart?.total === 0

  const paymentReady =
    (activeSession && cart?.shipping_methods.length !== 0) || paidByGiftcard

  const createQueryString = useCallback(
    (name: string, value: string) => {
      const params = new URLSearchParams(searchParams)
      params.set(name, value)

      return params.toString()
    },
    [searchParams]
  )

  const handleEdit = () => {
    router.push(pathname + "?" + createQueryString("step", "payment"), {
      scroll: false,
    })
  }

  const handleSubmit = async () => {
    if (isLoading) return
    setInitializing(true)
    try {
      const checkActiveSession =
        activeSession?.provider_id === selectedPaymentMethod

      if (!checkActiveSession) {
        await initiatePaymentSession({ id: cart.id }, { provider_id: selectedPaymentMethod })
      }

      startTransition(() => {
        router.push(pathname + "?" + createQueryString("step", "review"), { scroll: false })
      })
    } catch {
      setError(t("Payment setup could not be confirmed. Refresh this page to check your basket before trying again.", "Die Zahlung konnte nicht vorbereitet werden. Lade diese Seite neu und prüfe deinen Warenkorb, bevor du es erneut versuchst."))
    } finally {
      setInitializing(false)
    }
  }

  useEffect(() => {
    setError(null)
  }, [isOpen])

  return (
    <div className="bg-semantic-surface-canvas">
      <div className="flex flex-row items-center justify-between mb-6">
        <Heading
          level="h2"
          className={clx(
            "flex flex-row text-3xl-regular gap-x-2 items-baseline",
            {
              "opacity-50 pointer-events-none select-none":
                !isOpen && !paymentReady,
            }
          )}
        >
          <Copy en="Payment" de="Zahlung" />
          {!isOpen && paymentReady && <CheckCircleSolid />}
        </Heading>
        {!isOpen && paymentReady && (
          <Text>
            <button
              onClick={handleEdit}
              className="text-areve-walnut hover:text-areve-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              data-testid="edit-payment-button"
            >
              <Copy en="Edit" de="Ändern" />
            </button>
          </Text>
        )}
      </div>
      <div>
        <div className={isOpen ? "block" : "hidden"}>
          {!paidByGiftcard && availablePaymentMethods?.length > 0 && (
            <>
              <RadioGroup
                aria-label={t("Payment method", "Zahlungsart")}
                disabled={isLoading}
                value={selectedPaymentMethod}
                onChange={(value: string) => setPaymentMethod(value)}
              >
                {availablePaymentMethods.map((paymentMethod) => (
                  <div key={paymentMethod.id}>
                    <PaymentContainer
                      paymentInfoMap={paymentInfoMap}
                      paymentProviderId={paymentMethod.id}
                      selectedPaymentOptionId={selectedPaymentMethod}
                    />
                  </div>
                ))}
              </RadioGroup>
            </>
          )}
          {!paidByGiftcard && !availablePaymentMethods?.length && (
            <p role="alert" className="text-sm text-semantic-text-error">
              <Copy en="Secure payment is temporarily unavailable. Please try again later or contact AREVÉ." de="Sichere Zahlung ist derzeit nicht verfügbar. Bitte versuche es später erneut oder kontaktiere AREVÉ." />
            </p>
          )}

          {paidByGiftcard && (
            <div className="flex flex-col min-w-0">
              <Text className="txt-medium-plus text-ui-fg-base mb-1">
                <Copy en="Payment method" de="Zahlungsart" />
              </Text>
              <Text
                className="txt-medium text-ui-fg-subtle"
                data-testid="payment-method-summary"
              >
                <Copy en="Gift card" de="Geschenkkarte" />
              </Text>
            </div>
          )}

          <ErrorMessage
            error={error}
            data-testid="payment-method-error-message"
          />

          <Button
            size="large"
            className="mt-6"
            onClick={handleSubmit}
            isLoading={isLoading}
            disabled={
              isLoading || (!paidByGiftcard && !availablePaymentMethods?.some(method => method.id === selectedPaymentMethod))
            }
            data-testid="submit-payment-button"
          >
            <Copy en="Continue to review" de="Weiter zur Übersicht" />
          </Button>
        </div>

        <div className={isOpen ? "hidden" : "block"}>
          {cart && paymentReady && activeSession ? (
            <div className="grid gap-5 small:grid-cols-2 w-full">
              <div className="flex flex-col min-w-0">
                <Text className="txt-medium-plus text-ui-fg-base mb-1">
                  <Copy en="Payment method" de="Zahlungsart" />
                </Text>
                <Text
                  className="txt-medium text-ui-fg-subtle"
                  data-testid="payment-method-summary"
                >
                  {paymentInfoMap[activeSession?.provider_id]?.title ||
                    activeSession?.provider_id}
                </Text>
              </div>
              <div className="flex flex-col min-w-0">
                <Text className="txt-medium-plus text-ui-fg-base mb-1">
                  <Copy en="Payment details" de="Zahlungsdetails" />
                </Text>
                <div
                  className="flex gap-2 txt-medium text-ui-fg-subtle items-center"
                  data-testid="payment-details-summary"
                >
                  <Container className="flex items-center h-7 w-fit p-2 bg-ui-button-neutral-hover">
                    {paymentInfoMap[selectedPaymentMethod]?.icon || (
                      <CreditCard />
                    )}
                  </Container>
                  <Text>
                    {isPaystack(selectedPaymentMethod)
                      ? "Pay securely on Paystack after reviewing your order."
                      : selectedPaymentMethod === stripeProvider
                      ? t("Enter your test card after reviewing your order.", "Gib deine Testkarte nach Prüfung der Bestellung ein.")
                      : t("Simulated payment. No money will be charged.", "Testzahlung. Es wird kein Geld abgebucht.")}
                  </Text>
                </div>
              </div>
            </div>
          ) : paidByGiftcard ? (
            <div className="flex flex-col min-w-0">
              <Text className="txt-medium-plus text-ui-fg-base mb-1">
                <Copy en="Payment method" de="Zahlungsart" />
              </Text>
              <Text
                className="txt-medium text-ui-fg-subtle"
                data-testid="payment-method-summary"
              >
                <Copy en="Gift card" de="Geschenkkarte" />
              </Text>
            </div>
          ) : null}
        </div>
      </div>
      <Divider className="mt-8" />
    </div>
  )
}

export default Payment
