import GiftFinder from "@modules/store/components/gift-finder"
import { getRegion } from "@lib/data/regions"
import { market } from "@lib/market"
import { Copy } from "@lib/language"
import { Suspense } from "react"
import { cataloguePage, catalogueQuery, catalogueSort } from "@lib/util/catalogue-query"

import SkeletonProductGrid from "@modules/skeletons/templates/skeleton-product-grid"
import RefinementList from "@modules/store/components/refinement-list"
import { SortOptions } from "@modules/store/components/refinement-list/sort-products"

import PaginatedProducts from "./paginated-products"

const StoreTemplate = async ({
  sortBy,
  page,
  countryCode,
  query,
}: {
  sortBy?: SortOptions
  page?: string
  countryCode: string
  query?: string
}) => {
  const [{ t }, region] = await Promise.all([market(), getRegion(countryCode)])
  const pageNumber = cataloguePage(page)
  const sort = catalogueSort(sortBy)

  return (
    <main id="main-content"
      className="flex flex-col gap-5 small:gap-8 small:flex-row small:items-start py-8 content-container"
      data-testid="category-container"
    >
      <RefinementList sortBy={sort} />
      <div className="w-full min-w-0">
        <div className="mb-5 small:mb-8">
          <p className="eyebrow mb-3 text-areve-walnut"><Copy en="The collection" de="Die Kollektion" /></p>
          <h1 className="font-serif text-4xl font-normal small:text-5xl" data-testid="store-page-title">{catalogueQuery(query) ? t(`Search results for “${catalogueQuery(query)}”`, `Suchergebnisse für „${catalogueQuery(query)}“`) : t("All products", "Alle Produkte")}</h1>
          <p className="mt-3 hidden xsmall:block text-sm font-light leading-7 text-areve-walnut"><Copy en="Objects shaped by material, form and a sense of place." de="Ausgewählte Stücke, geprägt von Material, Form und Herkunft." /></p>
          <form className="mt-5 flex gap-2" action={`/${countryCode}/store`}>
            <label htmlFor="catalogue-search" className="sr-only"><Copy en="Search the catalogue" de="Katalog durchsuchen" /></label>
            <input id="catalogue-search" name="q" defaultValue={catalogueQuery(query)} maxLength={100} type="search" placeholder={t("Search products", "Produkte suchen")} className="min-h-12 min-w-0 flex-1 border border-areve-sand bg-transparent px-4 text-base placeholder:text-areve-walnut" />
            <button className="brand-button" type="submit"><Copy en="Search" de="Suche" /></button>
          </form>
          {region && <GiftFinder key={countryCode} currency={region.currency_code.toUpperCase()} />}
        </div>
        <Suspense fallback={<SkeletonProductGrid />}>
          <PaginatedProducts
            sortBy={sort}
            page={pageNumber}
            countryCode={countryCode}
            query={query}
          />
        </Suspense>
      </div>
    </main>
  )
}

export default StoreTemplate
