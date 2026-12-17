import { market } from "@lib/market"
import { retrieveCart } from "@lib/data/cart"
import { retrieveCustomer } from "@lib/data/customer"
import CartTemplate from "@modules/cart/templates"
import { Metadata } from "next"
import { notFound } from "next/navigation"

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await market()
  return {
    title: t("Cart", "Warenkorb"),
    description: t("View your cart", "Sieh dir deine Auswahl im Warenkorb an."),
  }
}

export default async function Cart({ searchParams }: { searchParams: Promise<{ payment?: string }> }) {
  const cart = await retrieveCart().catch((error) => {
    console.error(error)
    return notFound()
  })

  const customer = await retrieveCustomer()

  const { payment } = await searchParams
  return <CartTemplate cart={cart} customer={customer} paymentSessionMissing={payment === "session_missing"} />
}
