"use server"

import { sdk } from "@lib/config"
import { validateDeliveryCoverage, type DeliveryCoverage } from "@lib/util/delivery-coverage"

export async function getDeliveryCoverage(): Promise<DeliveryCoverage | null> {
  return sdk.client.fetch<{ coverage: DeliveryCoverage | null }>("/store/areve/delivery", { cache: "no-store" })
    .then(({ coverage }) => coverage && !validateDeliveryCoverage(coverage).length ? coverage : null)
    .catch(() => null)
}
