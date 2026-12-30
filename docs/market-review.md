# Arevé storefront review

The market is selected by the first URL segment. Germany defaults to German and also offers English in the store menu. Nigeria uses English. Locale preferences never change region, inventory, currency or payment sessions. The Nigerian cart preserves the existing cookie name. Other countries use their own HTTP-only cart cookies. Saved items are browser-local and separate per country.

The storefront discovers the German sample channel and its scoped publishable Store API identifier from the preview region only in the isolated review stack or Vercel Preview. The middleware overwrites inbound marketplace headers. Germany is hidden without a valid region, EUR currency and channel. The private review stack uses a simulated payment. Hosted EUR checkout is restricted to Vercel Preview and a provisioned German Stripe sandbox. The API supplies a public test key via uncached shop settings. Stripe.js loads only when reviewing a matching German test card session. No Stripe environment variables are needed in the storefront. The API independently enforces the payment boundary. Never enable local review on a hosted service.

See [market releases](market-releases.md) for the two dedicated targets. The optional `AREVE_DE_SALES_CHANNEL_ID` and `AREVE_DE_PUBLISHABLE_KEY` pair applies only to discovery in the combined review. A dedicated German build uses its own primary channel and primary publishable key. Real German payment and fulfilment configuration remains a separate release decision.

## Acceptance checks

- Compare left edges, logo centring and header button bounds from 320 to 3840 pixels, including 3425 pixels with a reserved scrollbar. Test both languages and both orientations.
- Search while typing, change a variant, reload, open an image, close with Escape and check focus restoration.
- Save an item, try the gift finder above and below its price, switch country and verify the saved list stays private to the original country.
- Add a product in Nigeria and Germany. Switch German to English without changing the route, prices or basket. Complete one simulated EUR order and verify the German warehouse reservation, unchanged Lagos stock and the original NGN cart.
- Attempt to add the last unit after a competing order reserves it. The storefront must report unavailability and reflect current inventory after a reload.
- Verify that ordinary hosted German checkout stays unavailable without a provisioned sandbox.
- On a configured preview, use fictional data and a test address ending in `@areve.test`. Check the German and English card summaries, cents, challenge, decline, reload and return path. Check that an unknown result shows status recovery and cannot start another payment. Verify the Paystack flow separately.

Local suites use only the isolated review database. Browser runs that simulate reservations should be sequential so inventory assertions do not overlap.
