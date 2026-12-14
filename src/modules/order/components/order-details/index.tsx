import { Copy } from "@lib/language"
import { HttpTypes } from "@medusajs/types"
import { Text } from "@medusajs/ui"

type OrderDetailsProps = {
  order: HttpTypes.StoreOrder
  showStatus?: boolean
}

const OrderDetails = ({ order, showStatus }: OrderDetailsProps) => {
  const formatStatus = (str: string) => {
    const formatted = str.split("_").join(" ")

    return formatted.slice(0, 1).toUpperCase() + formatted.slice(1)
  }

  return (
    <div>
      <Text>
        <Copy en="Your confirmation email is on its way to" de="Die Bestellbestätigung geht an" />{" "}
        <span
          className="text-areve-ink font-medium break-all"
          data-testid="order-email"
        >
          {order.email}
        </span>
        .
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

      <div className="flex flex-wrap items-center text-compact-small gap-4 mt-4">
        {showStatus && (
          <>
            <Text>
              <Copy en="Order status:" de="Bestellstatus" />{" "}
              <span className="text-ui-fg-subtle " data-testid="order-status">
                {formatStatus(order.fulfillment_status)}
              </span>
            </Text>
            <Text>
              <Copy en="Payment status:" de="Zahlungsstatus" />{" "}
              <span
                className="text-ui-fg-subtle "
                data-testid="order-payment-status"
              >
                {formatStatus(order.payment_status)}
              </span>
            </Text>
          </>
        )}
      </div>
    </div>
  )
}

export default OrderDetails
