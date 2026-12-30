type Label = { en: string; de: string }

const fulfillment: Record<string, Label> = {
  not_fulfilled: { en: "Awaiting packing", de: "Noch nicht verpackt" },
  partially_fulfilled: { en: "Partially packed", de: "Teilweise verpackt" },
  fulfilled: { en: "Packed, awaiting dispatch", de: "Verpackt, wartet auf Versand" },
  partially_shipped: { en: "Partially dispatched", de: "Teilweise versendet" },
  shipped: { en: "Dispatched", de: "Versendet" },
  partially_delivered: { en: "Partially delivered", de: "Teilweise zugestellt" },
  delivered: { en: "Delivered", de: "Zugestellt" },
  canceled: { en: "Delivery cancelled", de: "Lieferung storniert" },
}

const payment: Record<string, Label> = {
  not_paid: { en: "Not paid", de: "Noch nicht bezahlt" },
  awaiting: { en: "Awaiting payment", de: "Zahlung ausstehend" },
  authorized: { en: "Authorised", de: "Autorisiert" },
  partially_authorized: { en: "Partially authorised", de: "Teilweise autorisiert" },
  captured: { en: "Payment received", de: "Zahlung eingegangen" },
  partially_captured: { en: "Partial payment received", de: "Teilzahlung eingegangen" },
  canceled: { en: "Payment cancelled", de: "Zahlung storniert" },
  requires_action: { en: "Action required", de: "Aktion erforderlich" },
  refunded: { en: "Fully refunded", de: "Vollständig erstattet" },
  partially_refunded: { en: "Partially refunded", de: "Teilweise erstattet" },
}

const unknown = { en: "Status unavailable", de: "Status nicht verfügbar" }
const label = (labels: Record<string, Label>, key?: string) =>
  key && Object.hasOwn(labels, key) ? labels[key] : unknown

export function orderStatus(order: { status?: string; fulfillment_status?: string; payment_status?: string }) {
  // A cancelled, unpacked order can still carry the original fulfilment status.
  const cancelled = order.status === "canceled"
  const dispatched = !cancelled && ["shipped", "partially_shipped", "partially_delivered"].includes(order.fulfillment_status ?? "")
  return {
    cancelled,
    dispatched,
    delivery: cancelled ? { en: "Order cancelled", de: "Bestellung storniert" } : label(fulfillment, order.fulfillment_status),
    payment: label(payment, order.payment_status),
  }
}
