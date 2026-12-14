import { catalogueLabel } from "@lib/util/catalogue-label"
import { market } from "@lib/market"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

type Props = { product: HttpTypes.StoreProduct }

export default async function ProductInfo({ product }: Props) {
  const { language, t } = await market()
  const description = language === "de" && typeof product.metadata?.description_de === "string"
    ? product.metadata.description_de : product.description
  return (
    <div id="product-info">
      {product.collection && (
        <LocalizedClientLink
          href={`/collections/${product.collection.handle}`}
          className="inline-flex min-h-11 items-center text-sm text-semantic-text-accent underline underline-offset-4"
        >
          {catalogueLabel(product.collection.title, t)}
        </LocalizedClientLink>
      )}
      <h1 className="font-serif text-3xl leading-tight text-semantic-text-primary small:text-4xl" data-testid="product-title">
        {product.title}
      </h1>
      {description && (
        <p className="mt-5 whitespace-pre-line text-base leading-7 text-semantic-text-muted" data-testid="product-description">
          {description}
        </p>
      )}
    </div>
  )
}
