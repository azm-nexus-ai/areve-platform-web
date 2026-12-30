import { test } from "node:test"
import assert from "node:assert/strict"
import { verifyStore } from "../../../scripts/verify-store.mjs"

const config = { MEDUSA_BACKEND_URL: "https://api.areve.test", NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY: "pk_local_fixture" }
test("release validation checks the runtime key and all three catalogue routes", async () => {
  const calls = []
  await verifyStore(config, async (url, opts) => {
    assert.equal(url.origin, config.MEDUSA_BACKEND_URL)
    assert.equal(opts.headers["x-publishable-api-key"], config.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY)
    assert.equal(opts.redirect, "error")
    calls.push(url.pathname)
    return Response.json({ regions: [{}], collections: [], product_categories: [], products: [] })
  })
  assert.deepEqual(calls.sort(), ["/store/collections", "/store/product-categories", "/store/products", "/store/regions"])
})

test("a stale key blocks release without disclosing API responses or credentials", async () => {
  await assert.rejects(verifyStore(config, async () => new Response("private response", { status: 400 })), error =>
    /HTTP 400/.test(error.message) && !/private response|pk_local_fixture/.test(error.message))
  await assert.rejects(verifyStore(config, async () => { throw Error("private info") }), /Cannot reach/)
  await assert.rejects(verifyStore(config, async () => Response.json({})), /Unexpected/)
  await assert.rejects(verifyStore({ ...config, MEDUSA_BACKEND_URL: "http://api.areve.test" }), /HTTPS/)
  await assert.rejects(verifyStore({ ...config, NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY: "" }), /publishable/)
})
