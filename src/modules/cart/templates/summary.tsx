"use client"

import { Copy } from "@lib/language"
import { Heading } from "@medusajs/ui"

import CartTotals from "@modules/common/components/cart-totals"
import Divider from "@modules/common/components/divider"
import DiscountCode from "@modules/checkout/components/discount-code"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { HttpTypes } from "@medusajs/types"

type SummaryProps = {
  preview?: boolean
  cart: HttpTypes.StoreCart & {
    promotions: HttpTypes.StorePromotion[]
  }
}

function getCheckoutStep(cart: HttpTypes.StoreCart) {
  if (!cart?.shipping_address?.address_1 || !cart.email) {
    return "address"
  } else if (cart?.shipping_methods?.length === 0) {
    return "delivery"
  } else {
    return "payment"
  }
}

const Summary = ({ cart, preview = false }: SummaryProps) => {
  const step = getCheckoutStep(cart)

  return (
    <div className="flex flex-col gap-y-4">
      <Heading level="h2" className="text-[2rem] leading-[2.75rem]">
        <Copy en="Summary" de="Übersicht" />
      </Heading>
      {!preview && <DiscountCode cart={cart} />}
      <Divider />
      <CartTotals totals={cart} />
      {preview ? (
        <p role="status" className="border border-areve-sand p-5"><Copy en="Germany preview. Your items are saved. Checkout is not yet available." de="Deutschland-Vorschau. Deine Auswahl bleibt gespeichert. Die Kasse ist noch nicht freigeschaltet." /></p>
      ) : <LocalizedClientLink
        href={"/checkout?step=" + step}
        data-testid="checkout-button"
        className="inline-flex min-h-11 w-full items-center justify-center bg-semantic-action-primary px-4 text-sm font-semibold text-semantic-action-primaryText"
      >
        <Copy en="Go to checkout" de="Zur Kasse" />
      </LocalizedClientLink>}
    </div>
  )
}

export default Summary
