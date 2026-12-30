import { orderStatus } from "@lib/util/order-status"
import { Copy } from "@lib/language"
import { hasRecordedRefund, refundProgress, refundSummary } from "@lib/util/refund-summary"
import { convertToLocale } from "@lib/util/money"
import { HttpTypes } from "@medusajs/types"
import { Text } from "@medusajs/ui"

type OrderDetailsProps = {
  order: HttpTypes.StoreOrder
}

const OrderDetails = ({ order }: OrderDetailsProps) => {
  const refund = refundSummary(order)
  const progress = refundProgress(order)
  const hasRefund = hasRecordedRefund(order)
  const money = (amount: number) => convertToLocale({ amount, currency_code: order.currency_code })
  const status = orderStatus(order)

  return (
    <div>
      <Text>
        <Copy en="Order email address" de="E-Mail-Adresse zur Bestellung" />{" "}
        <span
          className="text-areve-ink font-medium break-all"
          data-testid="order-email"
        >
          {order.email}
        </span>
      </Text>
      <Text className="mt-2">
        <Copy en="Order date:" de="Bestelldatum" />{" "}
        <span data-testid="order-date">
          {new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: order.currency_code === "eur" ? "Europe/Berlin" : "Africa/Lagos" }).format(new Date(order.created_at))}
        </span>
      </Text>
      <Text className="mt-2 text-areve-walnut">
        <Copy en="Order number:" de="Bestellnummer" /> <span data-testid="order-id">{order.display_id}</span>
      </Text>

      {progress && (
        <section className="mt-5 border-l-2 border-areve-walnut bg-areve-sand/30 p-4 text-areve-ink" role="status">
          {progress.pending > 0 && (
            <p className="font-medium tabular-nums" data-testid="refund-pending">
              <Copy en="Refund pending" de="Erstattung ausstehend" /> · {money(progress.pending)}
            </p>
          )}
          {progress.failed && (
            <p className="font-medium" data-testid="refund-failed">
              <Copy en="A refund attempt failed." de="Ein Erstattungsversuch ist fehlgeschlagen." />
            </p>
          )}
          <p className="mt-1 text-sm leading-6">
            <Copy en="This is a test order. No further payment is needed."
              de="Das ist eine Testbestellung. Du musst nichts weiter bezahlen." />
          </p>
        </section>
      )}

      {hasRefund && (
        <section className="mt-5 border-l-2 border-areve-walnut bg-areve-sand/30 p-4 text-areve-ink">
          <h2 className="font-medium" data-testid="refund-status">
            {order.payment_status === "refunded"
              ? <Copy en="Fully refunded" de="Vollständig erstattet" />
              : <Copy en="Partially refunded" de="Teilweise erstattet" />}
          </h2>
          {refund && (
            <dl className="mt-2 space-y-1 text-sm leading-6 tabular-nums">
              <div className="flex flex-wrap justify-between gap-x-4">
                <dt><Copy en="Amount refunded" de="Erstatteter Betrag" /></dt>
                <dd data-testid="refund-amount">{money(refund.refunded)}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-x-4">
                <dt><Copy en="Paid after refund" de="Gezahlt nach Erstattung" /></dt>
                <dd data-testid="net-paid">{money(refund.net)}</dd>
              </div>
            </dl>
          )}
        </section>
      )}

      <div className="mt-5 border-y border-semantic-border-subtle py-4">
        <dl className="grid gap-4 text-sm leading-6 text-areve-ink xsmall:grid-cols-2">
          <div>
            <dt className="text-semantic-text-muted"><Copy en="Order status" de="Bestellstatus" /></dt>
            <dd className="font-medium" data-testid="order-status"><Copy {...status.delivery} /></dd>
          </div>
          {!hasRefund && (
            <div>
              <dt className="text-semantic-text-muted"><Copy en="Payment status" de="Zahlungsstatus" /></dt>
              <dd className="font-medium" data-testid="order-payment-status"><Copy {...status.payment} /></dd>
            </div>
          )}
        </dl>
        {status.dispatched && (
          <p className="mt-3 text-sm leading-6 text-semantic-text-muted">
            <Copy en="If your courier offers tracking, check your dispatch email for the link or tracking number."
              de="Falls der Versanddienst eine Sendungsverfolgung anbietet, findest du den Link oder die Nummer in deiner Versandbestätigung." />
          </p>
        )}
      </div>
    </div>
  )
}

export default OrderDetails
