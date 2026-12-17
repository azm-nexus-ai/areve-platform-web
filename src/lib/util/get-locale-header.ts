import { market } from "@lib/market"

export async function getLocaleHeader(): Promise<Record<string, string>> {
  // Static route enumeration runs before Next has a request or a locale.
  const current = await market().catch(error => {
    if (error instanceof Error && error.message.includes("outside a request scope")) return null
    throw error
  })
  if (current?.country !== "de") return {}
  const { key, language: locale } = current
  if (!key || !key.startsWith("pk_")) throw new Error("German storefront is unavailable")
  return { "x-medusa-locale": locale, "x-publishable-api-key": key }
}
