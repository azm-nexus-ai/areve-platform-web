"use server"

import { market } from "@lib/market"
import { getAreveConfig } from "./areve"
import { stripeProvider } from "@lib/util/stripe-sandbox"
import { sdk } from "@lib/config"
import { getAuthHeaders, getCacheOptions } from "./cookies"
import { HttpTypes } from "@medusajs/types"
import { localReviewEnabled } from "../../../local-review"

export const listCartPaymentMethods = async (regionId: string) => {
  const { country } = await market()
  const local = localReviewEnabled()
  const german = country === "de"
  if (german && !local && !(await getAreveConfig()).stripe_sandbox_key) return []
  const headers = {
    ...(await getAuthHeaders()),
  }

  const next = {
    ...(await getCacheOptions("payment_providers")),
  }

  return sdk.client
    .fetch<HttpTypes.StorePaymentProviderListResponse>(
      `/store/payment-providers`,
      {
        method: "GET",
        query: { region_id: regionId },
        headers,
        ...(german ? { cache: "no-store" as const } : { next, cache: "force-cache" as const }),
      }
    )
    .then(({ payment_providers }) =>
      payment_providers.filter(({ id }) => {
        if (local) return id === "pp_system_default"
        if (german) return id === stripeProvider
        return id === "pp_paystack_paystack" || (process.env.NODE_ENV !== "production" && id === "pp_system_default")
      }).sort((a, b) => a.id.localeCompare(b.id))
    )
    .catch(() => {
      return null
    })
}
