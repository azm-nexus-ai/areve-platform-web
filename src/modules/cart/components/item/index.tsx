"use client"

import { Table, Text, clx } from "@medusajs/ui"
import { updateLineItem } from "@lib/data/cart"
import { HttpTypes } from "@medusajs/types"
import CartItemSelect from "@modules/cart/components/cart-item-select"
import ErrorMessage from "@modules/checkout/components/error-message"
import DeleteButton from "@modules/common/components/delete-button"
import LineItemOptions from "@modules/common/components/line-item-options"
import LineItemPrice from "@modules/common/components/line-item-price"
import LineItemUnitPrice from "@modules/common/components/line-item-unit-price"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Spinner from "@modules/common/icons/spinner"
import Thumbnail from "@modules/products/components/thumbnail"
import { useState, useTransition } from "react"
import { useText } from "@lib/language"

type ItemProps = {
  item: HttpTypes.StoreCartLineItem
  type?: "full" | "preview"
  currencyCode: string
}

const Item = ({ item, type = "full", currencyCode }: ItemProps) => {
  const t = useText()
  const [updating, startUpdate] = useTransition()
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [requested, setRequested] = useState(item.quantity)

  const changeQuantity = (quantity: number) => {
    setError(null)
    setRequested(quantity)
    startUpdate(async () => {
      try {
        await updateLineItem({ lineId: item.id, quantity })
      } catch {
        setError(t(
          "Could not update the quantity. Try a smaller quantity or try again.",
          "Die Menge konnte nicht geändert werden. Wähle eine kleinere Menge oder versuche es erneut."
        ))
      }
    })
  }

  const inventoryLimited = item.variant?.manage_inventory && !item.variant?.allow_backorder
  const available = inventoryLimited
    ? Math.max(item.quantity, item.variant?.inventory_quantity ?? 99)
    : Math.max(10, item.quantity)
  const maxQuantity = Math.min(available, 99)

  return (
    <Table.Row className="w-full !bg-transparent !border-areve-sand" data-testid="product-row">
      <Table.Cell className="!pl-0 p-4 w-24">
        <LocalizedClientLink
          href={`/products/${item.product_handle}`}
          aria-label={item.product_title}
          className={clx("flex", {
            "w-16": type === "preview",
            "small:w-24 w-12": type === "full",
          })}
        >
          <Thumbnail
            thumbnail={item.thumbnail}
            images={item.variant?.product?.images}
            size="square"
          />
        </LocalizedClientLink>
      </Table.Cell>

      <Table.Cell className="text-left">
        <Text
          className="txt-medium-plus text-ui-fg-base"
          data-testid="product-title"
        >
          {item.product_title}
        </Text>
        <LineItemOptions variant={item.variant} data-testid="product-variant" />
      </Table.Cell>

      {type === "full" && (
        <Table.Cell className="min-w-[152px] whitespace-normal">
          <div className="flex flex-wrap gap-2 items-center" aria-busy={updating || deleting}>
            <DeleteButton
              id={item.id}
              label={t(`Remove ${item.product_title} from cart`, `${item.product_title} aus dem Warenkorb entfernen`)}
              disabled={updating}
              onDeletingChange={setDeleting}
              data-testid="product-delete-button"
            />
            <CartItemSelect
              aria-label={t(`Quantity for ${item.product_title}`, `Menge für ${item.product_title}`)}
              disabled={updating || deleting}
              value={updating ? requested : item.quantity}
              onChange={(event) => changeQuantity(Number(event.target.value))}
              data-testid="product-select-button"
            >
              {Array.from({ length: maxQuantity }, (_, index) => (
                <option value={index + 1} key={index + 1}>{index + 1}</option>
              ))}
            </CartItemSelect>
            {updating && <Spinner />}
          </div>
          <ErrorMessage error={error} data-testid="product-error-message" />
        </Table.Cell>
      )}

      {type === "full" && (
        <Table.Cell className="hidden small:table-cell">
          <LineItemUnitPrice
            item={item}
            style="tight"
            currencyCode={currencyCode}
          />
        </Table.Cell>
      )}

      <Table.Cell className="!pr-0">
        <span
          className={clx("!pr-0", {
            "flex flex-col items-end h-full justify-center": type === "preview",
          })}
        >
          {type === "preview" && (
            <span className="flex gap-x-1 ">
              <Text className="text-areve-walnut">{item.quantity}× </Text>
              <LineItemUnitPrice
                item={item}
                style="tight"
                currencyCode={currencyCode}
              />
            </span>
          )}
          <LineItemPrice
            item={item}
            style="tight"
            currencyCode={currencyCode}
          />
        </span>
      </Table.Cell>
    </Table.Row>
  )
}

export default Item
