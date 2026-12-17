export type Language = "en" | "de"

export function marketLanguage(country: string, preference?: string): Language {
  return country === "de" && preference !== "en" ? "de" : "en"
}

export function cartCookieName(country: string) {
  if (!/^[a-z]{2}$/.test(country)) throw new Error("Missing delivery country")
  return country === "ng" ? "_medusa_cart_id" : "_medusa_cart_id_" + country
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
