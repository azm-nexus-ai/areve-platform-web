# Worldwide foundation and explicit market activation

AREVÉ supports a common country catalogue and configurable delivery rules, then activates individual markets deliberately. The 250 country/territory entries match the pinned Medusa country catalogue. They are available for billing and the customer address book; checkout shipping remains limited to countries in the cart's configured native region and the API's approved delivery coverage.

The checkout accepts coverage version 1 (existing Nigerian rules) and version 2 (countries with regional/postal exceptions). Address requirements come from those rules; a country without province/district requirements does not inherit Nigerian fields. A country change clears regional/postal fields. The server validates current coverage before saving, and the API rechecks shipping eligibility and price before payment and completion.

Billing and saved addresses can be outside the delivery region. Their postal code is optional where not applicable. Saving an address never grants delivery eligibility. Native select controls shrink within mobile layouts even when country names are long. Browser coverage includes DE delivery with GB billing and HK account billing without a postcode.

Market data is fetched fresh and deduplicated within the server request. Middleware keeps a short 60-second routing cache, replaces removed countries on refresh and checks unknown country routes at most once per five seconds per running instance, with concurrent refreshes sharing a request. Newly enabled destinations no longer wait for an hour-long stale cache. No customer data is cached there.

`vercel.json` pins Node function execution to Frankfurt (`fra1`) near the European API and database. Static assets remain globally distributed. The prior Preview executed in `iad1`; regional alignment removes that avoidable cross-Atlantic API path, but is not a measured latency guarantee. See [Vercel region configuration](https://vercel.com/docs/functions/configuring-functions/region).

The current Paystack connection remains NGN-only. A worldwide country list does not certify local payment methods, EUR prices, settlement, tax or legal compliance. Enable each market only after its merchant/provider, currency prices, fulfilment geography, shipping fees, inventory, policies and operating process are approved. Do not copy the synthetic test shipping names/rates into a new market. See the API repository's `docs/delivery-eligibility.md` for rule semantics and the activation sequence.
