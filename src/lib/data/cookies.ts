import { market } from "@lib/market"
import { cartCookieName, marketCookie } from "@lib/util/market"
import { secureCookies } from "../../../local-review"
import "server-only"
import { cookies as nextCookies } from "next/headers"

export const getAuthHeaders = async (): Promise<
  { authorization: string } | {}
> => {
  try {
    const cookies = await nextCookies()
    const token = cookies.get(marketCookie("_medusa_jwt", (await market()).country))?.value

    if (!token) {
      return {}
    }

    return { authorization: `Bearer ${token}` }
  } catch {
    return {}
  }
}

export const getCacheTag = async (tag: string): Promise<string> => {
  try {
    const cookies = await nextCookies()
    const cacheId = cookies.get("_medusa_cache_id")?.value

    if (!cacheId) {
      return ""
    }

    return `${tag}-${(await market()).country}-${cacheId}`
  } catch (error) {
    return ""
  }
}

export const getCacheOptions = async (
  tag: string
): Promise<{ tags: string[] } | {}> => {
  if (typeof window !== "undefined") {
    return {}
  }

  const cacheTag = await getCacheTag(tag)

  if (!cacheTag) {
    return {}
  }

  return { tags: [`${cacheTag}`] }
}

export const setAuthToken = async (token: string) => {
  const cookies = await nextCookies()
  cookies.set(marketCookie("_medusa_jwt", (await market()).country), token, {
    maxAge: 60 * 60 * 24 * 7,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: secureCookies(),
  })
}

export const removeAuthToken = async () => {
  const cookies = await nextCookies()
  cookies.set(marketCookie("_medusa_jwt", (await market()).country), "", {
    maxAge: -1,
    path: "/",
    httpOnly: true,
    secure: secureCookies(),
    sameSite: "lax",
  })
}

export const getCartId = async () => {
  const cookies = await nextCookies()
  const id = cookies.get(cartCookieName((await market()).country))?.value
  return id && /^cart_[A-Za-z0-9]{1,80}$/.test(id) ? id : undefined
}

export const setCartId = async (cartId: string) => {
  const cookies = await nextCookies()
  cookies.set(cartCookieName((await market()).country), cartId, {
    maxAge: 60 * 60 * 24 * 7,
    httpOnly: true,
    // A top-level return from Paystack must include this cookie.
    sameSite: "lax",
    path: "/",
    secure: secureCookies(),
  })
}

export const removeCartId = async () => {
  const cookies = await nextCookies()
  cookies.set(cartCookieName((await market()).country), "", {
    maxAge: -1,
    path: "/",
    httpOnly: true,
    secure: secureCookies(),
    sameSite: "lax",
  })
}

const receiptPrefix = async () => marketCookie("_areve_receipt", (await market()).country) + "_order_"

const receiptCookie = async (id: string) => /^order_[a-zA-Z0-9]{1,80}$/.test(id)
  ? (await receiptPrefix()) + id.slice("order_".length)
  : null

export const getOrderReceipt = async (orderId: string) => {
  const name = await receiptCookie(orderId)
  return name ? (await nextCookies()).get(name)?.value : undefined
}

/** Server-only proof from successful cart completion, never a URL credential
 * or client storage value. Bound cookie growth on shared browsers.
 */
export const setOrderReceipt = async (orderId: string, receipt: string) => {
  const name = await receiptCookie(orderId)
  if (!name || receipt.length > 1024) throw new Error("Unable to preserve your order receipt")
  const cookies = await nextCookies()
  const prefix = await receiptPrefix()
  const existing = cookies.getAll().filter(cookie => cookie.name.startsWith(prefix) && cookie.name !== name)
  for (const cookie of existing.slice(0, Math.max(0, existing.length - 9))) cookies.delete(cookie.name)
  cookies.set(name, receipt, { maxAge: 30 * 24 * 60 * 60, httpOnly: true, sameSite: "lax", path: "/", secure: secureCookies() })
}
