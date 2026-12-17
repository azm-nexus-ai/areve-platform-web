"use client"

import { useText } from "@lib/language"
import { useParams, usePathname } from "next/navigation"
import { useState, useTransition } from "react"
import { updateRegion } from "@lib/data/cart"
import { HttpTypes } from "@medusajs/types"

export default function CountrySelect({ regions }: { regions: HttpTypes.StoreRegion[] }) {
  const t = useText()
  const [error, setError] = useState("")
  const [pending, startTransition] = useTransition()
  const params = useParams()
  const countryCode = String(params.countryCode ?? "ng")
  const pathname = usePathname()
  const options = regions.flatMap(region => (region.countries ?? []).flatMap(country =>
    country.iso_2 && country.display_name ? [{ code: country.iso_2, name: (country.iso_2 === "de" ? t("Germany", "Deutschland") : country.display_name) + " · " + region.currency_code.toUpperCase() }] : []
  )).sort((a, b) => a.name.localeCompare(b.name))
  const current = options.find(option => option.code === countryCode)

  if (options.length <= 1) return <p className="text-sm">{t("Shipping to", "Lieferland")} · {current?.name ?? options[0]?.name ?? "Nigeria"}</p>

  return <div>
    <label className="flex flex-col gap-2 text-sm">
      {t("Shipping to", "Lieferland")}
      <select value={countryCode} disabled={pending} onChange={event => {
        const next = event.target.value
        setError("")
        startTransition(async () => {
          try { await updateRegion(next, pathname.slice(countryCode.length + 1)) }
          catch { setError(t("We couldn’t change your delivery country. Please try again.", "Das Lieferland konnte nicht geändert werden. Bitte versuche es erneut.")) }
        })
      }} className="min-h-11 w-full border border-areve-sand bg-areve-ivory px-3">
        {options.map(option => <option key={option.code} value={option.code}>{option.name}</option>)}
      </select>
    </label>
    {pending && <p role="status" className="mt-2 text-xs">{t("Updating delivery country…", "Lieferland wird geändert…")}</p>}
    {error && <p role="alert" className="mt-2 text-sm">{error}</p>}
  </div>
}
