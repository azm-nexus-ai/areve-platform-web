"use client"

import { Copy } from "@lib/language"
import Image from "next/image"
import { useId, useState } from "react"
import styles from "./preview.module.css"

/** A paper study rendered with CSS depth; no canvas, animation loop or model download. */
export default function GiftNotePreview({ message, saved }: { message: string; saved: boolean }) {
  const [reverse, setReverse] = useState(false)
  const cardId = useId()
  return (
    <figure className={styles.preview} aria-label="Gift card preview">
      <div className={styles.heading}><span><Copy en="Words worth keeping" de="Worte, die bleiben" /></span><span>Message preview</span></div>
      <div className={styles.stage}>
        <div id={cardId} className={styles.card} data-reverse={reverse} aria-hidden="true" data-testid="gift-note-card">
          <div className={`${styles.face} ${styles.front}`}>
            <Image src="/brand/icon-charcoal.svg" width={25} height={28} alt="" />
            <p className={styles.message}>{message.trim() || "Your words, thoughtfully given."}</p>
            <span className={styles.signature}>Culture, Refined.</span>
          </div>
          <div className={`${styles.face} ${styles.back}`}>
            <Image src="/brand/wordmark-warm-ivory.svg" width={145} height={42} alt="" />
            <span><Copy en="For the moments that matter." de="Für die Momente, die zählen." /></span>
          </div>
        </div>
      </div>
      <figcaption className={styles.caption}>
        <span role="status">{saved ? (message.trim() ? "Message saved" : "No message added") : "Unsaved message"}<span className={styles.note}><Copy en="Illustrative card layout" de="Vorschau der Grußkarte" /></span></span>
        <button type="button" className={styles.turn} onClick={() => setReverse(value => !value)}
          aria-controls={cardId} aria-pressed={reverse} aria-label="Turn gift card over">
          {reverse ? "Read your note" : "Turn the card"}<span aria-hidden="true">↶</span>
        </button>
      </figcaption>
    </figure>
  )
}
