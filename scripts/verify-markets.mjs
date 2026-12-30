import { pathToFileURL } from "node:url"
import { acceptsRegion, storefrontTarget } from "../storefront-target.js"
import { storeReader } from "./verify-store.mjs"

function regionFor(regions, country) {
  const matches = regions.filter(region => Array.isArray(region?.countries) &&
    region.countries.some(entry => entry?.iso_2 === country))
  if (matches.length !== 1 || !/^reg_[a-zA-Z0-9_-]+$/.test(matches[0].id)) {
    throw Error(`${country} requires one unambiguous region`)
  }
  return matches[0]
}

function hasCoverage(coverage, country) {
  if (coverage?.version === 1) {
    return country === "ng" && [coverage.lagos_areas, coverage.outside_lagos_states]
      .some(list => Array.isArray(list) && list.length > 0)
  }
  return coverage?.version === 2 && Array.isArray(coverage.zones) && coverage.zones.length > 0 &&
    coverage.zones.every(zone => Array.isArray(zone?.countries) &&
      zone.countries.length === 1 && zone.countries[0] === country)
}

async function checkMarket(env, read, country, region, handle) {
  const config = await read("areve/config", "config")
  const target = storefrontTarget({ ...env, AREVE_MARKET: country, AREVE_SALES_CHANNEL_ID: config?.sales_channel_id })
  if (!acceptsRegion(target, region) || config.country_code !== country || config.currency_code !== target.currency) {
    throw Error(`${country} channel, region or currency mismatch`)
  }
  if (config.checkout_available !== true) throw Error(`${country} checkout unavailable`)
  const de = country === "de"
  if (de ? !/^pk_test_[a-zA-Z0-9_]+$/.test(config.stripe_sandbox_key) : config.stripe_sandbox_key !== undefined) {
    throw Error(`${country} unexpected Stripe sandbox configuration`)
  }

  const coverage = await read("areve/delivery?country_code=" + country, "coverage")
  const foreign = await read("areve/delivery?country_code=" + (de ? "ng" : "de"), "coverage")
  if (!hasCoverage(coverage, country) || foreign !== null) throw Error(`${country} delivery coverage mismatch`)

  const providers = await read("payment-providers?region_id=" + region.id, "payment_providers")
  const expected = de ? "pp_stripe_stripe" : "pp_paystack_paystack"
  if (providers.length !== 1 || providers[0]?.id !== expected) throw Error(`${country} payment provider mismatch`)

  const query = new URLSearchParams({
    region_id: region.id, handle, fields: "handle,*variants,*variants.calculated_price,+variants.inventory_quantity",
  })
  const products = await read("products?" + query, "products")
  const variants = products[0]?.variants
  if (products.length !== 1 || products[0]?.handle !== handle || !Array.isArray(variants) || !variants.some(variant => {
    const price = variant?.calculated_price
    return price?.currency_code === target.currency && Number.isFinite(price.calculated_amount) &&
      price.calculated_amount > 0 && Number.isInteger(variant.inventory_quantity) && variant.inventory_quantity > 0
  })) throw Error(`${country} test product requires available stock and a local price`)
  return target.channel
}

// On-demand only. Use the same public preview discovery path as the combined storefront.
// No database access, credentials for payment providers, writes or background polling.
export async function verifyMarkets(env, request = fetch) {
  if (env.AREVE_ENVIRONMENT !== "staging" || storefrontTarget(env) !== null) {
    throw Error("Use the combined staging environment for this check")
  }
  const handle = env.AREVE_TEST_PRODUCT_HANDLE ?? "sample-reed-diffuser"
  if (!/^[a-z0-9][a-z0-9_-]{0,149}$/.test(handle)) throw Error("Invalid test product handle")
  const ngRead = storeReader(env, request)
  if (await ngRead("/ready", "ready") !== true) throw Error("Store is not ready")
  const regions = await ngRead("regions", "regions")
  const ng = regionFor(regions, "ng")
  const de = regionFor(regions, "de")
  const key = de.metadata?.areve_preview_publishable_key
  if (de.metadata?.areve_preview !== true || !key || key === env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || de.id === ng.id) {
    throw Error("A distinct German preview region and key are required")
  }

  const deEnv = { ...env, NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY: key }
  const deRead = storeReader(deEnv, request)
  // Complete the other market's checks even when checkout is paused in one.
  const results = await Promise.allSettled([
    checkMarket(env, ngRead, "ng", ng, handle),
    checkMarket(deEnv, deRead, "de", de, handle),
  ])
  const errors = results.flatMap((result, index) => result.status === "rejected"
    ? [(index === 0 ? "NG" : "DE") + " — " + result.reason.message] : [])
  if (errors.length) throw Error(errors.join("\n"))
  if (results[0].value === results[1].value) throw Error("Markets must have separate sales channels")
  return "Staging verified — NG/NGN Paystack and DE/EUR Stripe sandbox, stock, prices and delivery scopes"
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  verifyMarkets(process.env).then(console.log).catch(error => {
    console.error(error.message)
    process.exitCode = 1
  })
}
