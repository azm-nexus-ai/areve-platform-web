"use client"

import { useText } from "@lib/language"
import { giftIdeas } from "@lib/data/gift-ideas"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { useParams } from "next/navigation"
import Image from "next/image"
import { useState, useSyncExternalStore } from "react"

const subscribe = (update: () => void) => {
  window.addEventListener("storage", update)
  window.addEventListener("areve:saved", update)
  return () => {
    window.removeEventListener("storage", update)
    window.removeEventListener("areve:saved", update)
  }
}

function useSaved() {
  const { countryCode } = useParams()
  const key = "areve:saved:" + countryCode
  const raw = useSyncExternalStore(subscribe, () => {
    try { return window.localStorage.getItem(key) || "" } catch { return "" }
  }, () => "")
  const ids = raw.split(",").filter(id => /^prod_[a-zA-Z0-9_-]{1,80}$/.test(id)).slice(0, 50)
  function toggle(id: string) {
    const next = ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id]
    if (next.length > 50) return false
    try {
      window.localStorage.setItem(key, next.join(","))
      window.dispatchEvent(new Event("areve:saved"))
      return true
    } catch { return false }
  }
  return { ids, toggle }
}

export function SaveItem({ id, title }: { id: string; title: string }) {
  const { ids, toggle } = useSaved()
  const t = useText()
  const [failed, setFailed] = useState(false)
  const saved = ids.includes(id)
  return <>
    <button type="button" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-areve-ivory/95 text-xl text-areve-walnut hover:bg-areve-sand"
      aria-label={t("Save ", "Merken · ") + title} aria-pressed={saved}
      onClick={() => setFailed(!toggle(id))}>
      <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5">
        <path d="M12 21 3.8 12.6C-2 6.5 6 0 12 6.4 18 0 26 6.5 20.2 12.6Z" />
      </svg>
    </button>
    {failed && <p className="max-w-32 bg-areve-ivory p-2 text-xs" role="alert">{t("Check browser storage or remove a saved item. Limit 50.", "Prüfe den Browserspeicher oder entferne einen Artikel. Maximal 50.")}</p>}
  </>
}

type Ideas = Awaited<ReturnType<typeof giftIdeas>>
export default function GiftFinder({ currency }: { currency: string }) {
  const t = useText()
  const { ids } = useSaved()
  const [amount, setAmount] = useState("")
  const [savedOnly, setSavedOnly] = useState(false)
  const [pending, setPending] = useState(false)
  const [ideas, setIdeas] = useState<Ideas | null>(null)
  const [error, setError] = useState(false)
  const selected = savedOnly ? ideas?.results.filter(item => ids.includes(item.id)) : ideas?.results
  const load = async (page: number) => {
    if (pending) return
    setError(false)
    setPending(true)
    try {
      const results = await giftIdeas(page, amount ? Number(amount.replace(",", ".")) : null, savedOnly ? ids : null)
      setIdeas(previous => page === 1 || !previous ? results : {
        nextPage: results.nextPage,
        results: [...previous.results, ...results.results.filter(item => !previous.results.some(prev => prev.id === item.id))],
      })
    } catch { setError(true) } finally { setPending(false) }
  }
  return <details className="mt-4 border-y border-areve-sand text-sm">
    <summary className="cursor-pointer py-4 font-medium">{t("Gift finder", "Geschenkfinder")} · {t("Saved", "Merkliste")} ({ids.length})</summary>
    <p className="mb-4 text-xs leading-5">{t("Find available pieces within your budget. Saved items stay in this browser for this country.", "Finde verfügbare Stücke in deinem Budget. Die Merkliste gilt für dieses Lieferland und diesen Browser.")}</p>
    <form onSubmit={event => { event.preventDefault(); void load(1) }} className="mb-5 flex flex-wrap items-end gap-3">
      <label className="flex min-w-0 flex-col gap-2">{t("Maximum price", "Höchstpreis")} ({currency})
        <input type="text" inputMode="decimal" pattern="[0-9]{1,9}([.,][0-9]{1,2})?" placeholder={t("Any price", "Offen")} value={amount}
          className="min-h-11 w-full max-w-48 border border-areve-walnut bg-transparent px-3 text-base placeholder:text-areve-walnut" disabled={pending}
          onChange={event => {setAmount(event.target.value); setIdeas(null); setError(false)}} />
      </label>
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" checked={savedOnly} disabled={pending}
          onChange={event => {setSavedOnly(event.target.checked); setIdeas(null); setError(false)}} />
        {t("Saved only", "Nur gemerkte Artikel")}
      </label>
      <button className="brand-button disabled:opacity-60" type="submit" disabled={pending || (savedOnly && !ids.length)}>
        {t("Find gifts", "Geschenke finden")}
      </button>
    </form>
    {error && <p role="alert" className="mb-4">{t("Please check the budget and try again.", "Bitte prüfe dein Budget und versuche es erneut.")}</p>}
    <div role="status" className="mb-3">
      {pending ? t("Looking for gifts…", "Suche läuft…") : ideas && !selected?.length && !ideas.nextPage
        ? t("No available pieces match these filters.", "Keine verfügbaren Artikel für diese Auswahl.") : null}
    </div>
    {!!selected?.length && <ul className="mb-6 grid gap-3 small:grid-cols-2">
      {selected.map(item => <li key={item.id} className="flex min-w-0 items-center gap-2 border border-areve-sand p-2">
        <LocalizedClientLink href={`/products/${item.handle}?v_id=${item.variant}`} className="flex min-w-0 flex-1 items-center gap-3">
          {item.image && <Image src={item.image} alt="" width={54} height={66} className="h-16 w-12 object-cover" />}
          <div className="min-w-0 [overflow-wrap:anywhere]"><p className="font-serif text-base">{item.title}</p>
            <p className="text-xs">{item.price}{item.giftReady && t(" · Gift-ready", " · Geschenkfertig")}</p></div>
        </LocalizedClientLink>
        <SaveItem id={item.id} title={item.title} />
      </li>)}
    </ul>}
    {ideas?.nextPage && <button className="mb-3 min-h-11 underline" disabled={pending} onClick={() => void load(ideas.nextPage!)}>{t("Check more products", "Weitere Produkte prüfen")}</button>}
  </details>
}
