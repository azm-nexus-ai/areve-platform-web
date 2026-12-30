import { SaveItem } from "@modules/store/components/gift-finder"
import QuickAdd from "./quick-add"
import { getPricesForVariant, getProductPrice } from "@lib/util/get-product-price"
import { HttpTypes } from "@medusajs/types"
import { Text } from "@medusajs/ui"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Thumbnail from "@modules/products/components/thumbnail"
import PreviewPrice from "../product-preview/price"

type ProductCardProps = {
  product: HttpTypes.StoreProduct
  isFeatured?: boolean
  region: HttpTypes.StoreRegion
}

export default function ProductCard({ product, isFeatured, region }: ProductCardProps) {
  const { cheapestPrice, showStartingPrice } = getProductPrice({ product })
  const choices = (product.variants ?? []).map(variant => {
    const price = getPricesForVariant(variant)
    return {
      id: variant.id, label: variant.title || product.title,
      price: price?.calculated_price || "",
      available: !!price && price.currency_code === region.currency_code &&
        (!variant.manage_inventory || !!variant.allow_backorder || (variant.inventory_quantity ?? 0) > 0),
    }
  })
  return (
    <article data-testid="product-wrapper" className="relative flex h-full min-w-0 flex-col [overflow-wrap:anywhere]">
    <LocalizedClientLink
      href={`/products/${product.handle}`}
      className="group block text-semantic-text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-semantic-focus"
    >
        <Thumbnail
          thumbnail={product.thumbnail}
          images={product.images}
          size="full"
          isFeatured={isFeatured}
          alt=""
          sizes="(max-width: 1023px) 50vw, 25vw"
          className="!aspect-[4/5] rounded-none bg-semantic-surface-muted shadow-none transition-opacity duration-200 group-hover:opacity-90"
        />
        <div className="mt-3 flex min-w-0 flex-col items-start gap-1">
          <Text className="break-words font-serif text-lg leading-6 text-semantic-text-primary" data-testid="product-title">
            {product.title}
          </Text>
          <div className="max-w-full text-sm text-semantic-text-primary">
            {cheapestPrice ? <PreviewPrice price={cheapestPrice} showStartingPrice={showStartingPrice} /> : null}
          </div>
        </div>
    </LocalizedClientLink>
    <div className="absolute right-1 top-1"><SaveItem id={product.id} title={product.title} /></div>
    <QuickAdd productId={product.id} choices={choices} title={product.title} />
    </article>
  )
}
