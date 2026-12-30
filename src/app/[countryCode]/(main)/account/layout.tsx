import { market } from "@lib/market"
import { retrieveCustomer } from "@lib/data/customer"
import { Toaster } from "@medusajs/ui"
import AccountLayout from "@modules/account/templates/account-layout"
import type { Metadata } from "next"

// Parallel login/dashboard slots render together. Give their shared account
// entry one metadata owner so an inactive login slot cannot replace its title.
export async function generateMetadata(): Promise<Metadata> {
  const [{ t }, customer] = await Promise.all([market(), retrieveCustomer().catch(() => null)])
  return {
    title: { default: customer ? t("Account", "Mein Konto") : t("Sign in", "Anmelden"), template: "%s | AREVÉ" },
    description: customer ? t("Overview of your AREVÉ account activity.", "Dein AREVÉ-Konto im Überblick.") : t("Sign in to your AREVÉ account.", "Melde dich bei AREVÉ an."),
  }
}

export default async function AccountPageLayout({
  dashboard,
  login,
}: {
  dashboard?: React.ReactNode
  login?: React.ReactNode
}) {
  const customer = await retrieveCustomer().catch(() => null)

  return (
    <AccountLayout customer={customer}>
      {customer ? dashboard : login}
      <Toaster />
    </AccountLayout>
  )
}
