import { getRegion } from "@lib/data/regions"
import { market } from "@lib/market"
import { productDescription, searchDescription } from "@lib/util/product-description"
import { cache } from "react"
import { Metadata } from "next"
import { notFound } from "next/navigation"
import { listProducts } from "@lib/data/products"
import ProductTemplate from "@modules/products/templates"

type Props = {
  params: Promise<{ countryCode: string; handle: string }>
  searchParams: Promise<{ v_id?: string }>
}

const productForRequest = cache(async (countryCode: string, handle: string) => {
  const { response } = await listProducts({ countryCode, queryParams: { handle } })
  return response.products[0]
})

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params
  const [{ language }, product] = await Promise.all([market(), productForRequest(params.countryCode, params.handle)])

  if (!product) {
    notFound()
  }

  const description = searchDescription(productDescription(product, language), product.title)
  const canonical = `/${params.countryCode}/products/${encodeURIComponent(product.handle)}`
  return {
    title: product.title,
    alternates: { canonical },
    description,
    openGraph: {
      title: `${product.title} | AREVÉ`,
      description,
      url: canonical,
      images: product.thumbnail ? [{ url: product.thumbnail, alt: product.title }] : [],
    },
  }
}

export default async function ProductPage(props: Props) {
  const params = await props.params
  const [region, pricedProduct] = await Promise.all([getRegion(params.countryCode), productForRequest(params.countryCode, params.handle)])

  if (!region || !pricedProduct) {
    notFound()
  }

  const images = pricedProduct.images ?? []

  return (
    <ProductTemplate
      product={pricedProduct}
      region={region}
      countryCode={params.countryCode}
      images={images}
    />
  )
}
