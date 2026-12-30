import { market } from "@lib/market"
import { Metadata } from "next"

import ProfilePhone from "@modules/account//components/profile-phone"
import ProfileBillingAddress from "@modules/account/components/profile-billing-address"
import ProfileEmail from "@modules/account/components/profile-email"
import ProfileName from "@modules/account/components/profile-name"
import ProfilePassword from "@modules/account/components/profile-password"

import { notFound } from "next/navigation"
import { retrieveCustomer } from "@lib/data/customer"

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await market()
  return { title: t("Profile", "Profil"), description: t("View and edit your AREVÉ profile.", "Verwalte deine Angaben bei AREVÉ.") }
}

export default async function Profile() {
  const customer = await retrieveCustomer()

  if (!customer) {
    notFound()
  }

  const { t } = await market()
  return (
    <div className="w-full" data-testid="profile-page-wrapper">
      <div className="mb-8 flex flex-col gap-y-4">
        <h1 className="font-serif text-4xl small:text-5xl">{t("Profile", "Profil")}</h1>
        <p className="text-base-regular">{t("Update your name, phone number and billing address, or request a password reset. Contact support to change your email address.", "Ändere deinen Namen, deine Telefonnummer oder Rechnungsadresse. Hier kannst du auch dein Passwort zurücksetzen. Für eine neue E-Mail-Adresse wende dich an unseren Kundenservice.")}</p>
      </div>
      <div className="flex flex-col gap-y-8 w-full">
        <ProfileName customer={customer} />
        <Divider />
        <ProfileEmail customer={customer} />
        <Divider />
        <ProfilePhone customer={customer} />
        <Divider />
        <ProfilePassword customer={customer} />
        <Divider />
        <ProfileBillingAddress customer={customer} />
      </div>
    </div>
  )
}

const Divider = () => {
  return <div className="w-full h-px bg-semantic-border-subtle" />
}
