"use client"

import { useText } from "@lib/language"
import { addToCart } from "@lib/data/cart"
import { useIntersection } from "@lib/hooks/use-in-view"
import { HttpTypes } from "@medusajs/types"
import { Button } from "@medusajs/ui"
import Divider from "@modules/common/components/divider"
import OptionSelect from "@modules/products/components/product-actions/option-select"
import { useParams, usePathname, useSearchParams } from "next/navigation"
import { useEffect, useMemo, useRef, useState, useTransition } from "react"
import ProductPrice from "../product-price"
import MobileActions from "./mobile-actions"
import { useRouter } from "next/navigation"

type ProductActionsProps = {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
  disabled?: boolean
}

const optionsAsKeymap = (
  variantOptions: HttpTypes.StoreProductVariant["options"]
) => {
  return variantOptions?.reduce((acc: Record<string, string>, varopt: any) => {
    acc[varopt.option_id] = varopt.value
    return acc
  }, {})
}
const sameOptions = (variant: Record<string, string> | undefined, selected: Record<string, string | undefined>) => !!variant && Object.keys(variant).length === Object.keys(selected).length && Object.entries(variant).every(([key, value]) => selected[key] === value)

export default function ProductActions({
  product,
  disabled,
}: ProductActionsProps) {
  const t = useText()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [options, setOptions] = useState<Record<string, string | undefined>>(() => {
    const linked = product.variants?.find(variant => variant.id === searchParams.get("v_id"))
    const initial = linked ?? (product.variants?.length === 1 ? product.variants[0] : undefined)
    return initial ? optionsAsKeymap(initial.options) ?? {} : {}
  })
  const [soldOut, setSoldOut] = useState<string[]>([])
  const [isAdding, startAdding] = useTransition()
  const [addError, setAddError] = useState<string | null>(null)
  const countryCode = useParams().countryCode as string

  // If there is only 1 variant, preselect the options
  useEffect(() => {
    if (product.variants?.length === 1) {
      const variantOptions = optionsAsKeymap(product.variants[0].options)
      setOptions(variantOptions ?? {})
    }
  }, [product.variants])

  const selectedVariant = useMemo(() => {
    if (!product.variants || product.variants.length === 0) {
      return
    }

    return product.variants.find((v) => {
      const variantOptions = optionsAsKeymap(v.options)
      return sameOptions(variantOptions, options)
    })
  }, [product.variants, options])

  // update the options when a variant is selected
  const setOptionValue = (optionId: string, value: string) => {
    setAddError(null)
    setOptions((prev) => ({
      ...prev,
      [optionId]: value,
    }))
  }

  //check if the selected options produce a valid variant
  const isValidVariant = useMemo(() => {
    return product.variants?.some((v) => {
      const variantOptions = optionsAsKeymap(v.options)
      return sameOptions(variantOptions, options)
    })
  }, [product.variants, options])

  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString())
    const value = isValidVariant ? selectedVariant?.id : null

    if (params.get("v_id") === value) {
      return
    }

    if (value) {
      params.set("v_id", value)
    } else {
      params.delete("v_id")
    }

    // Prices and images for every variant are already in this response.
    // Avoid a server navigation racing the next tap or reordering the controls.
    const query = params.toString()
    window.history.replaceState(null, "", pathname + (query ? "?" + query : "") + window.location.hash)
  }, [selectedVariant, isValidVariant, pathname, searchParams])

  // check if the selected variant is in stock
  const inStock = useMemo(() => {
    if (!selectedVariant?.calculated_price?.calculated_amount || soldOut.includes(selectedVariant.id)) return false
    // If we don't manage inventory, we can always add to cart
    if (selectedVariant && !selectedVariant.manage_inventory) {
      return true
    }

    // If we allow back orders on the variant, we can add to cart
    if (selectedVariant?.allow_backorder) {
      return true
    }

    // If there is inventory available, we can add to cart
    if (
      selectedVariant?.manage_inventory &&
      (selectedVariant?.inventory_quantity || 0) > 0
    ) {
      return true
    }

    // Otherwise, we can't add to cart
    return false
  }, [selectedVariant, soldOut])

  const actionsRef = useRef<HTMLDivElement>(null)

  const inView = useIntersection(actionsRef, "0px")
  const pendingAdd = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (pendingAdd.current !== null) clearTimeout(pendingAdd.current)
      pendingAdd.current = null
    }
  }, [isAdding])

  const handleAddToCart = () => {
    if (!selectedVariant?.id || isAdding) return
    setAddError(null)
    const productUrl = window.location.href
    // Keep the button pending until React commits the updated basket sent by
    // the action. An extra refresh can interrupt navigation to the basket.
    startAdding(async () => {
      try {
        const response = await addToCart({ productId: product.id, variantId: selectedVariant.id, quantity: 1, countryCode })
        if (response.status === "added") {
          // A completed action can leave a stalled streamed render in Chromium.
          // Recover with a single page GET only on this same product, never
          // by resubmitting the write or navigating away from a later step.
          if (actionsRef.current) {
            pendingAdd.current = setTimeout(() => {
              if (actionsRef.current && window.location.href === productUrl &&
                  !document.querySelector('[role="dialog"]') &&
                  !document.activeElement?.matches("input, textarea, select, [contenteditable]")) {
                window.location.replace(productUrl)
              }
            }, 4000)
          }
          return
        }
        if (response.status === "sold-out") {
          setSoldOut(ids => [...ids, selectedVariant.id])
          setAddError(t("Could not add this item. It just sold out.", "Dieser Artikel ist gerade ausverkauft."))
          return
        }
        setAddError(t("Could not add this item. Check the quantity in your cart.", "Bitte prüfe die Menge in deinem Warenkorb."))
      } catch {
        setAddError(t("Could not add this item to your cart. Please try again.", "Dieser Artikel konnte nicht hinzugefügt werden. Bitte versuche es erneut."))
      }
      router.refresh()
    })
  }

  return (
    <>
      <div className="flex flex-col gap-y-2" ref={actionsRef}>
        <div>
          {(product.variants?.length ?? 0) > 1 && (
            <div className="flex flex-col gap-y-4">
              {(product.options || []).map((option) => {
                return (
                  <div key={option.id}>
                    <OptionSelect
                      option={option}
                      current={options[option.id]}
                      updateOption={setOptionValue}
                      title={option.title ?? ""}
                      data-testid="product-options"
                      disabled={!!disabled || isAdding}
                    />
                  </div>
                )
              })}
              <Divider />
            </div>
          )}
        </div>

        <ProductPrice product={product} variant={selectedVariant} />

        <Button
          onClick={handleAddToCart}
          disabled={
            !inStock ||
            !selectedVariant ||
            !!disabled ||
            isAdding ||
            !isValidVariant
          }
          variant="primary"
          className="w-full min-h-11 !transition-none"
          isLoading={isAdding}
          data-testid="add-product-button"
        >
          {!selectedVariant || !isValidVariant
            ? t("Select variant", "Variante wählen")
            : !inStock
              ? t("Out of stock", "Ausverkauft")
              : t("Add to cart", "In den Warenkorb")}
        </Button>
        {addError && <p role="alert" className="text-sm text-semantic-text-error">{addError}</p>}
        <MobileActions
          product={product}
          variant={selectedVariant}
          options={options}
          updateOptions={setOptionValue}
          inStock={inStock}
          handleAddToCart={handleAddToCart}
          isAdding={isAdding}
          show={!inView}
          optionsDisabled={!!disabled || isAdding}
        />
      </div>
    </>
  )
}
