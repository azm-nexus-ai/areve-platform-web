// Pure coverage contract mirrored from the API; contract tests exercise both implementations.
import { WORLD_COUNTRY_CODES } from "./world-countries"

export const DELIVERY_COVERAGE_KEY = "areve_delivery_coverage"
export const LAGOS_ZONES = ["lagos-mainland", "lagos-island", "lekki-ajah"] as const
export type LagosZone = typeof LAGOS_ZONES[number]
export type DeliveryZone = string
export type LegacyDeliveryCoverage = {
  version: 1
  review_only: boolean
  lagos_areas: { name: string; zone: LagosZone }[]
  outside_lagos_states: string[]
}
export type GlobalDeliveryRule = {
  code: string
  name: string
  countries: string[]
  provinces: string[]
  areas: string[]
  postal_prefixes: string[]
  excluded_postal_prefixes: string[]
  postal_code_required: boolean
  priority: number
}
export type GlobalDeliveryCoverage = { version: 2; review_only: boolean; zones: GlobalDeliveryRule[] }
export type DeliveryCoverage = LegacyDeliveryCoverage | GlobalDeliveryCoverage
type Address = { country_code?: string | null; province?: string | null; address_2?: string | null; postal_code?: string | null }
const normalise = (value: string) => value.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ")
const name = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0 && value.length <= 80 && !/[<>\u0000-\u001f\u007f]/.test(value)
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value)

/** Deliberately small synthetic coverage, never a production coverage claim. */
export const REVIEW_DELIVERY_COVERAGE: LegacyDeliveryCoverage = {
  version: 1, review_only: true,
  lagos_areas: [
    { name: "Ikeja", zone: "lagos-mainland" }, { name: "Yaba", zone: "lagos-mainland" },
    { name: "Victoria Island", zone: "lagos-island" }, { name: "Ikoyi", zone: "lagos-island" }, { name: "Lekki Phase 1", zone: "lagos-island" },
    { name: "Ajah", zone: "lekki-ajah" }, { name: "Lekki Phase 2", zone: "lekki-ajah" },
  ],
  outside_lagos_states: ["FCT", "Oyo"],
}

export function validateDeliveryCoverage(value: unknown): string[] {
  if (value === undefined || value === null) return []
  if (!object(value)) return ["Delivery coverage must be an object"]
  if (value.version === 2) return validateGlobalCoverage(value)
  const errors: string[] = []
  if (value.version !== 1 || typeof value.review_only !== "boolean") errors.push("Delivery coverage requires version 1 and a review_only flag")
  if (!Array.isArray(value.lagos_areas) || value.lagos_areas.length > 500) errors.push("Lagos coverage must contain at most 500 named areas")
  else {
    const seen = new Set<string>()
    for (const area of value.lagos_areas) {
      if (!object(area) || !name(area.name) || !LAGOS_ZONES.includes(area.zone as LagosZone)) { errors.push("Each Lagos area requires a valid name and delivery zone"); continue }
      const key = normalise(area.name)
      if (seen.has(key)) errors.push(`Duplicate delivery area: ${area.name}`)
      seen.add(key)
    }
  }
  if (!Array.isArray(value.outside_lagos_states) || value.outside_lagos_states.length > 80) errors.push("Outside-Lagos coverage must contain at most 80 named states")
  else {
    const seen = new Set<string>()
    for (const state of value.outside_lagos_states) {
      if (!name(state) || ["lagos", "ng-la", "*"].includes(normalise(state))) { errors.push("Outside-Lagos states must be explicitly named and exclude Lagos"); continue }
      const key = normalise(state)
      if (seen.has(key)) errors.push(`Duplicate delivery state: ${state}`)
      seen.add(key)
    }
  }
  return errors
}

const postal = (value: string) => value.normalize("NFKC").trim().toUpperCase().replace(/[\s-]/g, "")
function validateGlobalCoverage(value: Record<string, unknown>): string[] {
  const errors: string[] = []
  if (typeof value.review_only !== "boolean") errors.push("Delivery coverage requires a review_only flag")
  if (!Array.isArray(value.zones) || value.zones.length > 100) return [...errors, "Define at most 100 delivery zones"]
  const codes = new Set<string>()
  for (const zone of value.zones) {
    if (!object(zone)) { errors.push("Each delivery zone must be an object"); continue }
    if (typeof zone.code !== "string" || !/^[a-z0-9][a-z0-9-]{0,62}$/.test(zone.code) || codes.has(zone.code)) errors.push("Delivery zone codes must be unique lower-case letters, numbers and hyphens")
    codes.add(String(zone.code))
    if (!name(zone.name)) errors.push("Each delivery zone needs a name of at most 80 characters")
    if (!Array.isArray(zone.countries) || !zone.countries.length || zone.countries.length > WORLD_COUNTRY_CODES.size || zone.countries.some(code => typeof code !== "string" || !WORLD_COUNTRY_CODES.has(code)) || new Set(zone.countries).size !== zone.countries.length) errors.push("Select distinct recognised countries for each delivery zone")
    for (const field of ["provinces", "areas", "postal_prefixes", "excluded_postal_prefixes"] as const) {
      const entries = zone[field]
      if (!Array.isArray(entries) || entries.length > 500 || entries.some(entry => !name(entry) || (field.includes("postal") ? !/^[A-Z0-9]{1,12}$/.test(postal(entry)) : entry.includes("*"))) || new Set(entries.map(entry => field.includes("postal") ? postal(String(entry)) : normalise(String(entry)))).size !== entries.length) errors.push(`${field}: use at most 500 distinct explicit values; wildcards are not supported`)
    }
    if (typeof zone.postal_code_required !== "boolean") errors.push("Specify whether the delivery zone requires a postal code")
    if (!Number.isInteger(zone.priority) || Number(zone.priority) < 0 || Number(zone.priority) > 1000) errors.push("Delivery priority must be a whole number from 0 to 1000")
  }
  return errors
}

/** Version 1 remains readable without changing saved merchant configuration. */
export function globalDeliveryCoverage(coverage: DeliveryCoverage): GlobalDeliveryCoverage {
  if (coverage.version === 2) return coverage
  const rule = (code: string, label: string, provinces: string[], areas: string[]): GlobalDeliveryRule => ({ code, name: label, countries: ["ng"], provinces, areas, postal_prefixes: [], excluded_postal_prefixes: [], postal_code_required: false, priority: 0 })
  return { version: 2, review_only: coverage.review_only, zones: [
    ...LAGOS_ZONES.flatMap(zone => {
      const areas = coverage.lagos_areas.filter(area => area.zone === zone).map(area => area.name)
      return areas.length ? [rule(zone, zone === "lagos-mainland" ? "Lagos Mainland" : zone === "lagos-island" ? "Lagos Island" : "Lekki–Ajah", ["Lagos", "NG-LA"], areas)] : []
    }),
    ...(coverage.outside_lagos_states.length ? [rule("outside-lagos", "Outside Lagos", coverage.outside_lagos_states, [])] : []),
  ] }
}

export function deliveryAddressRequirements(countryCode: string, coverage: DeliveryCoverage | null, province = "") {
  if (!coverage) return { available: false, province: false, area: false, postal_code: false }
  if (coverage.version === 1) return { available: countryCode === "ng", province: countryCode === "ng", area: countryCode === "ng", postal_code: false }
  const zones = coverage.zones.filter(zone => zone.countries.includes(countryCode))
  return { available: !!zones.length, province: zones.some(zone => zone.provinces.length > 0), area: zones.some(zone => zone.areas.length > 0 && (!zone.provinces.length || zone.provinces.some(value => normalise(value) === normalise(province)))), postal_code: countryCode === "de" || zones.some(zone => zone.postal_code_required || zone.postal_prefixes.length || zone.excluded_postal_prefixes.length) }
}

export function deliveryZone(address: Address | null | undefined, coverage: DeliveryCoverage | null): DeliveryZone | null {
  if (coverage?.version === 2) {
    if (!address?.country_code || !WORLD_COUNTRY_CODES.has(address.country_code.toLowerCase())) return null
    const country = address.country_code.toLowerCase()
    if (country === "de" && !/^\d{5}$/.test(address.postal_code?.trim() ?? "")) return null
    const required = deliveryAddressRequirements(country, coverage, address.province ?? "")
    // Missing regional details must not fall through to a cheaper general rule.
    if (!required.available || (required.province && !name(address.province)) || (required.area && !name(address.address_2)) || (required.postal_code && (!name(address.postal_code) || !/^[A-Z0-9]{1,12}$/.test(postal(address.postal_code))))) return null
    const postcode = postal(address.postal_code ?? "")
    const matches = coverage.zones.filter(zone => zone.countries.includes(country)
      && (!zone.provinces.length || zone.provinces.some(value => normalise(value) === normalise(address.province ?? "")))
      && (!zone.areas.length || zone.areas.some(value => normalise(value) === normalise(address.address_2 ?? "")))
      && (!zone.postal_prefixes.length || zone.postal_prefixes.some(value => postcode.startsWith(postal(value))))
      && !zone.excluded_postal_prefixes.some(value => postcode.startsWith(postal(value))))
    const highest = Math.max(...matches.map(zone => zone.priority))
    const chosen = matches.filter(zone => zone.priority === highest)
    return chosen.length === 1 ? chosen[0].code : null
  }
  if (!coverage || address?.country_code?.toLowerCase() !== "ng" || !name(address.province) || !name(address.address_2)) return null
  const state = normalise(address.province)
  if (["lagos", "ng-la"].includes(state)) {
    return coverage.lagos_areas.find(area => normalise(area.name) === normalise(address.address_2!))?.zone ?? null
  }
  return coverage.outside_lagos_states.some(name => normalise(name) === state) ? "outside-lagos" : null
}
