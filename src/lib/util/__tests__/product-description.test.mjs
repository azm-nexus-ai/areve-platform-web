import { test } from "node:test"
import assert from "node:assert/strict"
import { productDescription, searchDescription } from "../product-description.ts"

test("product previews and search use the visible language, with a safe fallback", () => {
  const product = { description: "Soft cotton", metadata: { description_de: "Weiche Baumwolle" } }
  assert.equal(productDescription(product, "de"), "Weiche Baumwolle")
  assert.equal(productDescription(product, "en"), "Soft cotton")
  assert.equal(productDescription({ ...product, metadata: { description_de: "  " } }, "de"), "Soft cotton")
  assert.equal(searchDescription(null, "AREVÉ"), "AREVÉ")
  assert.equal(searchDescription("Soft\n\ncotton   ", "AREVÉ"), "Soft cotton")
})

test("search descriptions stay brief without splitting Unicode characters", () => {
  const copy = searchDescription("🌿".repeat(165), "AREVÉ")
  assert.equal(copy, "🌿".repeat(159) + "…")
  assert.match(searchDescription("Soft cotton ".repeat(20), "AREVÉ"), /(?:cotton|Soft)…$/)
})
