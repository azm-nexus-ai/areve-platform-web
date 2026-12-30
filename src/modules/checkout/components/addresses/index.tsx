"use client"

import { Copy } from "@lib/language"
import { setAddresses } from "@lib/data/cart"
import compareAddresses from "@lib/util/compare-addresses"
import { CheckCircleSolid } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import { Heading, Text, useToggleState } from "@medusajs/ui"
import Divider from "@modules/common/components/divider"
import Spinner from "@modules/common/icons/spinner"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useActionState, useEffect, useState } from "react"
import BillingAddress from "../billing_address"
import ErrorMessage from "../error-message"
import ShippingAddress from "../shipping-address"
import { SubmitButton } from "../submit-button"
import type { DeliveryCoverage } from "@lib/util/delivery-coverage"

const Addresses = ({
  cart,
  customer,
  coverage,
}: {
  cart: HttpTypes.StoreCart | null
  customer: HttpTypes.StoreCustomer | null
  coverage: DeliveryCoverage | null
}) => {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const isOpen = searchParams.get("step") === "address"

  const { state: sameAsBilling, toggle: toggleSameAsBilling } = useToggleState(
    cart?.shipping_address && cart?.billing_address
      ? compareAddresses(cart?.shipping_address, cart?.billing_address)
      : true
  )

  const handleEdit = () => {
    router.push(pathname + "?step=address")
  }

  const [message, formAction] = useActionState(setAddresses, null)
  // The dependent country, state and area fields are controlled by React.
  // Early edits in the streamed HTML would be overwritten on first render.
  const [ready, setReady] = useState(false)
  useEffect(() => { setReady(true) }, [])

  return (
    <div>
      <div className="flex flex-row items-center justify-between mb-6">
        <Heading
          id="delivery-address-heading"
          level="h2"
          className="flex flex-row font-serif text-3xl gap-x-2 items-baseline"
        >
          <Copy en="Delivery address" de="Lieferadresse" />
          {!isOpen && <CheckCircleSolid />}
        </Heading>
        {!isOpen && cart?.shipping_address && (
          <Text>
            <button
              onClick={handleEdit}
              className="text-areve-walnut hover:text-areve-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              data-testid="edit-address-button"
            >
              <Copy en="Edit" de="Ändern" />
            </button>
          </Text>
        )}
      </div>
      {isOpen ? (
        <form action={formAction} className="max-[1023px]:[&_input]:text-base max-[1023px]:[&_select]:text-base">
          <fieldset
            aria-labelledby="delivery-address-heading"
            aria-busy={!ready}
            className="min-w-0 pb-8"
            disabled={!ready}
          >
            <ShippingAddress
              customer={customer}
              checked={sameAsBilling}
              onChange={toggleSameAsBilling}
              cart={cart}
              coverage={coverage}
            />

            {!sameAsBilling && (
              <div>
                <Heading
                  level="h2"
                  className="text-3xl-regular gap-x-4 pb-6 pt-8"
                >
                  <Copy en="Billing address" de="Rechnungsadresse" />
                </Heading>

                <BillingAddress cart={cart} />
              </div>
            )}
            <SubmitButton className="mt-6" data-testid="submit-address-button" disabled={!coverage}>
              {ready
                ? <Copy en="Continue to delivery" de="Weiter zum Versand" />
                : <Copy en="Loading address form…" de="Adressformular wird geladen…" />}
            </SubmitButton>
            <ErrorMessage error={message} data-testid="address-error-message" />
          </fieldset>
        </form>
      ) : (
        <div>
          <div className="text-small-regular">
            {cart && cart.shipping_address ? (
              <div className="flex items-start gap-x-8">
                <div className="grid gap-6 small:grid-cols-3 w-full">
                  <div
                    className="flex flex-col min-w-0 break-words"
                    data-testid="shipping-address-summary"
                  >
                    <Text className="txt-medium-plus text-ui-fg-base mb-1">
                      <Copy en="Shipping Address" de="Lieferadresse" />
                    </Text>
                    <Text className="txt-medium text-ui-fg-subtle">
                      {cart.shipping_address.first_name}{" "}
                      {cart.shipping_address.last_name}
                    </Text>
                    <Text className="txt-medium text-ui-fg-subtle">
                      {cart.shipping_address.address_1}{" "}
                      {cart.shipping_address.address_2}
                    </Text>
                    <Text className="txt-medium text-ui-fg-subtle">
                      {[cart.shipping_address.postal_code, cart.shipping_address.city].filter(Boolean).join(", ")}
                    </Text>
                    <Text className="txt-medium text-ui-fg-subtle">
                      {cart.shipping_address.country_code?.toUpperCase()}
                    </Text>
                  </div>

                  <div
                    className="flex flex-col min-w-0 break-words"
                    data-testid="shipping-contact-summary"
                  >
                    <Text className="txt-medium-plus text-ui-fg-base mb-1">
                      <Copy en="Contact" de="Kontakt" />
                    </Text>
                    <Text className="txt-medium text-ui-fg-subtle">
                      {cart.shipping_address.phone}
                    </Text>
                    <Text className="txt-medium text-ui-fg-subtle">
                      <span className="break-all">{cart.email}</span>
                    </Text>
                  </div>

                  <div
                    className="flex flex-col min-w-0 break-words"
                    data-testid="billing-address-summary"
                  >
                    <Text className="txt-medium-plus text-ui-fg-base mb-1">
                      <Copy en="Billing Address" de="Rechnungsadresse" />
                    </Text>

                    {sameAsBilling ? (
                      <Text className="txt-medium text-ui-fg-subtle">
                        <Copy en="Billing and delivery address are the same." de="Rechnungs- und Lieferadresse sind identisch." />
                      </Text>
                    ) : (
                      <>
                        <Text className="txt-medium text-ui-fg-subtle">
                          {cart.billing_address?.first_name}{" "}
                          {cart.billing_address?.last_name}
                        </Text>
                        <Text className="txt-medium text-ui-fg-subtle">
                          {cart.billing_address?.address_1}{" "}
                          {cart.billing_address?.address_2}
                        </Text>
                        <Text className="txt-medium text-ui-fg-subtle">
                          {[cart.billing_address?.postal_code, cart.billing_address?.city].filter(Boolean).join(", ")}
                        </Text>
                        <Text className="txt-medium text-ui-fg-subtle">
                          {cart.billing_address?.country_code?.toUpperCase()}
                        </Text>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <Spinner />
              </div>
            )}
          </div>
        </div>
      )}
      <Divider className="mt-8" />
    </div>
  )
}

export default Addresses
