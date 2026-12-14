"use client"

import { useText } from "@lib/language"
import type { HttpTypes } from "@medusajs/types"
import { RequestPasswordReset } from "../password-recovery"

export default function ProfilePassword({ customer }: { customer: HttpTypes.StoreCustomer }) {
  const t = useText()
  return <section aria-labelledby="account-password-heading" className="py-5 space-y-4" data-testid="account-password-editor">
    <h2 id="account-password-heading" className="text-lg font-semibold">{t("Password", "Passwort")}</h2>
    <p className="text-sm">{t("Confirm access to your email before choosing a new password.", "Bestätige zunächst deine E-Mail-Adresse, um ein neues Passwort festzulegen.")}</p>
    <RequestPasswordReset email={customer.email} />
  </section>
}
