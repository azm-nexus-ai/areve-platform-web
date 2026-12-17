import { market } from "@lib/market"
import { Metadata } from "next"

import OrderOverview from "@modules/account/components/order-overview"
import { redirect } from "next/navigation"
import { listOrderPage } from "@lib/data/orders"
import { Pagination } from "@modules/store/components/pagination"

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await market()
  return { title: t("Orders", "Bestellungen"), description: t("Overview of your previous orders.", "Deine bisherigen Bestellungen im Überblick.") }
}

export default async function Orders({ searchParams, params }: { searchParams: Promise<{ page?: string }>; params: Promise<{ countryCode: string }> }) {
  const [query, { countryCode }] = await Promise.all([searchParams, params])
  const requested = Number(query.page ?? "1")
  const page = Number.isSafeInteger(requested) && requested > 0 && requested <= 1000 ? requested : 1
  const { orders, count } = await listOrderPage(10, (page - 1) * 10)
  const totalPages = Math.max(1, Math.ceil(count / 10))
  if (page > totalPages || (query.page && String(page) !== query.page)) redirect(`/${countryCode}/account/orders?page=${Math.min(page, totalPages)}`)

  const { t } = await market()
  return (
    <div className="w-full" data-testid="orders-page-wrapper">
      <div className="mb-8 flex flex-col gap-y-4">
        <h1 className="font-serif text-4xl small:text-5xl">{t("Orders", "Bestellungen")}</h1>
        <p className="text-base-regular">{t("View orders placed while signed in and follow their status. For help with a guest order, return or exchange, contact AREVÉ with your order number.", "Verfolge deine Bestellungen. Bei Fragen zu einer Gastbestellung, einer Rückgabe oder einem Umtausch hilft dir unser Team mit der Bestellnummer weiter.")}</p>
      </div>
      <div>
        <OrderOverview orders={orders} />
        {totalPages > 1 && <Pagination page={page} totalPages={totalPages} label={t("Order pages", "Bestellseiten")} />}
      </div>
    </div>
  )
}
