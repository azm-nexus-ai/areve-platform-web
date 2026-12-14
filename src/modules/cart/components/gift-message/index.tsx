"use client"

import { useText } from "@lib/language"
import { Copy } from "@lib/language"
import { saveGiftMessage } from "@lib/data/gift-message"
import { useState, useTransition } from "react"
import GiftNotePreview from "../gift-note-preview"

type Props = { initialValue?: string }

export default function GiftMessage({ initialValue = "" }: Props) {
  const t = useText()
  const [message, setMessage] = useState(initialValue)
  const [savedMessage, setSavedMessage] = useState(initialValue.trim())
  const [isPending, startTransition] = useTransition()
  const [feedback, setFeedback] = useState("")
  const [error, setError] = useState("")

  const save = () => {
    setError("")
    setFeedback("")
    startTransition(async () => {
      try {
        await saveGiftMessage(message)
        setSavedMessage(message.trim())
        setFeedback("Gift message saved.")
      } catch {
        setError("Could not save your gift message. Please try again.")
      }
    })
  }

  return (
    <section aria-labelledby="gift-message-heading" className="border border-semantic-border-subtle bg-semantic-surface-canvas p-5">
      <h2 id="gift-message-heading" className="font-serif text-2xl text-semantic-text-primary"><Copy en="Add a gift message" de="Grußkarte hinzufügen" /></h2>
      <p className="mt-2 text-sm leading-6 text-semantic-text-muted"><Copy en="Optional. We’ll include your message with your order." de="Wenn du möchtest, legen wir deiner Bestellung eine persönliche Nachricht bei." /></p>
      <label htmlFor="gift-message" className="mt-4 block text-sm font-semibold text-semantic-text-primary"><Copy en="Your message" de="Deine Nachricht" /></label>
      <textarea
        id="gift-message"
        value={message}
        onChange={(event) => { setMessage(event.target.value); setFeedback(""); setError("") }}
        disabled={isPending}
        maxLength={250}
        rows={4}
        placeholder={t("Write a note for the recipient", "Schreibe einen persönlichen Gruß")}
        className="mt-2 w-full border border-semantic-border-strong bg-transparent p-3 text-base text-semantic-text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-semantic-focus"
      />
      <div className="mt-2 flex items-center justify-between gap-3">
        <span className="text-xs text-semantic-text-muted">{message.length}/250</span>
        <button
          type="button"
          onClick={save}
          disabled={isPending}
          className="inline-flex min-h-11 items-center bg-semantic-action-primary px-5 text-sm font-semibold text-semantic-action-primaryText disabled:opacity-60"
        >
          {isPending ? t("Saving…", "Wird gespeichert…") : t("Save message", "Nachricht speichern")}
        </button>
      </div>
      {feedback && <p role="status" className="mt-2 text-sm text-semantic-text-accent">{feedback}</p>}
      {error && <p role="alert" className="mt-2 text-sm text-semantic-text-error">{error}</p>}
      <GiftNotePreview message={message} saved={message.trim() === savedMessage} />
    </section>
  )
}
