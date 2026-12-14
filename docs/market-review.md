# Arevé storefront review

The market is selected by the first URL segment. Germany defaults to German and also offers English in the store menu. Nigeria uses English. Locale preferences never change region, inventory, currency or payment sessions. The Nigerian cart preserves the existing cookie name. Other countries use their own HTTP-only cart cookies. Saved items are browser-local and separate per country.

The storefront discovers the German sample channel and its scoped publishable Store API identifier from the preview region only in the isolated review stack or Vercel Preview. The middleware overwrites inbound marketplace headers. Germany is hidden without a valid region, EUR currency and channel. Server-rendered checkout is restricted to the private review stack for EUR. The API independently enforces the payment boundary. Never enable local review on a hosted service.

In a future approved market deployment, explicit server configuration takes the form of `AREVE_DE_SALES_CHANNEL_ID` and `AREVE_DE_PUBLISHABLE_KEY` for a dedicated German sales channel. A public Store API identifier is required, never a secret API key. Real German payment and fulfilment configuration remains a separate release decision.

## Acceptance checks

- Compare left edges, logo centring and header button bounds from 320 to 1920 pixels. Test both languages and both orientations.
- Search while typing, change a variant, reload, open an image, close with Escape and check focus restoration.
- Save an item, try the gift finder above and below its price, switch country and verify the saved list stays private to the original country.
- Add a product in Nigeria and Germany. Switch German to English without changing the route, prices or basket. Complete one simulated EUR order and verify the German warehouse reservation, unchanged Lagos stock and the original NGN cart.
- Attempt to add the last unit after a competing order reserves it. The storefront must report unavailability and reflect current inventory after a reload.
- Verify that setup flags are absent from ordinary service startup and hosted German checkout stays unavailable.

Local suites use only the isolated review database. Browser runs that simulate reservations should be sequential so inventory assertions do not overlap.
