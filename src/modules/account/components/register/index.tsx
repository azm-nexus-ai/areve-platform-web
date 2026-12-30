"use client"

import { useText } from "@lib/language"
import { useActionState } from "react"
import Input from "@modules/common/components/input"
import { LOGIN_VIEW } from "@modules/account/templates/login-template"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { signup } from "@lib/data/customer"

type Props = {
  setCurrentView: (view: LOGIN_VIEW) => void
}

const Register = ({ setCurrentView }: Props) => {
  const t = useText()
  const [message, formAction] = useActionState(signup, null)

  return (
    <div
      className="w-full flex flex-col items-start"
      data-testid="register-page"
    >
      <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-semantic-text-accent">{t("A considered connection", "Willkommen bei AREVÉ")}</p>
      <h1 className="mb-5 font-serif text-4xl small:text-5xl">
        {t("Create your AREVÉ account", "Erstelle dein AREVÉ-Konto")}
      </h1>
      <p className="mb-8 text-base leading-7 text-semantic-text-muted">
        {t("Keep your details close and follow the orders you place while signed in.", "Speichere deine Daten und behalte deine Bestellungen im Blick.")}
      </p>
      <form className="w-full flex flex-col" action={formAction}>
        <div className="flex flex-col w-full gap-y-4">
          <Input
            label={t("First name", "Vorname")}
            name="first_name"
            required
            autoComplete="given-name"
            data-testid="first-name-input"
          />
          <Input
            label={t("Last name", "Nachname")}
            name="last_name"
            required
            autoComplete="family-name"
            data-testid="last-name-input"
          />
          <Input
            label={t("Email", "E-Mail-Adresse")}
            name="email"
            required
            type="email"
            autoComplete="email"
            data-testid="email-input"
          />
          <Input
            label={t("Phone", "Telefonnummer")}
            name="phone"
            type="tel"
            autoComplete="tel"
            data-testid="phone-input"
          />
          <Input
            label={t("Password", "Passwort")}
            name="password"
            required
            type="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            data-testid="password-input"
          />
        </div>
        <p className="mt-2 text-sm">{t("Use a unique password of 12–128 characters.", "Verwende ein eigenes Passwort mit 12 bis 128 Zeichen.")}</p>
        <ErrorMessage error={message} data-testid="register-error" />
        <span className="text-center text-ui-fg-base text-small-regular mt-6">
          {t("Read our", "Lies unsere")}{" "}
          <LocalizedClientLink
            href="/privacy"
            className="underline"
          >
            {t("Privacy Policy", "Datenschutzerklärung")}
          </LocalizedClientLink>{" "}
          {t("and", "und")}{" "}
          <LocalizedClientLink
            href="/terms"
            className="underline"
          >
            {t("Terms of Use", "Nutzungsbedingungen")}
          </LocalizedClientLink>
          {" "}{t("before creating your account.", "vor der Registrierung.")}
        </span>
        <SubmitButton className="w-full mt-6" data-testid="register-button">
          {t("Join", "Konto erstellen")}
        </SubmitButton>
      </form>
      <span className="text-center text-ui-fg-base text-small-regular mt-6">
        {t("Already a member?", "Du hast schon ein Konto?")}{" "}
        <button
          onClick={() => setCurrentView(LOGIN_VIEW.SIGN_IN)}
          className="inline-flex min-h-11 items-center underline underline-offset-4"
        >
          {t("Sign in", "Anmelden")}
        </button>
        .
      </span>
    </div>
  )
}

export default Register
