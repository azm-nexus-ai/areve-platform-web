# Two storefronts, one main branch

Nigeria and Germany use the same storefront source. Integrate changes into `main` through short-lived branches. Test both targets on every pull request. Approval and rollback are separate for each market. The API repository has its own `main` and a compatible API must deploy first.

## Targets

| Setting | Nigeria | Germany |
| --- | --- | --- |
| `AREVE_MARKET` and `NEXT_PUBLIC_DEFAULT_REGION` | `ng` | `de` |
| Planned `NEXT_PUBLIC_BASE_URL` for live service | `https://ng.areve.cc` | `https://de.areve.cc` |
| Path, language, currency | `/ng`, English, NGN | `/de`, Deutsch or English, EUR |
| `AREVE_SALES_CHANNEL_ID` | Nigerian channel ID | German channel ID |
| `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` | Store key bound to the Nigerian channel only | Store key bound to the German channel only |
| Payment rehearsal | Paystack test | Stripe sandbox in a protected preview only |

Use separate deployment settings, public keys and builds. Set `MEDUSA_BACKEND_URL` to the appropriate trusted API origin. The public key is part of the client build. Never reassign a built deployment to the other market. Do not copy secret payment credentials into this project.

Keep the existing combined staging preview for inexpensive reviews. The country prefix selects a market there. The dedicated targets reject the opposite prefix even with spoofed headers or a foreign IP. The root redirects to the configured country. `AREVE_MARKET_LINKS=true` optionally links the two approved home pages without forwarding query strings, cookies or checkout state. Leave this off until both hosts are ready. Keep the apex available as a market selector.

## Check the candidate

The disposable workflow runs the following against a local test catalogue. Use a clean checkout with Node 22. No hosted database, payment provider or deployment is required.

```sh
npm ci
export AREVE_ENVIRONMENT=staging AREVE_MARKET=combined
export NEXT_PUBLIC_DEFAULT_REGION=ng NEXT_PUBLIC_BASE_URL=http://localhost:8000
export MEDUSA_BACKEND_URL=http://127.0.0.1:59911 NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=pk_ci_local_store
export NEXT_TELEMETRY_DISABLED=1
npm test && npm run lint && npm run typecheck
npm run build && npm run test:storefront
```

The smoke test launches Next on loopback with isolated test data per market. It checks catalogue rendering, region, language, bad routes, payment returns, cart IDs and login cookies. It also checks the offline response and recovery when the first successful region lookup takes 6.1 seconds. Staging allows ten seconds for this lookup. Other environments retain the five-second timeout. There is no background warm-up or automatic payment retry.

To exercise a separate build, set the overrides below before the build and smoke test, replacing `de` with `ng` for the other target.

```sh
export AREVE_MARKET=de AREVE_SALES_CHANNEL_ID=sc_market_de
export NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=pk_ci_local_de NEXT_PUBLIC_DEFAULT_REGION=de
```

## Check both hosted markets after a staging restart

Run `npm run verify:markets` on demand from a trusted environment with the combined preview's settings. Set `AREVE_ENVIRONMENT=staging`, `AREVE_MARKET=combined`, the HTTPS `MEDUSA_BACKEND_URL` and the Nigerian `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY`. The command discovers the separate German key through the preview region. It uses no database password, admin token or payment credentials. Never paste secrets into shell history or CI logs.

The default fixture is `sample-reed-diffuser`. Override `AREVE_TEST_PRODUCT_HANDLE` with an in-stock product sold in both markets to check a different assortment. The command checks readiness, region and channel separation, checkout availability, prices, stock, delivery coverage in both directions and the configured providers. A paused market fails the check. It uses GET requests only. Avoid scheduled polling on the free tier.

Follow up in the protected preview by opening the home, catalogue, product and cart pages for both paths. Confirm the shipping quote and grand total for a fictional address in each market. Verify the other channel cannot read the cart or its shipping rates. Complete a separate sandbox order and refund before release. This check does not exercise a payment or a webhook.

## Release and rollback

1. Keep test credentials and `AREVE_ENVIRONMENT=staging` for review. Check the API supports scoped orders, the market configuration endpoint and channel-specific payment controls. Verify the market's prices, warehouse, delivery rules, contacts and seller policies. Check the trusted recovery origin and payment return URLs.
2. Select a reviewed commit from `main` for **one** target. Record the current and candidate commit and deployment IDs for that target. Use independent promotion with an explicit approval per project. The repository sets `git.deploymentEnabled.main` to `false` in `vercel.json` to prevent automatic deployments on a merge. Build the selected revision explicitly in the intended project. Leave automatic live promotion disabled. See [Vercel Git configuration](https://vercel.com/docs/project-configuration/git-configuration#git.deploymentenabled).
3. Build from a clean checkout in that target's environment with `npm run build:release`. It checks actual region, country, currency, channel and catalogue responses. The standard npm build also requires this check when `AREVE_ENVIRONMENT=production`. Test with the approved payment sandbox, confirm inventory changes only in the selected warehouse, verify order history and refund, then recheck the other market.
4. Shortly before promotion run `npm run verify:store` in the trusted target environment. A broken origin, key, unavailable API or ambiguous region blocks release. This check is read-only. It does not certify seller readiness, tax, inventory or live payments. A live build rejects combined and sample regions. German live payments are still disabled.
5. On regression pause new payment sessions for the affected market if necessary. Restore its previous working deployment with its own environment. Preserve the other deployment, pending payment callbacks, webhook processing, receipts and refunds. Never roll back the shared database as part of a frontend rollback.

## Scope of isolation

Prices, inventory allocation, storefront sessions, order access, home content and payment channels can differ. The admin service, account identities and profile/address records, product master data, governance settings, database and API availability remain shared. Check both markets before changing those. Introduce backwards-compatible API and schema changes before deploying either consumer. A physical split or different legal controllers require a separate release review.
