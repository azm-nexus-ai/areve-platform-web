import { market } from "@lib/market"
import type { Metadata } from "next"
import { ResetPassword } from "@modules/account/components/password-recovery"

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await market()
  return { title: t("Choose a new password", "Neues Passwort wählen"), robots: { index: false, follow: false }, referrer: "no-referrer" }
}
export default async function ResetPasswordPage() {
  const { t } = await market()
  return <main id="main-content" className="content-container py-12 space-y-6"><h1 className="font-serif text-4xl">{t("Choose a new password", "Neues Passwort wählen")}</h1><ResetPassword /></main>
}
