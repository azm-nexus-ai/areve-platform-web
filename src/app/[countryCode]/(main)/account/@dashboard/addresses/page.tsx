import { market } from "@lib/market"
import { Metadata } from "next"
import { notFound } from "next/navigation"

import AddressBook from "@modules/account/components/address-book"

import { getRegion } from "@lib/data/regions"
import { retrieveCustomer } from "@lib/data/customer"

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await market()
  return { title: t("Addresses", "Adressen"), description: t("View your addresses", "Verwalte deine Lieferadressen.") }
}

export default async function Addresses(props: {
  params: Promise<{ countryCode: string }>
}) {
  const params = await props.params
  const { countryCode } = params
  const customer = await retrieveCustomer()
  const region = await getRegion(countryCode)

  if (!customer || !region) {
    notFound()
  }

  const { t } = await market()
  return (
    <div className="w-full" data-testid="addresses-page-wrapper">
      <div className="mb-8 flex flex-col gap-y-4">
        <h1 className="font-serif text-4xl small:text-5xl">{t("Shipping Addresses", "Lieferadressen")}</h1>
        <p className="text-base-regular">{t("View and update your shipping addresses, you can add as many as you like. Saving your addresses will make them available during checkout.", "Hier kannst du deine Lieferadressen speichern und bearbeiten. Bei der Bestellung kannst du eine gespeicherte Adresse auswählen.")}</p>
      </div>
      <AddressBook customer={customer} region={region} />
    </div>
  )
}
