"use client"

import { useText } from "@lib/language"
import { useActionState, useEffect, useRef, useState } from "react"
import { requestPasswordReset, resetCustomerPassword } from "@lib/data/password-recovery"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import Input from "@modules/common/components/input"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

const initialState = { success: false, message: "" }

export function RequestPasswordReset({ email = "" }: { email?: string }) {
  const t = useText()
  const [state, action] = useActionState(requestPasswordReset, initialState)
  return <form action={action} className="w-full max-w-md space-y-5">
    <Input label={t("Email", "E-Mail-Adresse")} name="email" type="email" autoComplete="email" defaultValue={email} maxLength={254} required />
    <p className="text-sm text-semantic-text-muted">{t("We will email a link that expires in 15 minutes.", "Der Link in der E-Mail ist 15 Minuten gültig.")}</p>
    {state.message && <p role={state.success ? "status" : "alert"} className="text-sm">{state.message}</p>}
    <SubmitButton className="w-full">{t("Send reset link", "Link anfordern")}</SubmitButton>
  </form>
}

export function ResetPassword() {
  const t = useText()
  const loaded = useRef(false)
  const [token, setToken] = useState<string | null>(null)
  const [state, action] = useActionState(resetCustomerPassword, initialState)
  useEffect(() => {
    if (loaded.current) return
    loaded.current = true
    const value = new URLSearchParams(window.location.hash.slice(1)).get("token") ?? ""
    setToken(value)
    // Keep credentials out of browser history and subsequent navigation.
    window.history.replaceState(null, "", window.location.pathname)
  }, [])
  if (token === null) return <p role="status">{t("Checking your reset link…", "Link wird geprüft…")}</p>
  if (state.success) return <div className="space-y-5"><p role="status">{state.message}</p><LocalizedClientLink className="underline" href="/account">{t("Sign in", "Anmelden")}</LocalizedClientLink></div>
  if (!token) return <div className="space-y-5"><p role="alert">{t("This reset link is missing or has already been opened. Request a new link.", "Der Link fehlt oder wurde bereits geöffnet. Fordere einen neuen Link an.")}</p><LocalizedClientLink className="underline" href="/forgot-password">{t("Request a new reset link", "Neuen Link anfordern")}</LocalizedClientLink></div>
  return <form action={action} className="w-full max-w-md space-y-5">
    <input type="hidden" name="token" value={token} />
    <Input label={t("New password", "Neues Passwort")} name="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required />
    <Input label={t("Confirm password", "Passwort bestätigen")} name="confirm_password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required />
    <p className="text-sm text-semantic-text-muted">{t("Use 12–128 characters. A long, unique passphrase works well.", "Verwende ein eigenes Passwort mit 12 bis 128 Zeichen.")}</p>
    {state.message && <p role="alert" className="text-sm">{state.message}</p>}
    <SubmitButton className="w-full">{t("Update password", "Passwort ändern")}</SubmitButton>
    <LocalizedClientLink className="block underline text-sm" href="/forgot-password">{t("Request a new reset link", "Neuen Link anfordern")}</LocalizedClientLink>
  </form>
}
