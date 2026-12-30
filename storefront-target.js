// Server-side release boundary. Never derive the deployment from a request,
// a client-supplied header or the country selected in the other storefront.
function storefrontTarget(env = process.env) {
  const name = env.AREVE_MARKET ?? "combined"
  const live = env.AREVE_ENVIRONMENT === "production"
  if (env.AREVE_ENVIRONMENT && !["staging", "production", "development", "test"].includes(env.AREVE_ENVIRONMENT)) {
    throw Error("Unknown storefront environment")
  }
  if (name === "combined" && !live) return null
  if (name !== "ng" && name !== "de") {
    throw Error("Set AREVE_MARKET to ng or de. Combined mode is for review only.")
  }
  const channel = env.AREVE_SALES_CHANNEL_ID
  const key = env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
  if (!channel || !/^sc_[a-zA-Z0-9_-]{5,100}$/.test(channel) ||
      !key || !/^pk_[a-zA-Z0-9_-]{5,160}$/.test(key)) {
    throw Error("A dedicated storefront requires its sales channel ID and publishable key")
  }
  if (live) {
    const expected = "https://" + name + ".areve.cc"
    if (env.NEXT_PUBLIC_BASE_URL !== expected) throw Error("The storefront origin does not match the release market")
  }
  return { country: name, channel, key, live, currency: name === "de" ? "eur" : "ngn" }
}

function acceptsRegion(target, region) {
  if (!target) return true
  if (target.live && region.metadata?.areve_preview === true) return false
  if (region.metadata?.areve_preview_publishable_key && region.metadata.areve_preview_publishable_key !== target.key) return false
  const configured = region.metadata?.areve_sales_channel_id
  return region.currency_code === target.currency &&
    region.countries?.some(c => c.iso_2 === target.country) === true &&
    (configured === target.channel || (target.country === "ng" && !configured))
}

module.exports = { storefrontTarget, acceptsRegion }
