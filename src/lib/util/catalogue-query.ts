export type CatalogueSort = "created_at" | "title"

export function catalogueSort(value: unknown): CatalogueSort {
  return value === "title" ? "title" : "created_at"
}

export function cataloguePage(value: unknown): number {
  const number = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value
  return typeof number === "number" && Number.isSafeInteger(number) && number >= 1 && number <= 100_000 ? number : 1
}

export function catalogueQuery(value: unknown): string {
  return typeof value === "string" ? value.trim().slice(0, 100) : ""
}

// The source catalogue is English. Only try an exact synonym after the
// original German query returned zero matches, never on a later empty page.
const aliases = new Map([
  ["bettwäsche", "duvet"], ["bettwaesche", "duvet"], ["bettbezug", "duvet"],
  ["bettbezüge", "duvet"], ["bettwäscheset", "duvet"], ["baumwolle", "cotton"],
  ["raumduft", "diffuser"], ["raumdüfte", "diffuser"], ["duftstäbchen", "diffuser"],
  ["duft", "diffuser"], ["geschenk", "gift"], ["geschenke", "gift"],
  ["geschenkbox", "gift box"], ["geschenkset", "gift"], ["einzug", "housewarming"],
  ["servierschale", "serving bowl"], ["schale", "bowl"], ["schüssel", "bowl"],
  ["handtuch", "towel"], ["handtücher", "towel"], ["handtuchset", "towel"],
  ["gästehandtuch", "guest towel"], ["badetuch", "towel"], ["kerze", "candle"],
  ["kerzen", "candle"], ["teller", "plate"], ["tasse", "cup"], ["tassen", "cup"],
])

export function fallbackSearchTerm(country: string | undefined, query: unknown, count: number) {
  if (country !== "de" || count !== 0) return undefined
  return aliases.get(catalogueQuery(query).normalize("NFC").toLowerCase())
}

export function visiblePages(page: number, totalPages: number): number[] {
  return Array.from(new Set([1, page - 1, page, page + 1, totalPages]))
    .filter(p => p >= 1 && p <= totalPages).sort((a, b) => a - b)
}
