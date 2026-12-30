"use client"

import { Copy, useText } from "@lib/language"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Accordion from "./accordion"

type Props = { product: HttpTypes.StoreProduct }

const asText = (value: unknown): string | null =>
  typeof value === "string" && value.trim()
    ? value
    : typeof value === "number" && Number.isFinite(value)
      ? String(value)
      : null

export default function ProductTabs({ product }: Props) {
  const t = useText()
  const metadata = product.metadata || {}
  const fields = [
    { label: t("Care instructions", "Pflegehinweise"), value: asText(metadata.care_instructions) },
    { label: t("What's in the box", "Lieferumfang"), value: asText(metadata.whats_in_the_box) },
    { label: t("Scent notes", "Duftnoten"), value: asText(metadata.scent_notes) },
    { label: t("Thread count", "Fadendichte"), value: asText(metadata.thread_count) },
    { label: t("Delivery note", "Versandhinweis"), value: asText(metadata.delivery_note) },
  ].filter((item): item is { label: string; value: string } => Boolean(item.value))

  return (
    <div className="w-full text-semantic-text-primary">
      <Accordion type="multiple">
        {(product.material || fields.length > 0 || metadata.gift_ready === true) && <Accordion.Item title={t("Details & care", "Details und Pflege")} headingSize="medium" value="details">
          <div className="space-y-4 py-5 text-sm leading-6">
            {product.material && <p><strong><Copy en="Material:" de="Material" /></strong> {product.material}</p>}
            {metadata.gift_ready === true && <p><Copy en="Gift-ready" de="Als Geschenk geeignet" /></p>}
            {fields.map(({ label, value }) => (
              <div key={label}>
                <strong>{label}</strong>
                <p className="whitespace-pre-line text-semantic-text-muted">{value}</p>
              </div>
            ))}
          </div>
        </Accordion.Item>}
        <Accordion.Item title={t("Delivery & returns", "Versand und Rückgabe")} headingSize="medium" value="delivery">
          <div className="space-y-3 py-5 text-sm leading-6 text-semantic-text-muted">
            <p><Copy en="Delivery options and fees are confirmed at checkout. Please check the current information before placing an order." de="Versandarten und Kosten werden an der Kasse angezeigt. Prüfe sie bitte vor deiner Bestellung." /></p>
            <p>
              <LocalizedClientLink href="/delivery" className="underline underline-offset-4"><Copy en="Delivery information" de="Versandinformationen" /></LocalizedClientLink>
              {" · "}
              <LocalizedClientLink href="/returns" className="underline underline-offset-4"><Copy en="Returns information" de="Rückgabeinformationen" /></LocalizedClientLink>
            </p>
          </div>
        </Accordion.Item>
      </Accordion>
    </div>
  )
}
