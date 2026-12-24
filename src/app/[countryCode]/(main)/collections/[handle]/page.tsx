import { market } from "@lib/market"
import { catalogueLabel } from "@lib/util/catalogue-label"
import { Metadata } from "next"
import { notFound } from "next/navigation"
import { getCollectionByHandle } from "@lib/data/collections"
import CollectionTemplate from "@modules/collections/templates"
import { SortOptions } from "@modules/store/components/refinement-list/sort-products"

type Props = {
  params: Promise<{ handle: string; countryCode: string }>
  searchParams: Promise<{
    page?: string
    sortBy?: SortOptions
    category?: string
  }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params
  const collection = await getCollectionByHandle(handle)
  if (!collection) notFound()
  const { t } = await market()
  const title = catalogueLabel(collection.title, t)
  return { title, description: t(`Explore the ${title} collection at AREVÉ.`, `Entdecke die Kollektion „${title}“ bei AREVÉ.`) }
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const [{ handle, countryCode }, filters] = await Promise.all([params, searchParams])
  const collection = await getCollectionByHandle(handle)
  if (!collection) notFound()
  return (
    <CollectionTemplate
      collection={collection}
      page={filters.page}
      sortBy={filters.sortBy}
      filterCategoryId={filters.category}
      countryCode={countryCode}
    />
  )
}
