import { getAreveConfig } from "@lib/data/areve"
import { Copy } from "@lib/language"
import { listCartShippingMethods } from "@lib/data/fulfillment"
import { listCartPaymentMethods } from "@lib/data/payment"
import { HttpTypes } from "@medusajs/types"
import Addresses from "@modules/checkout/components/addresses"
import Payment from "@modules/checkout/components/payment"
import Review from "@modules/checkout/components/review"
import Shipping from "@modules/checkout/components/shipping"
import type { DeliveryCoverage } from "@lib/util/delivery-coverage"

export default async function CheckoutForm({
  cart,
  customer,
  shippingMethods,
  coverage,
}: {
  cart: HttpTypes.StoreCart | null
  customer: HttpTypes.StoreCustomer | null
  shippingMethods: Awaited<ReturnType<typeof listCartShippingMethods>>
  coverage: DeliveryCoverage | null
}) {
  if (!cart) {
    return null
  }

  const [paymentMethods, config] = await Promise.all([listCartPaymentMethods(cart.region?.id ?? ""), getAreveConfig()])

  if (!paymentMethods) {
    return <p role="alert" className="text-sm text-semantic-text-error"><Copy en="Checkout options are temporarily unavailable. Please try again later." de="Die Kasse ist gerade nicht verfügbar. Bitte versuche es später noch einmal." /></p>
  }

  return (
    <div className="w-full grid grid-cols-1 gap-y-8">
      {config.stripe_sandbox_key && (
        <p role="note" className="border border-semantic-border-subtle bg-semantic-surface-muted p-4 text-sm leading-6">
          <Copy en="Stripe sandbox. Use fictional details, a test card and an address like shop@areve.test. No money or goods will be sent."
            de="Stripe-Testbetrieb. Verwende erfundene Daten, eine Testkarte und eine Adresse wie shop@areve.test. Es erfolgt keine Abbuchung oder Lieferung." />
        </p>
      )}
      <Addresses cart={cart} customer={customer} coverage={coverage} />

      <Shipping cart={cart} availableShippingMethods={shippingMethods} />

      <Payment cart={cart} availablePaymentMethods={paymentMethods} />

      <Review cart={cart} stripeKey={config.stripe_sandbox_key} />
    </div>
  )
}
