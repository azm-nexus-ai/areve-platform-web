import { useText } from "@lib/language"
import { Copy } from "@lib/language"
import { HttpTypes } from "@medusajs/types"
import { Container } from "@medusajs/ui"
import Checkbox from "@modules/common/components/checkbox"
import Input from "@modules/common/components/input"
import React, { useCallback, useEffect, useState } from "react"
import CountrySelect from "../country-select"
import AddressSelect from "../address-select"
import { deliveryAddressRequirements, type DeliveryCoverage } from "@lib/util/delivery-coverage"

const normaliseState = (value?: string | null) => ["lagos", "ng-la"].includes(value?.trim().toLowerCase() ?? "") ? "Lagos" : value || ""

const ShippingAddress = ({
  customer,
  cart,
  coverage,
  checked,
  onChange,
}: {
  customer: HttpTypes.StoreCustomer | null
  cart: HttpTypes.StoreCart | null
  coverage: DeliveryCoverage | null
  checked: boolean
  onChange: () => void
}) => {
  const t = useText()
  const defaultCountry = cart?.region?.countries?.[0]?.iso_2 || ""
  const [formData, setFormData] = useState<Record<string, string>>({
    "shipping_address.first_name": cart?.shipping_address?.first_name || "",
    "shipping_address.last_name": cart?.shipping_address?.last_name || "",
    "shipping_address.address_1": cart?.shipping_address?.address_1 || "",
    "shipping_address.address_2": cart?.shipping_address?.address_2 || "",
    "shipping_address.company": cart?.shipping_address?.company || "",
    "shipping_address.postal_code": cart?.shipping_address?.postal_code || "",
    "shipping_address.city": cart?.shipping_address?.city || "",
    "shipping_address.country_code": cart?.shipping_address?.country_code || defaultCountry,
    "shipping_address.province": normaliseState(cart?.shipping_address?.province),
    "shipping_address.phone": cart?.shipping_address?.phone || "",
    email: cart?.email || "",
  })

  const countryCode = formData["shipping_address.country_code"].toLowerCase()
  const required = deliveryAddressRequirements(countryCode, coverage, formData["shipping_address.province"])
  const legacyCoverage = coverage?.version === 1 ? coverage : null

  const addressesInRegion = customer?.addresses.filter(address => cart?.region?.countries?.some(country => country.iso_2 === address.country_code)) ?? []

  const setFormAddress = useCallback((
    address?: HttpTypes.StoreCartAddress,
    email?: string
  ) => {
    address &&
      setFormData((prevState) => ({
        ...prevState,
        "shipping_address.first_name": address?.first_name || "",
        "shipping_address.last_name": address?.last_name || "",
        "shipping_address.address_1": address?.address_1 || "",
        "shipping_address.address_2": address?.address_2 || "",
        "shipping_address.company": address?.company || "",
        "shipping_address.postal_code": address?.postal_code || "",
        "shipping_address.city": address?.city || "",
        "shipping_address.country_code": address?.country_code || defaultCountry,
        "shipping_address.province": normaliseState(address?.province),
        "shipping_address.phone": address?.phone || "",
      }))

    email &&
      setFormData((prevState) => ({
        ...prevState,
        email: email,
      }))
  }, [defaultCountry])

  useEffect(() => {
    // Ensure cart is not null and has a shipping_address before setting form data
    if (cart && cart.shipping_address) {
      setFormAddress(cart?.shipping_address, cart?.email)
    }

    if (cart && !cart.email && customer?.email) {
      setFormAddress(undefined, customer.email)
    }
  }, [cart, customer?.email, setFormAddress])

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target
    setFormData(previous => {
      // Autofill and native pickers can confirm the current country or state
      // again. Only an actual change invalidates the dependent delivery fields.
      if (previous[name] === value) return previous
      return {
        ...previous,
        [name]: value,
        ...(name === "shipping_address.province" ? { "shipping_address.address_2": "" } : {}),
        ...(name === "shipping_address.country_code" ? { "shipping_address.province": "", "shipping_address.address_2": "", "shipping_address.postal_code": "" } : {}),
      }
    })
  }

  return (
    <>
      {customer && (addressesInRegion?.length || 0) > 0 && (
        <Container className="mb-6 flex flex-col gap-y-4 p-5">
          <p className="text-small-regular">
            {`Hi ${customer.first_name}, do you want to use one of your saved addresses?`}
          </p>
          <AddressSelect
            addresses={addressesInRegion}
            addressInput={
              Object.fromEntries(Object.entries(formData).map(([key, value]) => [key.replace("shipping_address.", ""), value])) as Partial<HttpTypes.StoreCartAddress>
            }
            onSelect={setFormAddress}
          />
        </Container>
      )}
      {!coverage && <p role="alert" className="mb-6 border border-areve-sand p-4 text-sm leading-6"><Copy en="Online delivery quotes are temporarily unavailable. Please contact AREVÉ before placing an order." de="Die Versandkosten können gerade nicht berechnet werden. Bitte kontaktiere AREVÉ." /></p>}
      {coverage && countryCode && !required.available && <p role="status" className="mb-6 border border-areve-sand p-4 text-sm leading-6"><Copy en="Online delivery is not available for this destination yet. Choose an available destination or contact AREVÉ for assistance." de="Für diese Adresse ist noch kein Versand verfügbar. Bitte wähle ein anderes Lieferziel oder kontaktiere AREVÉ." /></p>}
      <div className="grid grid-cols-1 small:grid-cols-2 gap-4">
        <Input label={t("First name", "Vorname")} name="shipping_address.first_name" autoComplete="given-name" value={formData["shipping_address.first_name"]} onChange={handleChange} required data-testid="shipping-first-name-input" />
        <Input label={t("Last name", "Nachname")} name="shipping_address.last_name" autoComplete="family-name" value={formData["shipping_address.last_name"]} onChange={handleChange} required data-testid="shipping-last-name-input" />
        <CountrySelect name="shipping_address.country_code" autoComplete="country" region={cart?.region} value={formData["shipping_address.country_code"]} onChange={handleChange} required data-testid="shipping-country-select" />
        {legacyCoverage ? <div><label htmlFor="shipping-state" className="mb-2 block text-sm text-areve-walnut">State</label><select id="shipping-state" name="shipping_address.province" autoComplete="address-level1" value={formData["shipping_address.province"]} onChange={handleChange} required data-testid="shipping-province-input" className="min-h-12 w-full border border-areve-sand bg-transparent px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-areve-walnut">
          <option value="">Select a covered state</option>
          {!!legacyCoverage.lagos_areas.length && <option value="Lagos">Lagos</option>}
          {legacyCoverage.outside_lagos_states.map(state => <option key={state} value={state}>{state}</option>)}
        </select></div> : <Input label={required.province ? "State / Province" : t("State / Province (optional)", "Bundesland (optional)")} name="shipping_address.province" autoComplete="address-level1" value={formData["shipping_address.province"]} onChange={handleChange} required={required.province} data-testid="shipping-province-input" />}
        {legacyCoverage && formData["shipping_address.province"].toLowerCase() === "lagos" ? <div><label htmlFor="shipping-area" className="mb-2 block text-sm text-areve-walnut">Area / District</label><select id="shipping-area" name="shipping_address.address_2" autoComplete="address-level2" value={formData["shipping_address.address_2"]} onChange={handleChange} required data-testid="shipping-area-input" className="min-h-12 w-full border border-areve-sand bg-transparent px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-areve-walnut">
          <option value="">Select a covered area</option>
          {legacyCoverage.lagos_areas.map(area => <option key={area.name} value={area.name}>{area.name}</option>)}
        </select></div> : <Input label={required.area ? t("Area / District", "Bezirk") : t("Apartment, suite or district (optional)", "Adresszusatz (optional)")} name="shipping_address.address_2" autoComplete={required.area ? "address-level2" : "address-line2"} value={formData["shipping_address.address_2"]} onChange={handleChange} required={required.area} data-testid="shipping-area-input" />}
        <Input label={t("City", "Ort")} name="shipping_address.city" autoComplete="address-level2" value={formData["shipping_address.city"]} onChange={handleChange} required data-testid="shipping-city-input" />
        <div className="small:col-span-2"><Input label={t("Street address", "Straße und Hausnummer")} name="shipping_address.address_1" autoComplete="address-line1" value={formData["shipping_address.address_1"]} onChange={handleChange} required data-testid="shipping-address-input" /></div>
        <Input label={required.postal_code ? t("Postal code", "Postleitzahl") : t("Postal code (optional)", "Postleitzahl (optional)")} inputMode={countryCode === "de" ? "numeric" : undefined} pattern={countryCode === "de" ? "[0-9]{5}" : undefined} maxLength={countryCode === "de" ? 5 : undefined} name="shipping_address.postal_code" autoComplete="postal-code" value={formData["shipping_address.postal_code"]} onChange={handleChange} required={required.postal_code} data-testid="shipping-postal-code-input" />
        <Input label={t("Company (optional)", "Firma (optional)")} name="shipping_address.company" autoComplete="organization" value={formData["shipping_address.company"]} onChange={handleChange} data-testid="shipping-company-input" />
      </div>
      <p className="mt-4 text-xs leading-6 text-areve-walnut"><Copy en="Delivery options and prices are confirmed for your destination before payment. If your location is not covered, contact AREVÉ to confirm availability." de="Versandarten und Preise erscheinen vor der Zahlung. Ist deine Adresse nicht dabei, wende dich bitte an AREVÉ." /></p>
      <div className="my-8">
        <Checkbox
          label={t("Billing address same as shipping address", "Rechnungsadresse entspricht der Lieferadresse")}
          name="same_as_billing"
          checked={checked}
          onChange={onChange}
          data-testid="billing-address-checkbox"
        />
      </div>
      <div className="grid grid-cols-1 small:grid-cols-2 gap-4 mb-4">
        <Input
          label={t("Email", "E-Mail")}
          name="email"
          type="email"
          title={t("Enter a valid email address.", "Bitte gib eine gültige E-Mail-Adresse ein.")}
          autoComplete="email"
          value={formData.email}
          onChange={handleChange}
          required
          data-testid="shipping-email-input"
        />
        <Input
          label={t("Phone", "Telefon")}
          type="tel"
          name="shipping_address.phone"
          autoComplete="tel"
          value={formData["shipping_address.phone"]}
          onChange={handleChange}
          required
          data-testid="shipping-phone-input"
        />
      </div>
    </>
  )
}

export default ShippingAddress
