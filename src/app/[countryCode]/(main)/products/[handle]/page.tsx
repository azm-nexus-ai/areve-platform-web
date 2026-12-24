import { cache } from "react"
import { Metadata } from "next"
import { notFound } from "next/navigation"
import { listProducts } from "@lib/data/products"
import { getRegion } from "@lib/data/regions"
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
  const region = await getRegion(params.countryCode)

  if (!region) {
    notFound()
  }

  const product = await productForRequest(params.countryCode, params.handle)

  if (!product) {
    notFound()
  }

  return {
    title: product.title,
    description: `${product.title}`,
    openGraph: {
      title: `${product.title} | AREVÉ`,
      description: `${product.title}`,
      images: product.thumbnail ? [product.thumbnail] : [],
    },
  }
}

export default async function ProductPage(props: Props) {
  const params = await props.params
  const region = await getRegion(params.countryCode)

  if (!region) {
    notFound()
  }

  const pricedProduct = await productForRequest(params.countryCode, params.handle)

  if (!pricedProduct) {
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
