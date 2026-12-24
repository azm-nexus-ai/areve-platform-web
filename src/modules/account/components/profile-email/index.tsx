import { market } from "@lib/market"
import type { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

export default async function ProfileEmail({ customer }: { customer: HttpTypes.StoreCustomer }) {
  const { t } = await market()
  return <section aria-labelledby="account-email-heading" className="space-y-3" data-testid="account-email-editor">
    <h2 id="account-email-heading" className="text-lg font-semibold">{t("Email", "E-Mail-Adresse")}</h2>
    <p className="break-words">{customer.email}</p>
    <p className="text-sm text-ui-fg-subtle">{t("For an email change, ", "Wenn du deine E-Mail-Adresse ändern möchtest, kontaktiere ")}<LocalizedClientLink href="/returns" className="underline">{t("contact our support team", "unseren Kundenservice")}</LocalizedClientLink>{t(" so we can verify account ownership.", ". Wir prüfen dann, ob dir das Konto gehört.")}</p>
  </section>
}
