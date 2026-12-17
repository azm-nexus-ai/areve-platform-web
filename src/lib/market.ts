import "server-only"
import { cookies, headers } from "next/headers"
import { cache } from "react"
import { marketLanguage, translator } from "./util/market"

export const market = cache(async () => {
  const [request, jar] = await Promise.all([headers(), cookies()])
  const country = request.get("x-areve-country") || "ng"
  const language = marketLanguage(country, jar.get("_areve_language_de")?.value)
  return {
    country, language, t: translator(language),
    key: country === "de" ? request.get("x-areve-public-key") : null,
    channel: country === "de" ? request.get("x-areve-channel") : null,
  }
})
