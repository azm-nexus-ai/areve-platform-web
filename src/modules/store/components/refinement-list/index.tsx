"use client"

import { useText } from "@lib/language"
import { Copy } from "@lib/language"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { SortOptions } from "./sort-products"

type Props = {
  sortBy: SortOptions
  categoryId?: string
  categoryOptions?: { id: string; name: string }[]
  "data-testid"?: string
}

export default function RefinementList({
  sortBy, categoryId = "", categoryOptions = [],
  "data-testid": dataTestId,
}: Props) {
  const t = useText()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const update = (changes: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString())
    Object.entries(changes).forEach(([key, value]) => {
      if (value) params.set(key, value)
      else params.delete(key)
    })
    params.delete("page")
    params.delete("minPrice")
    params.delete("maxPrice")
    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <aside aria-label={t("Catalogue filters", "Katalogfilter")} className="w-full shrink-0 small:w-56" data-testid={dataTestId}>
      <div className="space-y-3 small:space-y-6 small:border small:border-semantic-border-subtle small:bg-semantic-surface-canvas small:p-4">
        <div className="flex items-center justify-between gap-3 small:block">
          <label htmlFor="catalogue-sort" className="shrink-0 small:mb-2 block text-sm font-semibold text-semantic-text-primary"><Copy en="Sort by" de="Sortieren nach" /></label>
          <select
            id="catalogue-sort"
            value={sortBy}
            onChange={(e) => update({ sortBy: e.target.value })}
            className="min-h-11 w-full min-w-0 border border-semantic-border-strong bg-transparent px-2 text-base small:text-sm text-semantic-text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-semantic-focus"
          >
            <option value="created_at">{t("Newest", "Neuheiten")}</option>
            <option value="title">{t("Name: A to Z", "Name von A bis Z")}</option>
          </select>
        </div>

        {categoryOptions.length > 0 && (
          <div>
            <label htmlFor="catalogue-category" className="mb-2 block text-sm font-semibold text-semantic-text-primary"><Copy en="Category" de="Kategorie" /></label>
            <select
              id="catalogue-category"
              value={categoryId}
              onChange={(e) => update({ category: e.target.value })}
              className="min-h-11 w-full min-w-0 border border-semantic-border-strong bg-transparent px-2 text-base small:text-sm text-semantic-text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-semantic-focus"
            >
              <option value="">{t("All categories", "Alle Kategorien")}</option>
              {categoryOptions.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
            </select>
          </div>
        )}


      </div>
    </aside>
  )
}
