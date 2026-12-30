import { useText } from "@lib/language"
import { forwardRef, useImperativeHandle, useMemo, useRef } from "react"

import NativeSelect, {
  NativeSelectProps,
} from "@modules/common/components/native-select"
import { HttpTypes } from "@medusajs/types"
import { WORLD_COUNTRIES } from "@lib/util/world-countries"

const CountrySelect = forwardRef<
  HTMLSelectElement,
  NativeSelectProps & {
    region?: HttpTypes.StoreRegion
    allCountries?: boolean
  }
>(({ placeholder = "Country", region, allCountries = false, defaultValue, ...props }, ref) => {
  const t = useText()
  const locale = t("en", "de")
  const innerRef = useRef<HTMLSelectElement>(null)

  useImperativeHandle<HTMLSelectElement | null, HTMLSelectElement | null>(
    ref,
    () => innerRef.current
  )

  const countryOptions = useMemo(() => {
    const names = new Intl.DisplayNames([locale], { type: "region" })
    if (allCountries) return WORLD_COUNTRIES.map(country => ({ value: country.code, label: names.of(country.code.toUpperCase()) || country.name }))
      .sort((a, b) => a.label.localeCompare(b.label, locale))
    if (!region) {
      return []
    }

    return region.countries?.map((country) => ({
      value: country.iso_2,
      label: country.iso_2 ? names.of(country.iso_2.toUpperCase()) : country.display_name,
    }))
  }, [region, allCountries, locale])

  return (
    <NativeSelect
      ref={innerRef}
      aria-label={t("Country", "Land")}
      placeholder={placeholder === "Country" ? t("Country", "Land") : placeholder}
      defaultValue={defaultValue}
      {...props}
    >
      {countryOptions?.map(({ value, label }) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </NativeSelect>
  )
})

CountrySelect.displayName = "CountrySelect"

export default CountrySelect
