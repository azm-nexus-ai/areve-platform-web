import { Copy } from "@lib/language"
import { hasRecordedRefund, refundProgress } from "@lib/util/refund-summary"
import { Heading } from "@medusajs/ui"

import CartTotals from "@modules/common/components/cart-totals"
import Help from "@modules/order/components/help"
import Items from "@modules/order/components/items"
import OrderDetails from "@modules/order/components/order-details"
import ShippingDetails from "@modules/order/components/shipping-details"
import PaymentDetails from "@modules/order/components/payment-details"
import { HttpTypes } from "@medusajs/types"

type OrderCompletedTemplateProps = {
  order: HttpTypes.StoreOrder
}

export default async function OrderCompletedTemplate({
  order,
}: OrderCompletedTemplateProps) {
  return (
    <main id="main-content" className="py-6 min-h-[calc(100vh-64px)]">
      <div className="content-container flex flex-col justify-center items-center gap-y-10 max-w-4xl h-full w-full">
        <div
          className="flex flex-col gap-4 max-w-4xl h-full bg-areve-ivory w-full py-10"
          data-testid="order-complete-container"
        >
          <Heading
            level="h1"
            className="flex flex-col gap-y-3 font-serif text-areve-ink text-4xl small:text-5xl mb-4"
          >
            {order.status === "canceled" ? (
              <span><Copy en="Order cancelled" de="Bestellung storniert" /></span>
            ) : hasRecordedRefund(order) || refundProgress(order) ? (
              <span><Copy en="Order details" de="Bestelldetails" /></span>
            ) : (
              <>
                <span><Copy en="Thank you." de="Vielen Dank." /></span>
                <span className="font-sans text-base font-normal leading-7"><Copy en="Your order is confirmed." de="Deine Bestellung ist bestätigt." /></span>
              </>
            )}
          </Heading>
          <OrderDetails order={order} />
          <Heading level="h2" className="font-serif text-3xl">
            <Copy en="Summary" de="Übersicht" />
          </Heading>
          <Items order={order} />
          <CartTotals totals={order} />
          {typeof order.metadata?.gift_message === "string" && order.metadata.gift_message && <section className="my-4 border-l-2 border-areve-walnut bg-areve-sand/30 p-5"><h2 className="font-serif text-2xl"><Copy en="Your gift note" de="Deine Grußkarte" /></h2><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7">{order.metadata.gift_message}</p></section>}
          <ShippingDetails order={order} />
          <PaymentDetails order={order} />
          <Help />
        </div>
      </div>
    </main>
  )
}
