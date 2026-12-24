"use server"

import { previewProduct } from "@lib/util/preview-product"
import { sdk } from "@lib/config"
import { cataloguePage, fallbackSearchTerm } from "@lib/util/catalogue-query"
import { HttpTypes } from "@medusajs/types"
import { getRegion, retrieveRegion } from "./regions"

export const listProducts = async ({
  pageParam = 1,
  queryParams,
  countryCode,
  regionId,
}: {
  pageParam?: number
  queryParams?: HttpTypes.FindParams & HttpTypes.StoreProductListParams
  countryCode?: string
  regionId?: string
}): Promise<{
  response: { products: HttpTypes.StoreProduct[]; count: number }
  nextPage: number | null
  queryParams?: HttpTypes.FindParams & HttpTypes.StoreProductListParams
}> => {
  if (!countryCode && !regionId) {
    throw new Error("Country code or region ID is required")
  }

  const limit = queryParams?.limit || 12
  const _pageParam = cataloguePage(pageParam)
  const offset = _pageParam === 1 ? 0 : (_pageParam - 1) * limit

  let region: HttpTypes.StoreRegion | undefined | null

  if (countryCode) {
    region = await getRegion(countryCode)
  } else {
    region = await retrieveRegion(regionId!)
  }

  if (!region) {
    return {
      response: { products: [], count: 0 },
      nextPage: null,
    }
  }

  // Catalogue pricing is public for this MVP. A stale account session must not
  // prevent browsing; protected customer and cart requests still authenticate.

  const fetchPage = (q?: string) => sdk.client
    .fetch<{ products: HttpTypes.StoreProduct[]; count: number }>(
      `/store/products`,
      {
        method: "GET",
        query: {
          limit,
          offset,
          fields:
            "*variants.calculated_price,+variants.inventory_quantity,*variants.images,+metadata,+tags,",
          ...queryParams,
          ...(q && { q }),
          region_id: region.id,
        },
        // Price and available stock change through checkout and staff writes.
        // A per-browser tag has no invalidation path for those external writes.
        cache: "no-store",
      }
    )

  const initial = await fetchPage()
  const alias = fallbackSearchTerm(countryCode, queryParams?.q, initial.count)
  const { products, count } = alias ? await fetchPage(alias) : initial
  return {
    response: { products: products.map(previewProduct), count },
    nextPage: count > offset + limit ? _pageParam + 1 : null,
    queryParams,
  }
}
