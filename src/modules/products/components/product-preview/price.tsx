import { Copy } from "@lib/language"
import { Text, clx } from "@medusajs/ui"
import { VariantPrice } from "types/global"

export default function PreviewPrice({
  price,
  showStartingPrice,
}: {
  price: VariantPrice
  showStartingPrice: boolean
}) {
  if (!price) return null
  return (
    <>
      {price.price_type === "sale" && (
        <Text className="line-through text-semantic-text-muted" data-testid="original-price">
          {price.original_price}
        </Text>
      )}
      <Text
        className={clx("text-semantic-text-primary", { "text-areve-botanical": price.price_type === "sale" })}
        data-testid="price"
      >
        {showStartingPrice && <Copy en="From " de="Ab " />}
        {price.calculated_price}
      </Text>
    </>
  )
}
