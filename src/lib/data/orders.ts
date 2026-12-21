"use server"

import { sdk } from "@lib/config"
import { market } from "@lib/market"
import { belongsToMarket } from "@lib/util/market"
import medusaError from "@lib/util/medusa-error"
import { getAuthHeaders, getOrderReceipt } from "./cookies"
import { HttpTypes } from "@medusajs/types"

export const retrieveOrder = async (id: string) => {
  if (!/^order_[a-zA-Z0-9]{1,80}$/.test(id)) throw new Error("Invalid order")
  const { country, channel } = await market()
  const receipt = await getOrderReceipt(id)
  const headers = {
    ...(await getAuthHeaders()),
    ...(receipt ? { "x-areve-order-receipt": receipt } : {}),
  }

  return sdk.client
    .fetch<HttpTypes.StoreOrderResponse>(`/store/orders/${id}`, {
      method: "GET",
      query: {
        fields:
          "*payment_collections.payments,+payment_collections.refunded_amount,+payment_collections.metadata,+payment_collections.captured_amount,+payment_collections.currency_code,+credit_line_total,*items,*items.metadata,*items.variant,*items.product,+metadata,+payment_status,+fulfillment_status,+sales_channel_id",
      },
      headers,
      cache: "no-store",
    })
    .then(({ order }) => {
      if (!belongsToMarket(country, channel, order)) throw new Error("Order unavailable")
      return order
    })
    .catch((err) => medusaError(err))
}

export const listOrderPage = async (
  limit: number = 10,
  offset: number = 0,
  filters?: Record<string, any>
) => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  const { country, channel } = await market()
  return sdk.client
    .fetch<HttpTypes.StoreOrderListResponse>(`/store/orders`, {
      method: "GET",
      query: {
        limit,
        offset,
        order: "-created_at",
        ...filters,
        fields: "*items,+items.metadata,*items.variant,*items.product,+sales_channel_id",
      },
      headers,
      cache: "no-store",
    })
    .then(result => {
      if (result.orders.some(order => !belongsToMarket(country, channel, order))) throw new Error("Orders unavailable")
      return result
    })
    .catch((err) => medusaError(err))
}

export const listOrders = async (limit = 10, offset = 0, filters?: Record<string, unknown>) => (await listOrderPage(limit, offset, filters)).orders
