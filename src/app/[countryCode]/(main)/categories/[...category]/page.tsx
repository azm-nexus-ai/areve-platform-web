import { market } from "@lib/market"
import { catalogueLabel } from "@lib/util/catalogue-label"
import { Metadata } from "next"
import { notFound } from "next/navigation"
import { getCategoryByHandle } from "@lib/data/categories"
import CategoryTemplate from "@modules/categories/templates"
import { SortOptions } from "@modules/store/components/refinement-list/sort-products"

type Props = {
  params: Promise<{ category: string[]; countryCode: string }>
  searchParams: Promise<{
    sortBy?: SortOptions
    page?: string
    category?: string
  }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params
  const productCategory = await getCategoryByHandle(category)
  if (!productCategory) notFound()
  const { t } = await market()
  const title = catalogueLabel(productCategory.name, t)
  return {
    title,
    description: productCategory.description ?? t(`Explore ${title} at AREVÉ.`, `Entdecke ${title} bei AREVÉ.`),
  }
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ category, countryCode }, filters] = await Promise.all([params, searchParams])
  const productCategory = await getCategoryByHandle(category)
  if (!productCategory) notFound()
  return (
    <CategoryTemplate
      category={productCategory}
      sortBy={filters.sortBy}
      page={filters.page}
      filterCategoryId={filters.category}
      countryCode={countryCode}
    />
  )
}
