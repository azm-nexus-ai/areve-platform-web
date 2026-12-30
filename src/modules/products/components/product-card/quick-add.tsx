"use client"

import { addToCart } from "@lib/data/cart"
import { useText } from "@lib/language"
import { useParams, useRouter } from "next/navigation"
import { useRef, useState } from "react"

type Choice = { id: string; label: string; price: string; available: boolean }

export default function QuickAdd({ title, choices, productId }: { productId: string; title: string; choices: Choice[] }) {
  const t = useText()
  const { countryCode } = useParams<{ countryCode: string }>()
  const router = useRouter()
  const [id, setId] = useState("")
  const [state, setState] = useState<"ready" | "saving" | "added" | "error">("ready")
  const busy = useRef(false)
  const multiple = choices.length > 1
  const selected = multiple ? choices.find(choice => choice.id === id) : choices[0]
  const available = choices.some(choice => choice.available)

  async function add() {
    if (busy.current || !selected?.available) return
    busy.current = true
    setState("saving")
    try {
      const result = await addToCart({ productId, countryCode, variantId: selected.id, quantity: 1 })
      setState(result.status === "added" ? "added" : "error")
    } catch {
      setState("error")
    } finally {
      busy.current = false
      router.refresh()
    }
  }

  return <div className="mt-auto flex flex-col gap-2 pt-4 text-sm">
    {multiple && available && <select className="min-h-11 w-full min-w-0 truncate border border-areve-sand bg-transparent px-2 text-base small:text-sm"
      aria-label={t("Choose an option for ", "Variante für ") + title}
      value={id} disabled={state === "saving"} onChange={event => { setId(event.target.value); setState("ready") }}>
      <option value="">{t("Select variant", "Variante wählen")}</option>
      {choices.map(choice => <option key={choice.id} value={choice.id} disabled={!choice.available}>
        {choice.label} · {choice.available ? choice.price : t("Sold out", "Ausverkauft")}
      </option>)}
    </select>}
    <button type="button" disabled={!selected?.available || state === "saving"} data-testid="quick-add"
      className="min-h-11 border border-areve-walnut px-2 py-2 text-xs font-medium text-areve-walnut transition-colors enabled:hover:bg-areve-walnut enabled:hover:text-areve-ivory disabled:border-areve-sand disabled:text-semantic-text-muted"
      onClick={add}>
      {state === "saving" ? t("Adding…", "Wird hinzugefügt…") : !available ? t("Out of stock", "Ausverkauft") : t("Add to cart", "In den Warenkorb")}
      <span className="sr-only"> · {title}</span>
    </button>
    <span role="status" className="empty:hidden">{state === "added" && t("Added to cart", "Hinzugefügt")}</span>
    {state === "error" && <p role="alert">{t("Could not add item. Check availability and try again.", "Bitte prüfe die Verfügbarkeit und versuche es erneut.")}</p>}
  </div>
}
