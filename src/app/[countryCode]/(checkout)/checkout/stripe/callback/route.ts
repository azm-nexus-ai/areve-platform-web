import { getAreveConfig } from "@lib/data/areve"
import { placeOrder, retrieveCart } from "@lib/data/cart"
import { stripeCheckout } from "@lib/util/stripe-sandbox"
import { getURLFromRedirectError } from "next/dist/client/components/redirect"
import { isRedirectError } from "next/dist/client/components/redirect-error"
import { NextRequest, NextResponse } from "next/server"

// Never forward Stripe query arguments, including the client secret. Only the
// existing cart cookie and a server-verified payment can establish an order.
const back = (path: string) => new NextResponse(null, { status: 303, headers: {
  Location: path, "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer",
} })

export async function GET(request: NextRequest, { params }: { params: Promise<{ countryCode: string }> }) {
  if ((await params).countryCode !== "de") return new NextResponse(null, { status: 404 })
  if (process.env.VERCEL_ENV !== "preview") return back("/de/cart")
  const [cart, config] = await Promise.all([retrieveCart(), getAreveConfig()])
  if (!cart) return back("/de/cart")
  const session = stripeCheckout(cart, config.stripe_sandbox_key)
  if (session && session.intentId === request.nextUrl.searchParams.get("payment_intent")) {
    try {
      await placeOrder()
    } catch (error) {
      if (isRedirectError(error)) {
        const url = getURLFromRedirectError(error)
        if (/^\/de\/order\/order_[a-zA-Z0-9]+\/confirmed$/.test(url)) return back(url)
      }
    }
  }
  return back("/de/checkout?step=review")
}
