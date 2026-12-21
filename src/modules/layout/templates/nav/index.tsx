import { market } from "@lib/market"
import { storefrontTarget } from "../../../../../storefront-target"
import { catalogueLabel } from "@lib/util/catalogue-label"
import { Copy } from "@lib/language"
import { listCategories } from "@lib/data/categories"
import { listRegions } from "@lib/data/regions"
import { listLocales } from "@lib/data/locales"
import { getLocale } from "@lib/data/locale-actions"
import { getAreveConfig } from "@lib/data/areve"
import { StoreRegion, HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import CartDropdown from "@modules/layout/components/cart-dropdown"
import SearchOverlay from "@modules/layout/components/search-overlay"
import SideMenu from "@modules/layout/components/side-menu"
import StoreHeader from "@modules/layout/components/store-header"

export default async function Nav({ cart }: { cart: HttpTypes.StoreCart | null }) {
  const { t } = await market()
  const target = storefrontTarget()
  const otherShop = target && process.env.AREVE_MARKET_LINKS === "true"
    ? target.country === "ng" ? "de" : "ng" : null
  const [regions, locales, currentLocale, categories, config] = await Promise.all([
    listRegions().then((regions: StoreRegion[]) => regions),
    listLocales(),
    getLocale(),
    listCategories(),
    getAreveConfig(),
  ])
  const topLevelCategories = categories.filter((category) => !category.parent_category)
  const announcement = config.content.announcement
  const cartAndAccount = (
    <>
      <LocalizedClientLink
        className="hidden text-xs font-medium uppercase tracking-[0.08em] hover:text-semantic-text-accent small:inline-flex"
        href="/account"
        data-testid="nav-account-link"
      >
        <Copy en="Account" de="Konto" />
      </LocalizedClientLink>
      <CartDropdown cart={cart} />
    </>
  )

  return (
    <header className="small:sticky small:inset-x-0 small:top-0 small:z-50">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-areve-ivory focus:p-4"><Copy en="Skip to content" de="Zum Inhalt" /></a>
      <div className="bg-semantic-surface-inverse px-4 py-2 text-center text-semantic-text-inverse">
        {announcement.enabled ? (
          announcement.link ? (
            announcement.link.startsWith("/") ? (
              <LocalizedClientLink href={announcement.link} className="text-sm underline-offset-4 hover:underline">
                {announcement.text}
              </LocalizedClientLink>
            ) : (
              <a href={announcement.link} rel="noopener noreferrer" target="_blank" className="text-sm underline-offset-4 hover:underline">
                {announcement.text}
              </a>
            )
          ) : (
            <p className="text-sm">{announcement.text}</p>
          )
        ) : (
          <p className="text-[10px] font-medium uppercase tracking-[0.22em]"><Copy en="Rooted in heritage. Refined for today." de="Aus Tradition. Für heute." /></p>
        )}
      </div>
      <div className="sticky inset-x-0 top-0 z-50 small:static">
        <StoreHeader
          menu={<SideMenu otherShop={otherShop} regions={regions} locales={locales} currentLocale={currentLocale} categories={categories} />}
          searchControl={<SearchOverlay key={currentLocale ?? "ng"} />}
          cart={cartAndAccount}
        />
      </div>
      {topLevelCategories.length > 0 && (
        <nav aria-label={t("Desktop product navigation", "Produktkategorien")} className="hidden border-b border-semantic-border-subtle bg-semantic-surface-canvas small:block">
          <div className="content-container flex min-h-11 items-center flex-wrap justify-center gap-x-5 gap-y-2 py-2 medium:gap-x-8 text-xs font-medium uppercase tracking-[0.08em] text-semantic-text-primary">
            <LocalizedClientLink href="/store" className="max-w-full break-words text-center hover:text-semantic-text-accent"><Copy en="Shop all" de="Alle Produkte" /></LocalizedClientLink>
            {topLevelCategories.slice(0,5).map((category) => (
              <LocalizedClientLink key={category.id} href={`/categories/${category.handle}`} className="max-w-full break-words text-center hover:text-semantic-text-accent">
                {catalogueLabel(category.name, t)}
              </LocalizedClientLink>
            ))}
            <LocalizedClientLink href="/world" className="max-w-full break-words text-center text-areve-walnut hover:underline underline-offset-4"><Copy en="The world of AREVÉ" de="Die Welt von AREVÉ" /></LocalizedClientLink>
          </div>
        </nav>
      )}
    </header>
  )
}
