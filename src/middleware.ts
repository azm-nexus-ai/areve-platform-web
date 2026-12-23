import { storeUnavailable } from "./lib/util/store-unavailable"
import { acceptsMarketRequest, regionMarket } from "./lib/util/market"
import { storefrontTarget } from "../storefront-target"
import { secureCookies } from "../local-review"
import { HttpTypes } from "@medusajs/types"
import { NextRequest, NextResponse } from "next/server"

const BACKEND_URL = process.env.MEDUSA_BACKEND_URL
const PUBLISHABLE_API_KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
const TARGET = storefrontTarget()
const DEFAULT_REGION = TARGET?.country ?? (process.env.NEXT_PUBLIC_DEFAULT_REGION || "ng")
// The staging API can take six seconds to start, before the first database read.
const REGION_TIMEOUT_MS = process.env.AREVE_ENVIRONMENT === "staging" ? 10_000 : 5_000
type CountryMap = Map<string, { key: string; channel: string } | null>
let cachedCountries: CountryMap = new Map()
let updatedAt = 0
let lastMissingCountryCheck = 0
let pendingCountries: Promise<CountryMap> | null = null

async function getCountries(refresh = false) {
  if (!refresh && cachedCountries.size && updatedAt > Date.now() - 60_000) return cachedCountries
  if (pendingCountries) return pendingCountries
  pendingCountries = fetchCountries()
  try { return await pendingCountries } finally { pendingCountries = null }
}

async function fetchCountries() {
  if (!BACKEND_URL || !PUBLISHABLE_API_KEY) throw new Error("Shop configuration unavailable")
  const response = await fetch(`${BACKEND_URL}/store/regions`, {
    headers: { "x-publishable-api-key": PUBLISHABLE_API_KEY },
    cache: "no-store",
    signal: AbortSignal.timeout(REGION_TIMEOUT_MS),
  })
  if (!response.ok) throw new Error("Regions unavailable")
  const { regions } = await response.json() as { regions: HttpTypes.StoreRegion[] }
  const countries: CountryMap = new Map()
  regions?.forEach(region => region.countries?.forEach(country => {
    const code = country.iso_2?.toLowerCase()
    if (!code) return
    const market = regionMarket(region, code, TARGET)
    if (market !== undefined) {
      if (countries.has(code)) throw new Error("Ambiguous delivery country")
      countries.set(code, market)
    }
  }))
  if (!countries.size) throw new Error("Regions unavailable")
  // Replace the map so deleted regions cannot survive a refresh indefinitely.
  cachedCountries = countries
  updatedAt = Date.now()
  return countries
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  if (pathname === "/areve-logo.png" || pathname === "/favicon.ico") return NextResponse.next()

  let countries: CountryMap
  const segment = pathname.split("/")[1]
  const unavailable = () => new NextResponse(null, { status: 404, headers: { "Cache-Control": "private, no-store" } })
  if (!acceptsMarketRequest(TARGET, request.nextUrl.hostname, segment)) return unavailable()
  try {
    countries = await getCountries()
    const code = segment.toLowerCase()
    // Discover newly activated markets without amplifying requests for unknown codes.
    if (!TARGET && /^[a-z]{2}$/.test(code) && !countries.has(code) && lastMissingCountryCheck < Date.now() - 5000) {
      lastMissingCountryCheck = Date.now()
      countries = await getCountries(true)
    }
  } catch {
    const country = TARGET?.country ?? (segment.toLowerCase() || DEFAULT_REGION)
    return storeUnavailable(request, country, request.cookies.get("_areve_language_de")?.value)
  }
  // Keep the provider's recovery fragment in the browser. The redirect
  // has a fixed same-origin destination and only applies to a configured DE market.
  if (!TARGET && request.method === "GET" && pathname === "/ng/reset-password" &&
      countries.has("de") && request.cookies.get("_areve_recovery_market")?.value === "de") {
    const target = request.nextUrl.clone()
    target.pathname = "/de/reset-password"
    target.search = ""
    const response = NextResponse.redirect(target, 307)
    response.headers.set("Cache-Control", "private, no-store")
    response.headers.set("Referrer-Policy", "no-referrer")
    return response
  }
  if (/^[a-z]{2}$/i.test(segment) && !countries.has(segment.toLowerCase())) return unavailable()
  const geoCountry = request.headers.get("x-vercel-ip-country")?.toLowerCase()
  const country = countries.has(segment.toLowerCase()) ? segment.toLowerCase()
    : geoCountry && countries.has(geoCountry) ? geoCountry
    : countries.has(DEFAULT_REGION) ? DEFAULT_REGION : countries.keys().next().value!
  const hasCountry = segment === country
  const url = request.nextUrl.clone()
  if (!hasCountry) {
    if (!["GET", "HEAD"].includes(request.method)) return unavailable()
    url.pathname = countries.has(segment.toLowerCase())
      ? pathname.replace(`/${segment}`, `/${country}`)
      : `/${country}${pathname === "/" ? "" : pathname}`
  }
  const headers = new Headers(request.headers)
  headers.set("x-areve-country", country)
  headers.delete("x-areve-channel")
  headers.delete("x-areve-public-key")
  const market = countries.get(country)
  if (market) {
    headers.set("x-areve-channel", market.channel)
    headers.set("x-areve-public-key", market.key)
  }
  const response = hasCountry ? NextResponse.next({ request: { headers } }) : NextResponse.redirect(url, 307)
  if (!hasCountry) response.headers.set("Cache-Control", "private, no-store")
  if (!request.cookies.has("_medusa_cache_id")) {
    response.cookies.set("_medusa_cache_id", crypto.randomUUID(), {
      maxAge: 86400, path: "/", httpOnly: true, sameSite: "lax", secure: secureCookies(),
    })
  }
  return response
}

export const config = {
  matcher: ["/((?!api/|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|images/|assets/|brand/|apple-icon.png|icon-512.png).*)"],
}
