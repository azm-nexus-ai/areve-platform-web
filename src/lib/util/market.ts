import { acceptsRegion, storefrontTarget } from "../../../storefront-target.js"

export type Language = "en" | "de"

export function marketLanguage(country: string, preference?: string): Language {
  return country === "de" && preference !== "en" ? "de" : "en"
}

export function cartCookieName(country: string) {
  return marketCookie("_medusa_cart_id", country)
}

export function marketMatchesCurrency(country: string, currency: string) {
  return country === "de" ? currency === "eur" : country === "ng" ? currency === "ngn" : true
}

export const translator = (language: Language) =>
  (english: string, german: string) => language === "de" ? german : english

// Only publishable Store API identifiers are accepted. Sample market discovery
// is opt-in and never an implicit production rollout.
export function germanStorefront(metadata?: Record<string, unknown> | null) {
  const preview = (process.env.VERCEL_ENV === "preview" || process.env.AREVE_REVIEW_MODE === "local") &&
    metadata?.areve_preview === true
  const key = preview ? metadata?.areve_preview_publishable_key : process.env.AREVE_DE_PUBLISHABLE_KEY
  const channel = preview ? metadata?.areve_sales_channel_id : process.env.AREVE_DE_SALES_CHANNEL_ID
  if (typeof key !== "string" || !/^pk_[A-Za-z0-9_-]{5,160}$/.test(key) ||
      typeof channel !== "string" || !/^sc_[A-Za-z0-9_-]{5,100}$/.test(channel)) return null
  return { key, channel }
}

type Region = {
  countries?: { iso_2?: string | null }[] | null
  currency_code: string
  metadata?: Record<string, unknown> | null
}

type Target = ReturnType<typeof storefrontTarget>

// One resolver for middleware and server-rendered menus. A dedicated build
// cannot discover or fall back to another channel from preview metadata.
export function regionMarket(region: Region, code: string, target: Target = storefrontTarget()) {
  if (!/^[a-z]{2}$/.test(code) || !marketMatchesCurrency(code, region.currency_code)) return undefined
  if (target) {
    if (code !== target.country || !acceptsRegion(target, region)) return undefined
    return { channel: target.channel, key: target.key }
  }
  if (code === "de") return germanStorefront(region.metadata) ?? undefined
  return null
}

export function acceptsMarketRequest(target: Target, hostname: string, segment: string) {
  const host = hostname.toLowerCase().replace(/\.$/, "")
  if (host === "ng.areve.cc" || host === "de.areve.cc") {
    if (!target || host !== target.country + ".areve.cc") return false
  }
  return !target || !/^[a-z]{2}$/i.test(segment) || segment.toLowerCase() === target.country
}

export function belongsToMarket(
  country: string, channel: string | null,
  record: { currency_code?: string | null; sales_channel_id?: string | null }
) {
  return !!record.currency_code && marketMatchesCurrency(country, record.currency_code) &&
    (!channel || record.sales_channel_id === channel)
}

export function marketCookie(base: string, country: string) {
  if (!/^[a-z]{2}$/.test(country)) throw new Error("Missing delivery country")
  return country === "ng" ? base : base + "_" + country
}
