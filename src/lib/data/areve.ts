"use server"

import { market } from "@lib/market"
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

  const config = resolveAreveConfig(fromApi, {
    NEXT_PUBLIC_WHATSAPP_NUMBER: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
    NEXT_PUBLIC_FREE_DELIVERY_THRESHOLD: process.env.NEXT_PUBLIC_FREE_DELIVERY_THRESHOLD,
  })
  const { country, t } = await market()
  if (country !== "de") return config
  return {
    ...config, currency_code: "eur", country_code: "de", free_delivery_threshold: 0,
    checkout_available: localReviewEnabled() && config.checkout_available,
    content: { ...config.content, announcement: { enabled: !localReviewEnabled(), text: t("Germany preview · Sample prices · Checkout unavailable", "Deutschland-Vorschau · Musterpreise · Kasse deaktiviert"), link: null } },
  }
})

export const getAreveConfig = async () => configForRequest()
