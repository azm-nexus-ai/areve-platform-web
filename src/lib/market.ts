import "server-only"
import { storefrontTarget } from "../../storefront-target"
import { cookies, headers } from "next/headers"
import { cache } from "react"
import { marketLanguage, translator } from "./util/market"

export const market = cache(async () => {
  const [request, jar] = await Promise.all([headers(), cookies()])
  const target = storefrontTarget()
  const country = request.get("x-areve-country") || target?.country || "ng"
  if (target && country !== target.country) throw new Error("Storefront market mismatch")
  const language = marketLanguage(country, jar.get("_areve_language_de")?.value)
  return {
    country, language, t: translator(language),
    key: target?.key ?? (country === "de" ? request.get("x-areve-public-key") : null),
    channel: target?.channel ?? (country === "de" ? request.get("x-areve-channel") : null),
  }
})
