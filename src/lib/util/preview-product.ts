import type { HttpTypes } from "@medusajs/types"

const studies: Record<string, { image: string; english: string; german: string }> = {
  "sample-duvet-set": {
    image: "linen",
    english: "A study in soft folds, warm ivory and the stillness of a room at dawn.",
    german: "Sanfte Falten und warme Elfenbeintöne für einen ruhigen Start in den Tag.",
  },
  "sample-reed-diffuser": {
    image: "vessel",
    english: "Explore two fragrance directions for a familiar room, from warm oud and amber to white tea.",
    german: "Zwei Duftwelten für dein Zuhause, von warmem Oud und Amber bis zu weißem Tee.",
  },
  "sample-gift-box": {
    image: "gift",
    english: "A welcoming gesture for a new home, with room for a personal note.",
    german: "Ein Willkommensgruß zum Einzug, mit Platz für eine persönliche Nachricht.",
  },
  "review-arc-bowl": {
    image: "vessel",
    english: "A serving piece for a shared table.",
    german: "Eine großzügig geschwungene Servierschale für gemeinsame Mahlzeiten.",
  },
  "review-quiet-vase": {
    image: "vessel",
    english: "A small study in proportion and shadow.",
    german: "Ein Spiel mit Proportionen und Schatten. Ein einzelner Zweig findet hier seinen Platz.",
  },
  "review-towel-set": {
    image: "linen",
    english: "A study of everyday bath textiles.",
    german: "Weiche Badtextilien in warmen Tönen für die kleinen Rituale des Alltags.",
  },
}

/** Illustrations are for known sample records only. Merchant photography and
 * production data are never backfilled with concept artwork. */
export function previewProduct(product: HttpTypes.StoreProduct): HttpTypes.StoreProduct {
  if (process.env.VERCEL_ENV !== "preview" && process.env.AREVE_REVIEW_MODE !== "local") return product
  const study = studies[product.handle]
  if (!study || !(product.metadata?.review_sample === true || product.title?.startsWith("Sample "))) return product
  const url = product.thumbnail || product.images?.[0]?.url || `/brand/study-${study.image}.svg`
  return {
    ...product,
    thumbnail: url,
    images: product.images?.length ? product.images : [{ id: product.id + "-study", url } as HttpTypes.StoreProductImage],
    description: product.description && !product.description.startsWith("Placeholder")
      ? product.description : study.english + "\n\nIllustrated sample for preview only. No goods will be shipped.",
    metadata: {
      ...product.metadata,
      description_de: product.metadata?.description_de || study.german + "\n\nIllustratives Testprodukt. Es wird keine Ware versendet.",
    },
  }
}
