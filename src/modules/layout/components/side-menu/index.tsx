"use client"

import { catalogueLabel } from "@lib/util/catalogue-label"
import { useText } from "@lib/language"
import { Copy } from "@lib/language"
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react"
import { XMark } from "@medusajs/icons"
import { useState, type KeyboardEvent } from "react"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import CountrySelect from "../country-select"
import LanguageSelect from "../language-select"
import { HttpTypes } from "@medusajs/types"
import { Locale } from "@lib/data/locales"
import BrandMark from "@modules/common/components/brand-mark"

type SideMenuProps = {
  otherShop?: "ng" | "de" | null
  regions: HttpTypes.StoreRegion[] | null
  locales: Locale[] | null
  currentLocale: string | null
  categories: HttpTypes.StoreProductCategory[]
}

// Touch WebKit can skip links/buttons during native Tab navigation. Keep the
// modal's keyboard sequence explicit while retaining Headless UI's other guards.
function retainMenuFocus(event: KeyboardEvent<HTMLDivElement>) {
  if (event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey) return
  const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('a[href],button,input,select,textarea,[tabindex]'))
    .filter(element => element.tabIndex >= 0 && !element.matches(":disabled") && element.getClientRects().length > 0 && !element.closest('[inert],[aria-hidden="true"]'))
  if (!controls.length) return
  event.preventDefault()
  const current = controls.indexOf(document.activeElement as HTMLElement)
  const next = current < 0 ? (event.shiftKey ? controls.length - 1 : 0) : (current + (event.shiftKey ? -1 : 1) + controls.length) % controls.length
  controls[next].focus()
}

export default function SideMenu({ otherShop, regions, locales, currentLocale, categories }: SideMenuProps) {
  const t = useText()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const topLevelCategories = categories.filter(category => !category.parent_category)

  return <>
    <button type="button" data-testid="nav-menu-button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open}
      className="flex min-h-11 min-w-11 items-center text-xs font-medium uppercase tracking-[0.08em] hover:text-areve-walnut"><Copy en="Menu" de="Menü" /></button>
    <Dialog open={open} onClose={close} onKeyDown={retainMenuFocus} className="fixed inset-0 z-[100]">
      <div className="fixed inset-0 bg-areve-ink/40" aria-hidden="true" data-testid="side-menu-backdrop" />
      <div className="fixed inset-0 flex">
        <DialogPanel className="flex h-full w-[min(90vw,420px)] flex-col bg-areve-ivory text-areve-ink shadow-xl">
          <DialogTitle className="sr-only"><Copy en="Explore AREVÉ" de="AREVÉ entdecken" /></DialogTitle>
          <div className="flex items-center justify-between border-b border-areve-sand px-5 py-4">
            <BrandMark />
            <button type="button" autoFocus data-autofocus data-testid="close-menu-button" onClick={close} className="inline-flex min-h-11 min-w-11 items-center justify-center" aria-label={t("Close menu", "Menü schließen")}><XMark /></button>
          </div>
          <div className="flex flex-1 flex-col overflow-y-auto overscroll-contain px-5 py-6">
            <div className="mb-5 grid gap-3 border-b border-areve-sand pb-5">
              {regions && <CountrySelect regions={regions} />}
              {otherShop && (
                <a className="brand-link inline-flex min-h-11 items-center" rel="noreferrer"
                  href={otherShop === "de" ? "https://de.areve.cc/de" : "https://ng.areve.cc/ng"}>
                  {otherShop === "de" ? "Shop in Germany · EUR" : t("Shop in Nigeria · NGN", "Zum Shop für Nigeria · NGN")}
                </a>
              )}
              {!!locales?.length && <LanguageSelect locales={locales} currentLocale={currentLocale} onChanged={close} />}
            </div>
            <LocalizedClientLink href="/store" onClick={close} className="mb-4 flex min-h-11 items-center font-serif text-3xl hover:text-areve-walnut"><Copy en="Shop all" de="Alle Produkte" /></LocalizedClientLink>
            <nav aria-label={t("Product categories", "Produktkategorien")}>
              <ul className="divide-y divide-areve-sand">
                {topLevelCategories.map(category => <li key={category.id} className="py-2">
                  <LocalizedClientLink href={`/categories/${category.handle}`} onClick={close} className="flex min-h-11 items-center font-serif text-2xl hover:text-areve-walnut">{catalogueLabel(category.name, t)}</LocalizedClientLink>
                  {!!category.category_children?.length && <ul>
                    {category.category_children.map(child => <li key={child.id}>
                      <LocalizedClientLink href={`/categories/${child.handle}`} onClick={close} className="flex min-h-11 items-center text-sm text-areve-walnut hover:underline">{catalogueLabel(child.name, t)}</LocalizedClientLink>
                    </li>)}
                  </ul>}
                </li>)}
              </ul>
            </nav>
            <div className="mt-6 grid grid-cols-2 gap-x-3 border-t border-areve-sand pt-4 text-sm">
              <LocalizedClientLink href="/world" onClick={close} className="col-span-2 flex min-h-11 items-center"><Copy en="The world of AREVÉ" de="Die Welt von AREVÉ" /></LocalizedClientLink>
              <LocalizedClientLink href="/account" onClick={close} className="flex min-h-11 items-center"><Copy en="Account" de="Konto" /></LocalizedClientLink>
              <LocalizedClientLink href="/cart" onClick={close} className="flex min-h-11 items-center"><Copy en="Cart" de="Warenkorb" /></LocalizedClientLink>
            </div>
            <div className="mt-auto space-y-4 border-t border-areve-sand pt-6">
              <p className="text-xs text-areve-walnut">© {new Date().getFullYear()} <Copy en="AREVÉ. All rights reserved." de="AREVÉ. Alle Rechte vorbehalten." /></p>
            </div>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  </>
}
