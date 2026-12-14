import { market } from "@lib/market"
import { retrieveCart } from "@lib/data/cart"
import { retrieveCustomer } from "@lib/data/customer"
import CheckoutProgress from "@modules/checkout/components/checkout-progress"
import CheckoutForm from "@modules/checkout/templates/checkout-form"
import CheckoutSummary from "@modules/checkout/templates/checkout-summary"
import { Metadata } from "next"
import { redirect } from "next/navigation"
import { checkoutStep } from "@lib/util/checkout-step"
import { listCartShippingMethods } from "@lib/data/fulfillment"
import { getAreveConfig } from "@lib/data/areve"
import { getDeliveryCoverage } from "@lib/data/delivery"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await market()
  return { title: t("Checkout", "Kasse") }
}

export default async function Checkout({
  params, searchParams,
}: {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<{ step?: string }>
}) {
  const [{ countryCode }, query, cart] = await Promise.all([params, searchParams, retrieveCart()])
  if (!cart?.items?.length) redirect(`/${countryCode}/cart`)
  const [config, { t }] = await Promise.all([getAreveConfig(), market()])
  const existingPayment = cart.payment_collection?.payment_sessions?.some(session => session.provider_id === "pp_paystack_paystack" && !!session.data?.paystackTxRef)
  if (!config.checkout_available && (countryCode === "de" || !existingPayment)) {
    return (
      <main id="main-content" className="content-container py-16 small:py-24">
        <p className="text-xs uppercase tracking-[0.18em] text-semantic-text-accent">{t("Your AREVÉ basket", "Dein AREVÉ-Warenkorb")}</p>
        <h1 className="mt-4 font-serif text-4xl">{countryCode === "de"
          ? t("Checkout is unavailable in this preview", "Die Kasse ist in der Vorschau deaktiviert")
          : t("Checkout is temporarily paused", "Die Kasse ist vorübergehend geschlossen")}</h1>
        <p className="mt-6 max-w-xl text-base leading-7 text-semantic-text-muted">{t("Your selections are saved.", "Deine Auswahl bleibt gespeichert.")}</p>
        <LocalizedClientLink href="/cart" className="mt-8 inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">{t("Return to your basket", "Zurück zum Warenkorb")}</LocalizedClientLink>
      </main>
    )
  }
  const [shippingMethods, coverage] = await Promise.all([listCartShippingMethods(cart.id), getDeliveryCoverage()])
  const deliveryValid = cart.shipping_methods?.length === 1 && shippingMethods?.some(option => option.id === cart.shipping_methods?.[0].shipping_option_id && (option.price_type !== "flat" || Number(option.amount) === Number(cart.shipping_methods[0].amount)))
  const step = checkoutStep({ ...cart, shipping_methods: deliveryValid ? cart.shipping_methods : [] }, query.step, coverage)
  if (query.step !== step) {
    redirect(`/${countryCode}/checkout?step=${step}`)
  }

  const customer = await retrieveCustomer()
  return (
    <main id="main-content" className="content-container py-10 small:py-16">
      <h1 className="mb-6 font-serif text-4xl text-semantic-text-primary">{t("Checkout", "Kasse")}</h1>
      <CheckoutProgress />
      <div className="grid grid-cols-1 gap-10 small:grid-cols-[minmax(0,1fr)_360px] small:gap-12">
        <div>
          <CheckoutForm cart={cart} customer={customer} shippingMethods={shippingMethods} coverage={coverage} />
        </div>
        <CheckoutSummary cart={cart} />
      </div>
    </main>
  )
}
