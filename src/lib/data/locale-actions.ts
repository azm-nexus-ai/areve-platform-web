"use server"

import { secureCookies } from "../../../local-review"
import { cookies } from "next/headers"
import { market } from "@lib/market"

export async function getLocale() {
  const { country, language } = await market()
  return country === "de" ? language : null
}

// Language is presentation state. No cart mutation or payment invalidation.
export async function updateLocale(code: string) {
  if ((await market()).country !== "de" || (code !== "en" && code !== "de")) {
    throw new Error("Unsupported storefront language")
  }
  const jar = await cookies()
  jar.set("_areve_language_de", code, {
    maxAge: 365 * 86400, httpOnly: true, path: "/", sameSite: "lax", secure: secureCookies(),
  })
}
