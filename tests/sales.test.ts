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

test("gross profit includes parts, labor, and direct fees", () => {
  assert.equal(calculateProfit({ price: 75_001, partsCost: 55_000, laborCost: 4_500, fees: 501 }), 15_000)
  assert.equal(calculateProfit({ price: 40_000, partsCost: 45_000, laborCost: 1_000, fees: 0 }), -6_000)
  assert.equal(formatInvoiceNumber("12"), "JPC-00012")
})

test("sale validation rejects fractional cents, blank names, and invalid calendar dates", () => {
  const sale = {
    id: "c04521a0-ec4a-40a2-a82a-a9063e092290",
    customer: "  Test customer  ",
    contact: "",
    pcName: "Custom PC",
    specs: [],
    soldOn: "2026-12-20",
    notes: "",
    price: 75_000,
    partsCost: 60_000,
    laborCost: 0,
    fees: 0,
  }
  assert.equal(saleInputSchema.parse(sale).customer, "Test customer")
  assert.equal(saleInputSchema.safeParse({ ...sale, price: 0.5 }).success, false)
  assert.equal(saleInputSchema.safeParse({ ...sale, customer: " " }).success, false)
  assert.equal(saleInputSchema.safeParse({ ...sale, soldOn: "2026-02-30" }).success, false)
})
