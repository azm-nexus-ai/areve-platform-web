import type { translator } from "./market"

// Only translate the standard taxonomy. Keep custom names, identifiers and URLs intact.
const labels = new Map([
  ["bedding", "Bettwäsche"],
  ["bed linen", "Bettwäsche"],
  ["bath", "Bad"],
  ["home fragrance", "Raumdüfte"],
  ["tableware", "Geschirr"],
  ["décor", "Dekoration"],
  ["decor", "Dekoration"],
  ["gifts", "Geschenke"],
  ["gift sets", "Geschenksets"],
  ["gift boxes", "Geschenkboxen"],
  ["kitchenware", "Küchenbedarf"],
  ["new in", "Neuheiten"],
  ["best sellers", "Bestseller"],
  ["home", "Wohnen"],
  ["dining", "Tischkultur"],
  ["accessories", "Accessoires"],
  ["towels", "Handtücher"],
  ["candles", "Kerzen"],
])

export function catalogueLabel(name: string, t: ReturnType<typeof translator>) {
  return t(name, labels.get(name.trim().toLowerCase()) ?? name)
}
