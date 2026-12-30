import type { HttpTypes } from "@medusajs/types"
import type { Language } from "./market"

export function productDescription(product: Pick<HttpTypes.StoreProduct, "metadata" | "description">, language: Language) {
  const local = product.metadata?.description_de
  return language === "de" && typeof local === "string" && local.trim() ? local : product.description
}

// Share the visible product text. Never manufacture prices, claims or stock.
export function searchDescription(description: string | null | undefined, title: string) {
  const text = description?.replace(/\s+/g, " ").trim()
  if (!text) return title
  const points = Array.from(text)
  if (points.length <= 160) return text
  const prefix = points.slice(0, 159).join("")
  const boundary = prefix.lastIndexOf(" ")
  return (boundary >= 100 ? prefix.slice(0, boundary) : prefix.trimEnd()) + "…"
}
