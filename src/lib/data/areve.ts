"use server"

import { previewStripeKey } from "@lib/util/stripe-sandbox"
import { market } from "@lib/market"
import { storefrontTarget } from "../../../storefront-target"
import { localReviewEnabled } from "../../../local-review"
import { cache } from "react"
import { sdk } from "@lib/config"
import { resolveAreveConfig, type AreveConfig } from "@lib/util/areve-config"

/**
 * Current shop settings from the API (GET /store/areve/config).
 * Always returns usable settings: if the API is down, storefront fallbacks are used.
 */
const configForRequest = cache(async (): Promise<AreveConfig> => {
  const fromApi = await sdk.client
    .fetch<{ config: AreveConfig }>(`/store/areve/config`, {
      method: "GET",
      cache: "no-store",
    })
    .then(({ config }) => config)
    .catch(() => null)

  const target = storefrontTarget()
  if (target && fromApi && (fromApi.sales_channel_id !== target.channel ||
    fromApi.country_code !== target.country || fromApi.currency_code !== target.currency)) {
    throw new Error("Store API configuration does not match this market")
  }
  const config = resolveAreveConfig(fromApi, {
    NEXT_PUBLIC_WHATSAPP_NUMBER: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
    NEXT_PUBLIC_FREE_DELIVERY_THRESHOLD: process.env.NEXT_PUBLIC_FREE_DELIVERY_THRESHOLD,
  })
  const { country, t } = await market()
  if (country !== "de") return config
  const local = localReviewEnabled()
  const key = !local
    ? previewStripeKey(fromApi?.stripe_sandbox_key, process.env.VERCEL_ENV, country) : undefined
  const announcement = key && config.checkout_available
    ? t("Stripe sandbox · Test data and @areve.test email addresses only", "Stripe-Testbetrieb · Nur Testdaten und E-Mail-Adressen mit @areve.test")
    : t("Germany preview · Sample prices · Checkout unavailable", "Deutschland-Vorschau · Musterpreise · Kasse deaktiviert")
  return {
    ...config, currency_code: "eur", country_code: "de", free_delivery_threshold: 0,
    stripe_sandbox_key: key,
    checkout_available: (local || !!key) && config.checkout_available,
    content: { ...config.content, announcement: { enabled: !local, text: announcement, link: null } },
  }
})

export const getAreveConfig = async () => configForRequest()
