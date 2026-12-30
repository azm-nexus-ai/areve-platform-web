import { Copy } from "@lib/language"
import { Heading, Text } from "@medusajs/ui"

import InteractiveLink from "@modules/common/components/interactive-link"

const EmptyCartMessage = () => {
  return (
    <div className="flex min-h-[50vh] flex-col items-start justify-center py-16 small:py-24" data-testid="empty-cart-message">
      <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-semantic-text-accent"><Copy en="Considered additions" de="Für dich ausgewählt" /></p>
      <Heading
        level="h2"
        className="font-serif text-4xl small:text-5xl"
      >
        <Copy en="Your basket awaits" de="Dein Warenkorb ist leer" />
      </Heading>
      <Text className="text-base-regular mt-4 mb-6 max-w-[32rem]">
        <Copy en="Discover pieces for everyday rituals and thoughtful gifts. Your selections will appear here." de="Entdecke besondere Stücke für deinen Alltag und Geschenke für deine Liebsten. Deine Auswahl erscheint hier." />
      </Text>
      <div>
        <InteractiveLink href="/store"><Copy en="Explore products" de="Produkte entdecken" /></InteractiveLink>
      </div>
    </div>
  )
}

export default EmptyCartMessage
