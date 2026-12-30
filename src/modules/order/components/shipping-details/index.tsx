import { Copy } from "@lib/language"
import { convertToLocale } from "@lib/util/money"
import { HttpTypes } from "@medusajs/types"
import { Heading, Text } from "@medusajs/ui"

import Divider from "@modules/common/components/divider"

type ShippingDetailsProps = {
  order: HttpTypes.StoreOrder
}

const ShippingDetails = ({ order }: ShippingDetailsProps) => {
  return (
    <div>
      <Heading level="h2" className="font-serif text-3xl my-6">
        <Copy en="Delivery" de="Versand" />
      </Heading>
      <div className="grid gap-6 small:grid-cols-3">
        <div
          className="flex flex-col min-w-0 break-words"
          data-testid="shipping-address-summary"
        >
          <Text className="txt-medium-plus text-ui-fg-base mb-1">
            <Copy en="Delivery address" de="Lieferadresse" />
          </Text>
          <Text className="txt-medium text-ui-fg-subtle">
            {order.shipping_address?.first_name}{" "}
            {order.shipping_address?.last_name}
          </Text>
          <Text className="txt-medium text-ui-fg-subtle">
            {order.shipping_address?.address_1}{" "}
            {order.shipping_address?.address_2}
          </Text>
          <Text className="txt-medium text-ui-fg-subtle">
            {[order.shipping_address?.postal_code, order.shipping_address?.city,
              order.shipping_address?.province?.toLowerCase() !== order.shipping_address?.city?.toLowerCase()
                ? order.shipping_address?.province : null].filter(Boolean).join(", ")}
          </Text>
          <Text className="txt-medium text-ui-fg-subtle">
            {order.shipping_address?.country_code?.toUpperCase()}
          </Text>
        </div>

        <div
          className="flex flex-col min-w-0 break-words"
          data-testid="shipping-contact-summary"
        >
          <Text className="txt-medium-plus text-ui-fg-base mb-1"><Copy en="Contact" de="Kontakt" /></Text>
          <Text className="txt-medium text-ui-fg-subtle">
            {order.shipping_address?.phone}
          </Text>
          <Text className="txt-medium text-ui-fg-subtle break-all">{order.email}</Text>
        </div>

        <div
          className="flex flex-col min-w-0 break-words"
          data-testid="shipping-method-summary"
        >
          <Text className="txt-medium-plus text-ui-fg-base mb-1"><Copy en="Method" de="Versandart" /></Text>
          <Text className="txt-medium text-ui-fg-subtle">
            {order.shipping_methods?.[0]?.name ?? "Delivery"} (
            {convertToLocale({
              amount: order.shipping_methods?.[0]?.total ?? 0,
              currency_code: order.currency_code,
            })}
            )
          </Text>
        </div>
      </div>
      <Divider className="mt-8" />
    </div>
  )
}

export default ShippingDetails
