"use server"

import { market } from "@lib/market"

export type Locale = { code: string; name: string }

export async function listLocales(): Promise<Locale[]> {
  return (await market()).country === "de"
    ? [{ code: "de", name: "Deutsch" }, { code: "en", name: "English" }]
    : []
}
