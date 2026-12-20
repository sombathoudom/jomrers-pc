import assert from "node:assert/strict"
import { test } from "node:test"
import { saleInputSchema } from "../shared/sale-input.ts"
import { calculateProfit, formatInvoiceNumber, parseMoney } from "../shared/sales.ts"

test("handles exact USD cents and rejects extra decimal places", () => {
  assert.equal(parseMoney("750.01"), 75_001)
  assert.equal(parseMoney("0.1"), 10)
  assert.equal(parseMoney("0.01"), 1)
  assert.ok(Number.isNaN(parseMoney("1.005")))
  assert.ok(Number.isNaN(parseMoney("1e3")))
  assert.ok(Number.isNaN(parseMoney("1000000")))
})

test("gross profit subtracts the buy price and other cost", () => {
  assert.equal(calculateProfit({ price: 75_001, buyPrice: 55_000, otherCost: 5_001 }), 15_000)
  assert.equal(calculateProfit({ price: 40_000, buyPrice: 45_000, otherCost: 1_000 }), -6_000)
  assert.equal(formatInvoiceNumber("12"), "JPC-00012")
})

const sale = {
  id: "c04521a0-ec4a-40a2-a82a-a9063e092290",
  customer: "  Test customer  ",
  contact: "",
  category: "PC",
  specifications: "🔹 CPU: Intel Core i5-14400F\n🔹 RAM: 16GB DDR4",
  purchasedOn: "2026-12-18",
  soldOn: "2026-12-20",
  notes: "",
  price: 75_000,
  buyPrice: 60_000,
  otherCost: 0,
  otherCostNote: "",
}

test("sale validation preserves multiline specifications and rejects malformed fields", () => {
  assert.equal(saleInputSchema.parse(sale).customer, "Test customer")
  assert.equal(saleInputSchema.parse(sale).specifications, sale.specifications)
  assert.equal(saleInputSchema.safeParse({ ...sale, price: 0.5 }).success, false)
  assert.equal(saleInputSchema.safeParse({ ...sale, customer: " " }).success, false)
  assert.equal(saleInputSchema.safeParse({ ...sale, soldOn: "2026-02-30" }).success, false)
})

test("requires a known category, a purchase date on or before the sale, and a note for an extra cost", () => {
  assert.equal(saleInputSchema.safeParse({ ...sale, category: "invalid" }).success, false)
  assert.equal(saleInputSchema.safeParse({ ...sale, purchasedOn: "2026-12-21" }).success, false)
  assert.equal(saleInputSchema.safeParse({ ...sale, otherCost: 500 }).success, false)
  assert.equal(saleInputSchema.safeParse({ ...sale, category: "Laptop", otherCost: 500, otherCostNote: "Delivery" }).success, true)
})
