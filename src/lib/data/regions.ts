"use server"

import { regionMarket } from "@lib/util/market"
import { sdk } from "@lib/config"
import medusaError from "@lib/util/medusa-error"
import { HttpTypes } from "@medusajs/types"
import { cache } from "react"

const regionsForRequest = cache(async () => {
  return sdk.client
    .fetch<{ regions: HttpTypes.StoreRegion[] }>(`/store/regions`, {
      method: "GET",
      cache: "no-store",
    })
    .then(({ regions }) => regions.map(region => ({
      ...region,
      countries: region.countries?.filter(({ iso_2 }) => iso_2 &&
        regionMarket(region, iso_2) !== undefined)
    })).filter(region => region.countries?.length))
    .catch(medusaError)
})

export const listRegions = async () => regionsForRequest()

export const retrieveRegion = async (id: string) => {
  return (await listRegions()).find(region => region.id === id) ?? null
}

export const getRegion = async (countryCode: string) => {
  const code = (countryCode || process.env.NEXT_PUBLIC_DEFAULT_REGION || "ng").toLowerCase()
  const regions = await listRegions()
  return regions.find(region => region.countries?.some(country => country.iso_2 === code)) ?? null
}
