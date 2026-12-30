"use client"

import { useText } from "@lib/language"
import React, { useEffect, useMemo, useActionState } from "react"

import Input from "@modules/common/components/input"
import NativeSelect from "@modules/common/components/native-select"
import { WORLD_COUNTRIES } from "@lib/util/world-countries"

import AccountInfo from "../account-info"
import { HttpTypes } from "@medusajs/types"
import { saveCustomerBillingAddress } from "@lib/data/customer"

type MyInformationProps = {
  customer: HttpTypes.StoreCustomer
}

const ProfileBillingAddress: React.FC<MyInformationProps> = ({
  customer,
}) => {
  const t = useText()
  const [successState, setSuccessState] = React.useState(false)

  const billingAddress = customer.addresses?.find(
    (addr) => addr.is_default_billing
  )

  const initialState: Record<string, any> = {
    isDefaultBilling: true,
    isDefaultShipping: false,
    error: false,
    success: false,
  }

  if (billingAddress) {
    initialState.addressId = billingAddress.id
  }

  const [state, formAction] = useActionState(
    saveCustomerBillingAddress,
    initialState
  )

  const clearState = () => {
    setSuccessState(false)
  }

  useEffect(() => {
    setSuccessState(state.success)
  }, [state])

  const currentInfo = useMemo(() => {
    if (!billingAddress) {
      return t("No billing address", "Keine Rechnungsadresse")
    }

    const country =
      WORLD_COUNTRIES.find(country => country.code === billingAddress.country_code)?.name || billingAddress.country_code?.toUpperCase()

    return (
      <div className="flex flex-col font-semibold" data-testid="current-info">
        <span>
          {billingAddress.first_name} {billingAddress.last_name}
        </span>
        <span>{billingAddress.company}</span>
        <span>
          {billingAddress.address_1}
          {billingAddress.address_2 ? `, ${billingAddress.address_2}` : ""}
        </span>
        <span>
          {[billingAddress.postal_code, billingAddress.city].filter(Boolean).join(", ")}
        </span>
        <span>{country}</span>
      </div>
    )
  }, [billingAddress, t])

  return (
    <form action={formAction} onReset={() => clearState()} className="w-full">
      <input type="hidden" name="addressId" value={billingAddress?.id} />
      <AccountInfo
        label={t("Billing address", "Rechnungsadresse")}
        currentInfo={currentInfo}
        isSuccess={successState}
        isError={!!state.error}
        clearState={clearState}
        data-testid="account-billing-address-editor"
      >
        <div className="grid grid-cols-1 gap-y-2">
          <div className="grid grid-cols-2 gap-x-2">
            <Input
              label={t("First name", "Vorname")}
              name="first_name"
              defaultValue={billingAddress?.first_name || undefined}
              required
              data-testid="billing-first-name-input"
            />
            <Input
              label={t("Last name", "Nachname")}
              name="last_name"
              defaultValue={billingAddress?.last_name || undefined}
              required
              data-testid="billing-last-name-input"
            />
          </div>
          <Input
            label={t("Company", "Firma")}
            name="company"
            defaultValue={billingAddress?.company || undefined}
            data-testid="billing-company-input"
          />
          <Input
            label={t("Phone", "Telefonnummer")}
            name="phone"
            type="tel"
            autoComplete="tel"
            required
            defaultValue={billingAddress?.phone ?? customer?.phone ?? ""}
            data-testid="billing-phone-input"
          />
          <Input
            label={t("Address", "Straße und Hausnummer")}
            name="address_1"
            defaultValue={billingAddress?.address_1 || undefined}
            required
            data-testid="billing-address-1-input"
          />
          <Input
            label={t("Apartment, suite, etc.", "Adresszusatz")}
            name="address_2"
            defaultValue={billingAddress?.address_2 || undefined}
            data-testid="billing-address-2-input"
          />
          <div className="grid grid-cols-1 small:grid-cols-2 gap-2">
            <Input
              label={t("Postal code (where applicable)", "Postleitzahl (falls vorhanden)")}
              name="postal_code"
              defaultValue={billingAddress?.postal_code || undefined}
              data-testid="billing-postcal-code-input"
            />
            <Input
              label={t("City", "Ort")}
              name="city"
              defaultValue={billingAddress?.city || undefined}
              required
              data-testid="billing-city-input"
            />
          </div>
          <Input
            label={t("Province", "Bundesland oder Region")}
            name="province"
            defaultValue={billingAddress?.province || undefined}
            data-testid="billing-province-input"
          />
          <NativeSelect
            aria-label={t("Country", "Land")}
            name="country_code"
            defaultValue={billingAddress?.country_code || undefined}
            required
            data-testid="billing-country-code-select"
          >
            {WORLD_COUNTRIES.map(country => {
              return (
                <option key={country.code} value={country.code}>
                  {country.name}
                </option>
              )
            })}
          </NativeSelect>
        </div>
      </AccountInfo>
    </form>
  )
}

export default ProfileBillingAddress
