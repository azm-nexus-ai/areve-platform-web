"use client"

import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react"
import { MagnifyingGlass, XMark } from "@medusajs/icons"
import { searchProducts } from "@lib/data/search-products"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Image from "next/image"
import { useText } from "@lib/language"
import { FormEvent, useState, useEffect, useRef } from "react"
import { useParams } from "next/navigation"

type SearchResult = Awaited<ReturnType<typeof searchProducts>>[number]

export default function SearchOverlay() {
  const { countryCode } = useParams()
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [lastSearchedQuery, setLastSearchedQuery] = useState("")
  const [results, setResults] = useState<SearchResult[]>([])
  const [hasSearched, setHasSearched] = useState(false)
  const [searchError, setSearchError] = useState(false)
  const t = useText()
  const [isPending, setPending] = useState(false)
  const latest = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const cancel = () => {
    latest.current++
    if (timer.current) clearTimeout(timer.current)
  }
  useEffect(() => () => cancel(), [])
  const close = () => {
    cancel()
    setIsOpen(false)
    setQuery("")
    setPending(false)
    setSearchError(false)
    setHasSearched(false)
    setResults([])
  }
  const lookup = (value: string, immediate = false) => {
    cancel()
    const id = latest.current
    const term = value.trim()
    setQuery(value)
    setLastSearchedQuery(term)
    setHasSearched(immediate)
    setSearchError(false)
    setResults([])
    setPending(false)
    if (term.length < 2 || typeof countryCode !== "string") return
    const run = async () => {
      setPending(true)
      try {
        const products = await searchProducts(term, countryCode)
        if (latest.current === id) setResults(products)
      } catch {
        if (latest.current === id) setSearchError(true)
      } finally {
        if (latest.current === id) {
          setPending(false)
          setHasSearched(true)
        }
      }
    }
    if (immediate) void run()
    else timer.current = setTimeout(run, 260)
  }
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!isPending) lookup(query, true)
  }

  return (
    <>
      <button
        type="button" onClick={() => setIsOpen(true)}
        className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 xsmall:px-3 text-xs font-medium uppercase tracking-[0.08em] text-semantic-text-primary hover:text-semantic-text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-semantic-focus"
        aria-label={t("Search", "Suche")}
        aria-haspopup="dialog"
      >
        <MagnifyingGlass />
        <span className="hidden xsmall:inline">{t("Search", "Suche")}</span>
      </button>
      <Dialog open={isOpen} onClose={close} className="fixed inset-0 z-[70]">
        <div className="fixed inset-0 bg-semantic-surface-inverse/40" aria-hidden="true" />
        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-start justify-center p-0 small:p-8">
            <DialogPanel className="w-full bg-semantic-surface-canvas shadow-xl small:max-w-3xl">
              <div className="flex items-center justify-between border-b border-semantic-border-subtle px-5 py-4">
                <DialogTitle className="font-serif text-2xl text-semantic-text-primary">{t("Search AREVÉ", "AREVÉ durchsuchen")}</DialogTitle>
                <button type="button" onClick={close} className="inline-flex min-h-11 min-w-11 items-center justify-center text-semantic-text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-semantic-focus" aria-label={t("Close search", "Suche schließen")}>
                  <XMark />
                </button>
              </div>
              <form onSubmit={onSubmit} className="border-b border-semantic-border-subtle p-5">
                <label htmlFor="store-search" className="sr-only">{t("Search products", "Produkte suchen")}</label>
                <div className="flex items-center gap-3 border-b border-semantic-border-strong">
                  <MagnifyingGlass className="shrink-0 text-semantic-text-accent" />
                  <input
                    id="store-search" value={query} onChange={(event) => lookup(event.target.value)}
                    maxLength={100} autoFocus placeholder={t("Search products", "Produkte suchen")}
                    className="min-h-12 min-w-0 w-full bg-transparent text-base text-semantic-text-primary outline-none placeholder:text-semantic-text-muted"
                  />
                  <button type="submit" disabled={isPending} className="min-h-11 px-3 text-xs font-semibold uppercase tracking-[0.08em] text-semantic-text-accent">{t("Search", "Suche")}</button>
                </div>
              </form>
              <div className="min-h-48 p-5">
                {isPending ? (
                  <p role="status" className="text-sm text-semantic-text-muted">{t("Searching products…", "Suche läuft…")}</p>
                ) : searchError ? (
                  <p role="alert" className="text-sm text-semantic-text-error">{t("Search is temporarily unavailable. Please try again.", "Die Suche ist gerade nicht verfügbar. Bitte versuche es erneut.")}</p>
                ) : results.length > 0 ? (
                  <ul aria-live="polite" className="grid grid-cols-1 gap-3 small:grid-cols-2">
                    {results.map((product) => (
                      <li key={product.id}>
                        <LocalizedClientLink href={`/products/${product.handle}`} onClick={close} className="grid grid-cols-[72px_1fr] gap-4 border border-semantic-border-subtle p-3 transition-colors hover:border-semantic-border-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-semantic-focus">
                          <div className="relative aspect-[4/5] bg-semantic-surface-muted">
                            {product.thumbnail && <Image src={product.thumbnail} alt="" fill sizes="72px" className="object-cover" />}
                          </div>
                          <div className="min-w-0 self-center">
                            <p className="font-serif text-lg leading-5 text-semantic-text-primary">{product.title}</p>
                            {product.price && <p className="mt-1 text-sm text-semantic-text-muted">{product.price}</p>}
                          </div>
                        </LocalizedClientLink>
                      </li>
                    ))}
                  </ul>
                ) : hasSearched ? (
                  <p className="text-sm text-semantic-text-muted">
                    {lastSearchedQuery.length < 2
                      ? t("Enter at least two characters to search.", "Gib mindestens zwei Zeichen ein.")
                      : t(`No products found for “${lastSearchedQuery}”.`, `Keine Produkte für „${lastSearchedQuery}“ gefunden.`)}
                  </p>
                ) : (
                  <p className="text-sm text-semantic-text-muted">{t("Enter at least two characters to search the live catalogue.", "Gib mindestens zwei Zeichen für die Suche ein.")}</p>
                )}
                {hasSearched && !isPending && !searchError && lastSearchedQuery.length >= 2 && results.length > 0 && (
                  <LocalizedClientLink href={`/store?q=${encodeURIComponent(lastSearchedQuery)}`} onClick={close} className="mt-5 inline-flex min-h-11 items-center underline underline-offset-4">{t("View all results", "Alle Ergebnisse anzeigen")}</LocalizedClientLink>
                )}
              </div>
            </DialogPanel>
          </div>
        </div>
      </Dialog>
    </>
  )
}
