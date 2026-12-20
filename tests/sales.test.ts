import assert from "node:assert/strict"
import { test } from "node:test"
import { saleEditSchema, saleInputSchema } from "../shared/sale-input.ts"
import { parseSalesPeriod, salesDateRange, salesPeriodParams } from "../shared/sales-period.ts"
import { calculateProfit, formatInvoiceNumber, MAX_OTHER_COST, parseMoney } from "../shared/sales.ts"

test("handles exact USD cents and rejects extra decimal places", () => {
  assert.equal(parseMoney("750.01"), 75_001)
  assert.equal(parseMoney("0.1"), 10)
  assert.equal(parseMoney("0.01"), 1)
  assert.ok(Number.isNaN(parseMoney("1.005")))
  assert.ok(Number.isNaN(parseMoney("1e3")))
  assert.ok(Number.isNaN(parseMoney("1000000")))
  assert.equal(parseMoney("1999999.98", MAX_OTHER_COST), MAX_OTHER_COST)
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

test("editing older sales can preserve unknown purchase details and combined direct costs", () => {
  const legacy = { ...sale, category: null, purchasedOn: null, specifications: "", otherCost: MAX_OTHER_COST }
  assert.equal(saleEditSchema.safeParse(legacy).success, true)
  assert.equal(saleInputSchema.safeParse(legacy).success, false)
  assert.equal(saleEditSchema.safeParse({ ...legacy, purchasedOn: "2026-12-21" }).success, false)
})

test("reporting months include the first and last day, including leap day", () => {
  assert.deepEqual(salesDateRange({ mode: "month", month: "2028-02" }), { from: "2028-02-01", through: "2028-02-29" })
  assert.deepEqual(salesDateRange({ mode: "month", month: "2026-12" }), { from: "2026-12-01", through: "2026-12-31" })
})

test("a date filter accepts one day and rejects mixed, invalid, and reversed filters", () => {
  const day = { mode: "range", from: "2026-12-20", through: "2026-12-20" } as const
  assert.deepEqual(parseSalesPeriod(salesPeriodParams(day)), day)
  assert.equal(parseSalesPeriod(new URLSearchParams("from=2026-12-21&through=2026-12-20")), null)
  assert.equal(parseSalesPeriod(new URLSearchParams("from=2026-02-29&through=2026-03-01")), null)
  assert.equal(parseSalesPeriod(new URLSearchParams("month=2026-12&from=2026-12-20")), null)
  assert.equal(parseSalesPeriod(new URLSearchParams("month=2026-13")), null)
})
