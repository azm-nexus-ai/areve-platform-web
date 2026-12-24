import { Copy } from "@lib/language"
import { Heading } from "@medusajs/ui"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import React from "react"

const Help = () => {
  return (
    <div className="mt-6">
      <Heading level="h2" className="text-base-semi"><Copy en="Need help?" de="Brauchst du Hilfe?" /></Heading>
      <div className="text-base-regular my-2">
        <ul className="gap-y-2 flex flex-col">
          <li>
            <LocalizedClientLink href="/delivery"><Copy en="Delivery information" de="Versandinformationen" /></LocalizedClientLink>
          </li>
          <li>
            <LocalizedClientLink href="/returns">
              <Copy en="Returns & Exchanges" de="Rückgabe und Umtausch" />
            </LocalizedClientLink>
          </li>
        </ul>
      </div>
    </div>
  )
}

export default Help
