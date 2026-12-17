"use client"

import { useState, useTransition } from "react"
import { updateLocale } from "@lib/data/locale-actions"
import { Locale } from "@lib/data/locales"

export default function LanguageSelect({ locales, currentLocale, onChanged }: { locales: Locale[]; currentLocale: string | null; onChanged: () => void }) {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState("")
  return <div>
    <label className="flex flex-col gap-2 text-sm">
      {currentLocale === "de" ? "Sprache" : "Language"}
      <select value={currentLocale ?? ""} disabled={pending} onChange={event => {
        const code = event.target.value
        setError("")
        startTransition(async () => {
          // Updating the language cookie already triggers a fresh server render.
          try {
            await updateLocale(code)
            onChanged()
          }
          catch { setError(currentLocale === "de" ? "Die Sprache konnte nicht geändert werden. Bitte versuche es erneut." : "We couldn’t change your language. Please try again.") }
        })
      }} className="min-h-11 w-full border border-areve-sand bg-areve-ivory px-3">
        {locales.map(locale => <option key={locale.code} value={locale.code}>{locale.name}</option>)}
      </select>
    </label>
    {pending && <p role="status" className="mt-2 text-xs">{currentLocale === "de" ? "Sprache wird geändert…" : "Updating language…"}</p>}
    {error && <p role="alert" className="mt-2 text-sm">{error}</p>}
  </div>
}
