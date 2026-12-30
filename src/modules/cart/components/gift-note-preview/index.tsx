"use client"

import { Copy, useText } from "@lib/language"
import Image from "next/image"
import { useId, useState } from "react"
import styles from "./preview.module.css"

/** A paper study rendered with CSS depth; no canvas, animation loop or model download. */
export default function GiftNotePreview({ message, saved }: { message: string; saved: boolean }) {
  const [reverse, setReverse] = useState(false)
  const cardId = useId()
  const t = useText()
  return (
    <figure className={styles.preview} aria-label={t("Gift card preview", "Vorschau der Grußkarte")}>
      <div className={styles.heading}><span><Copy en="Words worth keeping" de="Worte, die bleiben" /></span><span><Copy en="Message preview" de="Vorschau" /></span></div>
      <div className={styles.stage}>
        <div id={cardId} className={styles.card} data-reverse={reverse} aria-hidden="true" data-testid="gift-note-card">
          <div className={`${styles.face} ${styles.front}`}>
            <Image src="/brand/icon-charcoal.svg" width={25} height={28} alt="" />
            <p className={styles.message}>{message.trim() || t("Your words, thoughtfully given.", "Deine persönlichen Worte.")}</p>
            <span className={styles.signature}>Culture, Refined.</span>
          </div>
          <div className={`${styles.face} ${styles.back}`}>
            <Image src="/brand/wordmark-warm-ivory.svg" width={145} height={42} alt="" />
            <span><Copy en="For the moments that matter." de="Für die Momente, die zählen." /></span>
          </div>
        </div>
      </div>
      <figcaption className={styles.caption}>
        <span role="status">
          {saved
            ? (message.trim() ? t("Message saved", "Nachricht gespeichert") : t("No message added", "Keine Nachricht hinzugefügt"))
            : t("Unsaved message", "Nachricht noch nicht gespeichert")}
          <span className={styles.note}><Copy en="Illustrative card layout" de="Vorschau der Grußkarte" /></span>
        </span>
        <button type="button" className={styles.turn} onClick={() => setReverse(value => !value)}
          aria-controls={cardId} aria-pressed={reverse}>
          <Copy en="Turn the card" de="Karte wenden" /><span aria-hidden="true">↶</span>
        </button>
      </figcaption>
    </figure>
  )
}
