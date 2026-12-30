import { orderStatus } from "@lib/util/order-status"
import { Copy } from "@lib/language"
import { isManual, paymentInfoMap } from "@lib/constants"
import Divider from "@modules/common/components/divider"
import { convertToLocale } from "@lib/util/money"
import { HttpTypes } from "@medusajs/types"
import { hasRecordedRefund } from "@lib/util/refund-summary"
import { stripeProvider } from "@lib/util/stripe-sandbox"

export default function PaymentDetails({ order }: { order: HttpTypes.StoreOrder }) {
  const hasRefund = hasRecordedRefund(order)
  const payments = order.payment_collections?.flatMap(collection => collection.payments ?? []) ?? []
  return <section>
    <h2 className="font-serif text-3xl my-6"><Copy en="Payment" de="Zahlung" /></h2>
    <div className="space-y-5">{payments.map(payment => <div key={payment.id} className="grid gap-4 small:grid-cols-2 text-sm leading-7">
      <div><p className="font-medium"><Copy en="Payment method" de="Zahlungsart" /></p><p className="text-areve-walnut" data-testid="payment-method">{payment.provider_id === stripeProvider ? <Copy en="Test card (Stripe)" de="Testkarte (Stripe)" /> : paymentInfoMap[payment.provider_id]?.title ?? "Payment"}</p></div>
      <div>
        <p className="font-medium">
          {isManual(payment.provider_id) ? <Copy en="Review amount" de="Testbetrag" />
            : !payment.captured_at ? <Copy {...orderStatus(order).payment} />
            : hasRefund ? <Copy en="Originally paid" de="Ursprünglich gezahlt" />
            : <Copy en="Payment received" de="Zahlung eingegangen" />}
        </p>
        <p data-testid="payment-amount">{convertToLocale({ amount: payment.amount, currency_code: order.currency_code })}</p>
        <p className="text-areve-walnut">{isManual(payment.provider_id) ? <Copy en="No money has been charged." de="Es wurde kein Geld abgebucht." /> : payment.captured_at || payment.created_at ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: order.currency_code === "eur" ? "Europe/Berlin" : "Africa/Lagos" }).format(new Date((payment.captured_at ?? payment.created_at)!)) + (order.currency_code === "eur" ? " · Berlin" : " · Lagos") : ""}</p>
      </div>
    </div>)}</div>
    {!payments.length && <p className="text-sm text-areve-walnut"><Copy en="Payment status:" de="Zahlungsstatus" /> <Copy {...orderStatus(order).payment} />.</p>}
    <Divider className="mt-8" />
  </section>
}
