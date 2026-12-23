import { acceptsRegion, storefrontTarget } from "../storefront-target.js"
import { pathToFileURL } from "node:url"

// Run in a trusted release environment. Never print keys, response bodies or URLs.
export function storeReader(env, request = fetch) {
  let origin
  try { origin = new URL(env.MEDUSA_BACKEND_URL) } catch { throw Error("Set MEDUSA_BACKEND_URL") }
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname)
  if (origin.username || origin.password || origin.search || origin.hash || origin.pathname !== "/" ||
      (origin.protocol !== "https:" && !(loopback && origin.protocol === "http:" && env.AREVE_ENVIRONMENT !== "production"))) {
    throw Error("Provide a trusted HTTPS API origin")
  }
  const key = env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
  if (!/^pk_[A-Za-z0-9_-]{5,160}$/.test(key ?? "")) throw Error("Set the Medusa publishable key for this API")
  return async (path, field) => {
    const ready = path === "/ready"
    let response
    try {
      response = await request(new URL(ready ? path : "/store/" + path, origin), {
        headers: ready ? {} : { "x-publishable-api-key": key },
        cache: "no-store", redirect: "error", signal: AbortSignal.timeout(ready ? 30000 : 10000),
      })
    } catch { throw Error("Cannot reach the configured store API") }
    if (!response.ok && ready) throw Error(`Readiness returned HTTP ${response.status}`)
    if (!response.ok) throw Error(`Store ${field} returned HTTP ${response.status}. Verify API origin and publishable key together.`)
    const body = await response.json().catch(() => null)
    if (["config", "coverage", "ready"].includes(field)) return body?.[field]
    if (!Array.isArray(body?.[field])) throw Error(`Unexpected store ${field} response`)
    return body[field]
  }
}

export async function verifyStore(env, request = fetch) {
  const target = storefrontTarget(env)
  const read = storeReader(env, request)
  const regions = await read("regions", "regions")
  if (!regions.length) throw Error("The store has no configured regions")
  if (target) {
    const matches = regions.filter(region => acceptsRegion(target, region))
    if (matches.length !== 1) throw Error("No unique matching region for this release")
    const config = await read("areve/config", "config")
    if (config?.sales_channel_id !== target.channel || config?.currency_code !== target.currency || config?.country_code !== target.country) {
      throw Error("The API key is not assigned to the requested storefront")
    }
  }
  await Promise.all([
    read("collections?limit=1&fields=id,handle", "collections"),
    read("product-categories?limit=1&fields=id,handle", "product_categories"),
    read("products?limit=1&fields=id,handle", "products"),
  ])
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href &&
    (process.argv[2] !== "--if-live" || process.env.AREVE_ENVIRONMENT === "production")) {
  verifyStore(process.env).then(() => console.log("Store API and catalogue verified")).catch(error => {
    console.error(error.message)
    process.exitCode = 1
  })
}
