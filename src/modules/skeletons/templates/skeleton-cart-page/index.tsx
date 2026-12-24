import { Copy } from "@lib/language"

export default function SkeletonCartPage() {
  return (
    <main id="main-content" className="content-container py-10 small:py-16" aria-busy="true">
      <h1 className="mb-8 font-serif text-4xl text-semantic-text-primary">
        <Copy en="Your cart" de="Dein Warenkorb" />
      </h1>
      <p className="sr-only" role="status">
        <Copy en="Loading your cart…" de="Dein Warenkorb wird geladen…" />
      </p>
      <div
        aria-hidden="true"
        className="grid grid-cols-1 gap-10 motion-safe:animate-pulse small:grid-cols-[minmax(0,1fr)_360px] small:gap-12"
      >
        <div className="space-y-8">
          <div className="h-24 bg-semantic-surface-muted" />
          <div className="flex items-center gap-4">
            <div className="h-24 w-20 shrink-0 bg-semantic-surface-muted" />
            <div className="flex-1 space-y-3">
              <div className="h-4 w-3/4 bg-semantic-surface-muted" />
              <div className="h-4 w-1/2 bg-semantic-surface-muted" />
            </div>
          </div>
          <div className="h-40 bg-semantic-surface-muted" />
        </div>
        <div className="h-72 bg-semantic-surface-muted" />
      </div>
    </main>
  )
}
