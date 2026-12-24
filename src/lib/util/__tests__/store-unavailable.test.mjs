import assert from "node:assert/strict"
import { test } from "node:test"
import { storeUnavailable } from "../store-unavailable.ts"

const page = path => new Request("https://shop.areve.test" + path, { headers: { accept: "text/html" } })

test("outages remain an uncached 503 on both markets with an accessible localized response", async () => {
  for (const [country, locale, expected] of [["de", undefined, "de"], ["de", "en", "en"], ["ng", "de", "en"]]) {
    const response = storeUnavailable(page("/" + country + "/store?q=private-search"), country, locale)
    assert.equal(response.status, 503)
    assert.match(response.headers.get("cache-control"), /no-store/)
    assert.equal(response.headers.get("retry-after"), "30")
    assert.equal(response.headers.get("content-language"), expected)
    const html = await response.text()
    assert.ok(html.includes('<html lang="' + expected + '">'))
    assert.ok(html.includes(expected === "de" ? "Erneut versuchen" : "Try again"))
    assert.doesNotMatch(html, /private-search|<script/)
  }
})

test("payment outages advise against duplicate payments and never echo callback credentials", async () => {
  const request = page("/de/checkout/stripe/callback?payment_intent_client_secret=private-reference")
  const response = storeUnavailable(request, "de")
  assert.equal(response.headers.get("referrer-policy"), "no-referrer")
  const html = await response.text()
  assert.match(html, /nicht erneut/)
  assert.match(html, /href="\/de"/)
  assert.doesNotMatch(html, /private-reference|payment_intent/)
  const post = storeUnavailable(new Request(request, { method: "POST" }), "ng")
  assert.equal(post.status, 503)
  assert.match(post.headers.get("content-type"), /text\/plain/)
  assert.match(await post.text(), /do not pay again/)
})
