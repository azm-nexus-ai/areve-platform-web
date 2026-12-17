import { useText } from "@lib/language"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { login } from "@lib/data/customer"
import { LOGIN_VIEW } from "@modules/account/templates/login-template"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import Input from "@modules/common/components/input"
import { useActionState } from "react"

type Props = {
  setCurrentView: (view: LOGIN_VIEW) => void
  resetComplete?: boolean
  registrationAvailable: boolean
}

const Login = ({ setCurrentView, resetComplete, registrationAvailable }: Props) => {
  const t = useText()
  const [message, formAction] = useActionState(login, null)

  return (
    <div
      className="w-full flex flex-col items-start"
      data-testid="login-page"
    >
      <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-semantic-text-accent">{t("Your AREVÉ account", "Dein AREVÉ-Konto")}</p>
      <h1 className="mb-5 font-serif text-4xl small:text-5xl">{t("Welcome back", "Willkommen zurück")}</h1>
      {resetComplete && <p role="status" className="mb-6 border-l-2 border-areve-botanical bg-areve-sand/30 p-4 text-sm leading-6">{t("Your password has been updated. Sign in with your new password.", "Dein Passwort wurde geändert. Melde dich mit deinem neuen Passwort an.")}</p>}
      <p className="mb-8 text-base leading-7 text-semantic-text-muted">
        {t("Your orders, saved addresses and personal details, all in one place.", "Hier findest du deine Bestellungen, gespeicherten Adressen und persönlichen Daten.")}
      </p>
      <form className="w-full" action={formAction}>
        <div className="flex flex-col w-full gap-y-4">
          <Input
            label={t("Email", "E-Mail-Adresse")}
            name="email"
            type="email"
            title={t("Enter a valid email address.", "Gib eine gültige E-Mail-Adresse ein.")}
            autoComplete="email"
            required
            data-testid="email-input"
          />
          <Input
            label={t("Password", "Passwort")}
            name="password"
            type="password"
            autoComplete="current-password"
            required
            data-testid="password-input"
          />
        </div>
        <ErrorMessage error={message} data-testid="login-error-message" />
        <SubmitButton data-testid="sign-in-button" className="w-full mt-6">
          {t("Sign in", "Anmelden")}
        </SubmitButton>
      </form>
      <LocalizedClientLink href="/forgot-password" className="mt-4 inline-flex min-h-11 items-center underline">{t("Forgot your password?", "Passwort vergessen?")}</LocalizedClientLink>
      {registrationAvailable ? <span className="text-center text-ui-fg-base text-small-regular mt-6">
        {t("Not a member?", "Noch kein Konto?")}{" "}
        <button
          onClick={() => setCurrentView(LOGIN_VIEW.REGISTER)}
          className="inline-flex min-h-11 items-center underline underline-offset-4"
          data-testid="register-button"
        >
          {t("Join us", "Registrieren")}
        </button>
        .
      </span> : <p className="mt-6 text-sm leading-6 text-semantic-text-muted">{t("New account registration is temporarily paused. Existing customers can still sign in.", "Die Registrierung ist vorübergehend geschlossen. Mit einem bestehenden Konto kannst du dich weiterhin anmelden.")}</p>}
    </div>
  )
}

export default Login
