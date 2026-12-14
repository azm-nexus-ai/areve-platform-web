import { market } from "@lib/market"
import type { Metadata } from "next"
import { RequestPasswordReset } from "@modules/account/components/password-recovery"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await market()
  return { title: t("Reset your password", "Passwort zurücksetzen"), robots: { index: false, follow: false } }
}
export default async function ForgotPasswordPage() {
  const { t } = await market()
  return <main id="main-content" className="content-container py-12 space-y-6"><h1 className="font-serif text-4xl">{t("Reset your password", "Passwort zurücksetzen")}</h1><RequestPasswordReset /><LocalizedClientLink href="/account" className="inline-block underline">{t("Back to sign in", "Zurück zur Anmeldung")}</LocalizedClientLink></main>
}
