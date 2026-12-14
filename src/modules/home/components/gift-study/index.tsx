"use client"

import { useText } from "@lib/language"
import Image from "next/image"
import { CSSProperties, PointerEvent, useId, useRef, useState } from "react"
import styles from "./study.module.css"

const tones = [
  { name: "Walnut", value: "#604A3A", shade: "#453328", inverse: true },
  { name: "Warm Ivory", value: "#F2EDE3", shade: "#D8C8B0", inverse: false },
  { name: "Deep Botanical", value: "#35453B", shade: "#26342C", inverse: true },
] as const

/** CSS perspective renders a real six-face object without a canvas, render loop,
 * model downloads or a graphics dependency. Motion only follows explicit input.
 */
export default function GiftStudy() {
  const t = useText()
  const descriptionId = useId()
  const [open, setOpen] = useState(false)
  const [tone, setTone] = useState(0)
  const [angle, setAngle] = useState(-28)
  const [tilt, setTilt] = useState(-26)
  const [dragging, setDragging] = useState(false)
  const drag = useRef<{ pointerId: number; x: number; y: number; angle: number; tilt: number } | null>(null)
  const selected = tones[tone]
  const toneName = (index: number) => t(tones[index].name, ["Walnuss", "Elfenbein", "Tiefgrün"][index])
  const vars = { "--box-tone": selected.value, "--box-shade": selected.shade, "--box-tilt": `${tilt}deg`, "--box-angle": `${angle}deg` } as CSSProperties
  const endDrag = () => { drag.current = null; setDragging(false) }
  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0) return
    drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, angle, tilt }
    event.currentTarget.setPointerCapture(event.pointerId)
    setDragging(true)
  }
  const turn = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId !== event.pointerId) return
    if (event.pointerType === "mouse") setTilt(Math.max(-40, Math.min(-12, drag.current.tilt - (event.clientY - drag.current.y) * .18)))
    setAngle(Math.max(-58, Math.min(32, drag.current.angle + (event.clientX - drag.current.x) * .35)))
  }

  return (
    <figure className={styles.study} style={vars} aria-label={t("Interactive AREVÉ packaging study", "Interaktive AREVÉ-Geschenkverpackung")}>
      <div className={styles.arch} aria-hidden="true" />
      <div className={styles.caption}><span className="eyebrow">{t("The Modern Heirloom", "Kostbares weitergeben")}</span><span>{t("01 — A study in giving", "01 — Die Kunst des Schenkens")}</span></div>
      <div className={styles.stage} aria-hidden="true" data-testid="gift-study" data-open={open} data-dragging={dragging}
        onPointerDown={startDrag} onPointerMove={turn} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag}>
        <div className={styles.shadow} />
        <div className={styles.box} data-dragging={dragging}>
          <div className={`${styles.face} ${styles.front}`} />
          <div className={`${styles.face} ${styles.back}`} />
          <div className={`${styles.face} ${styles.left}`} />
          <div className={`${styles.face} ${styles.right}`} />
          <div className={`${styles.face} ${styles.bottom}`} />
          <div className={styles.interior}>
            <div className={styles.tissue} />
            <div className={styles.note}>
              <Image src="/brand/icon-charcoal.svg" alt="" width={28} height={30} loading="eager" />
              <span>{t("For someone", "Für einen")}<br />{t("worth remembering.", "besonderen Menschen.")}</span>
              <span className={styles.noteRule} />
              <span className={styles.signature}>Culture, Refined.</span>
            </div>
          </div>
          <div className={styles.lid} data-open={open}>
            <div className={styles.lidTop}>
              <Image src={`/brand/wordmark-${selected.inverse ? "warm-ivory" : "charcoal"}.svg`} alt="" width={150} height={42} loading="eager" />
            </div>
            <div className={`${styles.face} ${styles.lidFront}`} />
            <div className={`${styles.face} ${styles.lidBack}`} />
            <div className={`${styles.face} ${styles.lidLeft}`} />
            <div className={`${styles.face} ${styles.lidRight}`} />
          </div>
        </div>
      </div>
      <div className={styles.controls}>
        <fieldset>
          <legend className="sr-only">{t("Explore the brand palette", "Verpackungsfarbe auswählen")}</legend>
          <div className="flex gap-1">
            {tones.map((item, index) => <button key={item.name} type="button" aria-label={t(`View ${item.name} packaging study`, `Verpackung in ${toneName(index)} ansehen`)}
              aria-pressed={tone === index} onClick={() => setTone(index)} className={styles.swatch}>
              <span style={{ backgroundColor: item.value }} />
            </button>)}
          </div>
        </fieldset>
        <div className="flex items-center gap-1">
          <button type="button" className={styles.rotate} aria-label={t("View from above", "Ansicht von oben")} aria-pressed={tilt === -40} onClick={() => setTilt(tilt === -40 ? -26 : -40)} title={t("View from above", "Ansicht von oben")}>
            <svg width="20" height="20" viewBox="0 0 24 24" className="mx-auto" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="M3 9 12 4 21 9 12 14Z M3 9V16L12 21 21 16V9 M12 14V21" />
            </svg>
          </button>
          <button type="button" className={styles.rotate} onClick={() => setAngle(value => Math.max(-58, value - 15))} disabled={angle <= -58} aria-label={t("Rotate packaging left", "Nach links drehen")}>↶</button>
          <button type="button" className={styles.open} onClick={() => setOpen(value => !value)} aria-expanded={open} aria-controls={descriptionId}>{open ? t("Close the box", "Schließen") : t("Lift the lid", "Öffnen")}<span aria-hidden="true">{open ? "−" : "+"}</span></button>
          <button type="button" className={styles.rotate} onClick={() => setAngle(value => Math.min(32, value + 15))} disabled={angle >= 32} aria-label={t("Rotate packaging right", "Nach rechts drehen")}>↷</button>
        </div>
      </div>
      <figcaption id={descriptionId} className={styles.description}>
        <span aria-live="polite">{toneName(tone)}. {open ? t("A personal note, revealed.", "Eine persönliche Nachricht.") : t("A considered object, beautifully given.", "Mit Bedacht ausgewählt und verpackt.")}</span>
        <span>{t("Packaging concept", "Designstudie")}</span>
      </figcaption>
    </figure>
  )
}
