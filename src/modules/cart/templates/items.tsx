import { Copy } from "@lib/language"
import repeat from "@lib/util/repeat"
import { HttpTypes } from "@medusajs/types"
import { Heading, Table } from "@medusajs/ui"

import Item from "@modules/cart/components/item"
import SkeletonLineItem from "@modules/skeletons/components/skeleton-line-item"

type ItemsTemplateProps = {
  cart?: HttpTypes.StoreCart
}

const ItemsTemplate = ({ cart }: ItemsTemplateProps) => {
  const items = cart?.items
  return (
    <div>
      <div className="pb-3 flex items-center">
        <Heading level="h2" className="font-serif text-2xl"><Copy en="Your selections" de="Deine Auswahl" /></Heading>
      </div>
      <Table>
        <Table.Header className="border-t-0">
          <Table.Row className="text-ui-fg-subtle txt-medium-plus">
            <Table.HeaderCell className="!pl-0"><span className="sr-only"><Copy en="Product image" de="Produktbild" /></span></Table.HeaderCell>
            <Table.HeaderCell><Copy en="Item" de="Artikel" /></Table.HeaderCell>
            <Table.HeaderCell><Copy en="Quantity" de="Anzahl" /></Table.HeaderCell>
            <Table.HeaderCell className="hidden small:table-cell">
              <Copy en="Price" de="Preis" />
            </Table.HeaderCell>
            <Table.HeaderCell className="!pr-0 text-right">
              <Copy en="Total" de="Gesamtsumme" />
            </Table.HeaderCell>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {items
            ? items
                .sort((a, b) => {
                  return (a.created_at ?? "") > (b.created_at ?? "") ? -1 : 1
                })
                .map((item) => {
                  return (
                    <Item
                      key={item.id}
                      item={item}
                      currencyCode={cart?.currency_code}
                    />
                  )
                })
            : repeat(5).map((i) => {
                return <SkeletonLineItem key={i} />
              })}
        </Table.Body>
      </Table>
    </div>
  )
}

export default ItemsTemplate
