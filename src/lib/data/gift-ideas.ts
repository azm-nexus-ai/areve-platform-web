"use server"

import { market } from "@lib/market"
import { getPricesForVariant } from "@lib/util/get-product-price"
import { listProducts } from "./products"

export async function giftIdeas(page: number, budget: number | null, saved: string[] | null) {
  const { country } = await market()
  if (!Number.isSafeInteger(page) || page < 1 || page > 100000 ||
    (budget !== null && (!Number.isFinite(budget) || budget <= 0 || budget > 1e9)) ||
    (saved !== null && (!Array.isArray(saved) || !saved.length || saved.length > 50 ||
      saved.some(id => typeof id !== "string" || !/^prod_[a-zA-Z0-9_-]{1,80}$/.test(id))))) {
    throw new Error("Invalid gift selection")
  }
  // Inspect one bounded catalogue window per request. Never claim there are no
  // matches until the buyer has reached the last window.
  const { response, nextPage } = await listProducts({
    countryCode: country, pageParam: page,
    queryParams: { limit: 24, order: "-created_at", ...(saved ? { id: saved } : {}) },
  })
  const results = response.products.flatMap(product => {
    const variants = (product.variants ?? []).flatMap(variant => {
      if (variant.manage_inventory && !variant.allow_backorder && (variant.inventory_quantity ?? 0) <= 0) return []
      const price = getPricesForVariant(variant)
      if (!price || (budget !== null && price.calculated_price_number > budget)) return []
      return [{ id: variant.id, amount: price.calculated_price_number, label: price.calculated_price }]
    }).sort((a, b) => a.amount - b.amount)
    if (!variants.length) return []
    return [{ id: product.id, title: product.title, handle: product.handle, image: product.thumbnail,
      giftReady: product.metadata?.gift_ready === true, variant: variants[0].id, price: variants[0].label }]
  })
  return { results, nextPage }
}
