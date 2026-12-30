import { market } from "@lib/market"

export async function getLocaleHeader(): Promise<Record<string, string>> {
  const current = await market()
  if (current.country !== "de") return {}
  const { key, language: locale } = current
  if (!key || !key.startsWith("pk_")) throw new Error("German storefront is unavailable")
  return { "x-medusa-locale": locale, "x-publishable-api-key": key }
}
