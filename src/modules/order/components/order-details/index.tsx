import { Copy } from "@lib/language"
import { hasRecordedRefund, refundProgress, refundSummary } from "@lib/util/refund-summary"
import { convertToLocale } from "@lib/util/money"
import { HttpTypes } from "@medusajs/types"
import { Text } from "@medusajs/ui"

type OrderDetailsProps = {
  order: HttpTypes.StoreOrder
  showStatus?: boolean
}

const OrderDetails = ({ order, showStatus }: OrderDetailsProps) => {
  const refund = refundSummary(order)
  const progress = refundProgress(order)
  const hasRefund = hasRecordedRefund(order)
  const money = (amount: number) => convertToLocale({ amount, currency_code: order.currency_code })
  const formatStatus = (str: string) => {
    const formatted = str.split("_").join(" ")

    return formatted.slice(0, 1).toUpperCase() + formatted.slice(1)
  }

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

      <div className="flex flex-wrap items-center text-compact-small gap-4 mt-4">
        {showStatus && (
          <>
            <Text>
              <Copy en="Order status:" de="Bestellstatus" />{" "}
              <span className="text-ui-fg-subtle " data-testid="order-status">
                {formatStatus(order.fulfillment_status)}
              </span>
            </Text>
            {!hasRefund && <Text>
              <Copy en="Payment status:" de="Zahlungsstatus" />{" "}
              <span
                className="text-ui-fg-subtle "
                data-testid="order-payment-status"
              >
                {formatStatus(order.payment_status)}
              </span>
            </Text>}
          </>
        )}
      </div>
    </div>
  )
}

export default OrderDetails
