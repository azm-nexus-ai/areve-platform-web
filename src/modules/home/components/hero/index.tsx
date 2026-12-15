import { market } from "@lib/market"
import { Copy } from "@lib/language"
import Image from "next/image"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import type { StorefrontContent } from "@lib/util/areve-config"
import GiftStudy from "../gift-study"

export default async function Hero({ content }: { content: StorefrontContent["hero"] }) {
  const { t } = await market()
  const isDefault = ["Objects for considered living", "Heritage, Refined for Modern Living."].includes(content.headline)
  return (
    <section aria-label={t("AREVÉ home introduction", "Willkommen bei AREVÉ")} className="border-b border-semantic-border-subtle">
      <div className="content-container showcase">
        <div className="showcase-copy hero-copy flex min-w-0 flex-col justify-center py-9 small:py-16">
          <p className="eyebrow mb-7 text-areve-walnut">Culture, Refined.</p>
          <h1 className="max-w-xl font-serif text-[1em] font-normal leading-[1.12] tracking-[-0.025em]">
            {isDefault ? <><Copy en="Heritage, refined" de="Tradition, neu" /><br /><Copy en="for modern living." de="gedacht für heute." /></> : content.headline}
          </h1>
          <p className="mb-9 mt-6 max-w-md text-[15px] font-light leading-7 text-areve-walnut small:text-base">
            {isDefault ? t("Objects, spaces and everyday rituals. Inspired by Arewa heritage. Considered for the way we live today.", "Objekte für dein Zuhause und die kleinen Rituale des Alltags. Inspiriert von der Kultur Arewas.") : content.subheadline}
          </p>
          <div className="flex flex-wrap items-center text-base gap-x-5 gap-y-3">
            {content.cta_link.startsWith("/")
              ? <LocalizedClientLink href={content.cta_link} className="brand-button !gap-4 !px-5 !tracking-[0.12em] small:!px-7">{isDefault ? t("Explore the collection", "Kollektion entdecken") : content.cta_label}<span aria-hidden="true">↗</span></LocalizedClientLink>
              : <a href={content.cta_link} target="_blank" rel="noopener noreferrer" className="brand-button !gap-4 !px-5 !tracking-[0.12em] small:!px-7">{content.cta_label}<span aria-hidden="true">↗</span></a>}
            <LocalizedClientLink href="/world" className="brand-link !gap-3 !tracking-[0.1em] text-areve-walnut"><Copy en="Our story" de="Unsere Geschichte" /> <span aria-hidden="true">→</span></LocalizedClientLink>
          </div>
          <p className="eyebrow mt-12 hidden text-areve-walnut small:block"><Copy en="Rooted in heritage. Made for today." de="In der Tradition verwurzelt. Für heute gemacht." /></p>
        </div>
        {content.image_url ? <div className="relative min-h-[460px] small:min-h-[590px]"><Image src={content.image_url} alt="" fill priority sizes="(max-width: 767px) 100vw, (min-width: 1440px) 672px, 50vw" className="object-cover" unoptimized /></div> : <GiftStudy />}
      </div>
    </section>
  )
}
