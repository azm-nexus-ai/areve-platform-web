"use server"

import { market } from "@lib/market"
import { cookies } from "next/headers"
import { secureCookies } from "../../../local-review"
import { storefrontTarget } from "../../../storefront-target"
import { sdk } from "@lib/config"
import { removeAuthToken } from "./cookies"
import { redirect } from "next/navigation"

export type RecoveryState = { success: boolean; message: string }

export async function requestPasswordReset(_previous: RecoveryState, form: FormData): Promise<RecoveryState> {
  const { country, language, t } = await market()
  const email = String(form.get("email") ?? "").trim()
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { success: false, message: t("Enter a valid email address.", "Gib eine gültige E-Mail-Adresse ein.") }
  try {
    await sdk.auth.resetPassword("customer", "emailpass", {
      identifier: email, metadata: { areve_market: country, areve_language: language },
    })
    // Older APIs still send /ng links. Only the combined preview needs this fallback.
    if (!storefrontTarget() && (country === "de" || country === "ng")) {
      const jar = await cookies()
      jar.set("_areve_recovery_market", country, {
        path: "/ng/reset-password", maxAge: country === "de" ? 900 : 0,
        secure: secureCookies(), httpOnly: true, sameSite: "lax",
      })
    }
    return { success: true, message: t("If an account exists for that email, you will receive a reset link. Check your inbox and spam folder.", "Falls ein Konto zu dieser E-Mail-Adresse existiert, erhältst du einen Link. Prüfe auch deinen Spamordner.") }
  } catch {
    return { success: false, message: t("We could not request a reset link. Please wait a few minutes and try again.", "Der Link konnte nicht angefordert werden. Versuche es in einigen Minuten erneut.") }
  }
}

export async function resetCustomerPassword(_previous: RecoveryState, form: FormData): Promise<RecoveryState> {
  const { country, t } = await market()
  const token = String(form.get("token") ?? "")
  const password = String(form.get("password") ?? "")
  if (password.length < 12 || password.length > 128) return { success: false, message: t("Use a password between 12 and 128 characters.", "Verwende ein Passwort mit 12 bis 128 Zeichen.") }
  if (password !== form.get("confirm_password")) return { success: false, message: t("The passwords do not match.", "Die Passwörter stimmen nicht überein.") }
  if (!token || token.length > 8192) return { success: false, message: t("This reset link is invalid. Request a new link.", "Dieser Link ist ungültig. Fordere einen neuen an.") }
  try {
    await sdk.auth.updateProvider("customer", "emailpass", { password }, token)
    await removeAuthToken()
  } catch {
    return { success: false, message: t("This link has expired, was already used, or could not be verified. Request a new reset link.", "Der Link ist abgelaufen, wurde bereits verwendet oder konnte nicht geprüft werden. Fordere einen neuen an.") }
  }
  // Finish recovery with an explicit navigation after clearing the old cookie.
  // This also removes password fields and the consumed token from the page.
  redirect(`/${/^[a-z]{2}$/.test(country) ? country : "ng"}/account?password=updated`)
}
