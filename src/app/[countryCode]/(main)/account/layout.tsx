import { retrieveCustomer } from "@lib/data/customer"
import { Toaster } from "@medusajs/ui"
import AccountLayout from "@modules/account/templates/account-layout"
import type { Metadata } from "next"

// Parallel login/dashboard slots render together. Give their shared account
// entry one metadata owner so an inactive login slot cannot replace its title.
export async function generateMetadata(): Promise<Metadata> {
  const customer = await retrieveCustomer().catch(() => null)
  return {
    title: { default: customer ? "Account" : "Sign in", template: "%s | AREVÉ" },
    description: customer ? "Overview of your AREVÉ account activity." : "Sign in to your AREVÉ account.",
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
