"use client"

import { useSearchParams } from "next/navigation"
import { HttpTypes } from "@medusajs/types"
import Image from "next/image"
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react"
import { Copy, useText } from "@lib/language"
import { useRef, useState, type TouchEvent } from "react"

type Props = { images: HttpTypes.StoreProductImage[]; title: string }

export default function ImageGallery({ images, title, variants }: Props & { variants: Record<string, string[]> }) {
  const id = useSearchParams().get("v_id")
  const ids = id ? variants[id] : undefined
  const views = Array.isArray(ids) ? images.filter(image => ids.includes(image.id)) : []
  return <GalleryViews key={id ?? "default"} title={title} images={views.length ? views : images} />
}

function GalleryViews({ images, title }: Props) {
  const t = useText()
  const [zoom, setZoom] = useState(false)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [failed, setFailed] = useState<string[]>([])
  const selected = images[selectedIndex] || images[0]

  const move = (delta: number) => setSelectedIndex(index => (index + images.length + delta) % images.length)
  const swipe = {
    onTouchStart(event: TouchEvent) {
      const first = event.touches[0]
      touch.current = event.touches.length === 1 ? { x: first.clientX, y: first.clientY } : null
    },
    onTouchCancel() { touch.current = null },
    onTouchEnd(event: TouchEvent) {
      const start = touch.current
      touch.current = null
      if (!start || images.length < 2 || event.touches.length) return
      const deltaX = event.changedTouches[0].clientX - start.x
      const deltaY = event.changedTouches[0].clientY - start.y
      if (Math.abs(deltaX) > Math.max(40, Math.abs(deltaY) * 1.5)) move(deltaX < 0 ? 1 : -1)
    },
  }

  if (!selected?.url) {
    return (
      <div className="flex aspect-[4/5] w-full items-center justify-center bg-semantic-surface-muted text-sm text-semantic-text-muted" role="img" aria-label="Product image unavailable">
        <Copy en="Image unavailable" de="Bild nicht verfügbar" />
      </div>
    )
  }

  return (
    <div role="group" aria-label={t("Product gallery", "Produktgalerie")}>
      <div {...swipe} className="relative touch-pan-y aspect-[4/5] w-full overflow-hidden bg-semantic-surface-muted">
        {failed.includes(selected.url) ? <div role="img" aria-label={`${title}: image unavailable`} className="flex h-full items-center justify-center p-8 text-sm text-semantic-text-muted"><Copy en="Image unavailable" de="Bild nicht verfügbar" /></div> : <Image
          src={selected.url}
          alt={`${title} — view ${selectedIndex + 1} of ${images.length}`}
          onError={() => setFailed(current => current.includes(selected.url) ? current : [...current, selected.url])}
          fill
          priority
          fetchPriority="high"
          quality={75}
          sizes="(max-width: 1023px) 100vw, 55vw"
          className="object-cover"
        />}
        {!failed.includes(selected.url) && <button type="button" onClick={() => setZoom(true)}
          aria-label={t("Enlarge image", "Bild vergrößern")} aria-haspopup="dialog"
          className="absolute inset-0 flex cursor-zoom-in items-end justify-end p-3 focus-visible:outline-offset-[-4px]">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-areve-ivory/95 text-2xl" aria-hidden="true">＋</span>
        </button>}
      </div>
      <Dialog open={zoom} onClose={() => setZoom(false)} className="fixed inset-0 z-[110]">
        <DialogPanel className="flex h-full flex-col bg-areve-ivory p-4 small:p-8"
          onKeyDown={event => {
            if (event.key === "ArrowLeft") move(-1)
            if (event.key === "ArrowRight") move(1)
          }}>
          <div className="flex items-center justify-between gap-5">
            <DialogTitle className="font-serif text-xl">{title}</DialogTitle>
            <button type="button" className="h-11 w-11 shrink-0 text-2xl" onClick={() => setZoom(false)} aria-label={t("Close gallery", "Galerie schließen")}>×</button>
          </div>
          <div className="relative min-h-0 flex-1" {...swipe}>
            {failed.includes(selected.url) ? <p role="status">{t("Image unavailable", "Bild nicht verfügbar")}</p> :
              <Image fill src={selected.url} alt={title} className="object-contain" sizes="100vw" quality={75}
                onError={() => setFailed(current => [...current, selected.url])} />}
          </div>
          {images.length > 1 && <div className="flex items-center justify-center gap-6">
            <button className="h-11 w-11" type="button" aria-label={t("Previous image", "Vorheriges Bild")} onClick={() => move(-1)}>←</button>
            <span aria-live="polite">{selectedIndex + 1} / {images.length}</span>
            <button className="h-11 w-11" type="button" aria-label={t("Next image", "Nächstes Bild")} onClick={() => move(1)}>→</button>
          </div>}
        </DialogPanel>
      </Dialog>
      {images.length > 1 && (
        <div className="mt-3 grid grid-cols-5 gap-2" role="group" aria-label={t("Choose a product image", "Produktbild auswählen")}>
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setSelectedIndex(index)}
              aria-label={t(`Show product image ${index + 1}`, `Produktbild ${index + 1} anzeigen`)}
              aria-pressed={selectedIndex === index}
              className={`relative aspect-[4/5] min-h-11 overflow-hidden border-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-semantic-focus ${selectedIndex === index ? "border-semantic-border-strong" : "border-transparent"}`}
            >
              {image.url && !failed.includes(image.url) ? <Image src={image.url} alt="" fill quality={75} sizes="(max-width: 1023px) 20vw, 100px" onError={() => setFailed(current => current.includes(image.url) ? current : [...current, image.url])} className="object-cover" /> : <span aria-hidden="true" className="flex h-full items-center justify-center bg-semantic-surface-muted p-1 text-xs text-semantic-text-muted">View {index + 1}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
