import type { SaleInput } from "./sale-input.ts"

export const PAGE_SIZE = 10
export const MAX_AMOUNT = 99_999_999
// Older sales could have both labor and fees at the per-field limit.
export const MAX_OTHER_COST = MAX_AMOUNT * 2
export const SALE_CATEGORIES = ["PC", "Laptop", "Monitor", "Accessories", "Other"] as const
export const MAX_SPECIFICATIONS_LENGTH = 5_000

export type SaleSummary = Pick<SaleInput, "id" | "soldOn" | "customer" | "price"> & {
  item: string
  invoiceNumber: string
  profit: number
}

export type InvoiceDetails = Pick<SaleInput, "id" | "soldOn" | "customer" | "contact" | "price" | "specifications" | "notes">
  & Pick<SaleSummary, "invoiceNumber" | "item">

export type SaleDetails = {
  revision: string
  invoice: InvoiceDetails
  category: SaleInput["category"] | null
  purchase: Pick<SaleInput, "buyPrice" | "otherCost" | "otherCostNote"> & { purchasedOn: string | null }
}

export type SalesPage = {
  sales: SaleSummary[]
  nextCursor: string | null
}

export type DashboardData = SalesPage & {
  totals: { revenue: number; profit: number; count: number; expenses: number; netProfit: number }
}

export function calculateProfit(sale: Pick<SaleInput, "price" | "buyPrice" | "otherCost">) {
  return sale.price - sale.buyPrice - sale.otherCost
}

export function parseMoney(value: string, maxAmount = MAX_AMOUNT) {
  const match = /^(\d{1,7})(?:\.(\d{0,2}))?$/.exec(value.trim())
  if (!match) return Number.NaN
  const cents = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"))
  return cents <= maxAmount ? cents : Number.NaN
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })
const dateFormatter = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" })

export function formatMoney(cents: number) {
  return usd.format(cents / 100)
}

export function formatSaleDate(date: string) {
  return dateFormatter.format(new Date(`${date}T00:00:00Z`))
}

export function formatInvoiceNumber(value: string) {
  return `JPC-${value.padStart(5, "0")}`
}

export function localDate(now = new Date()) {
  const month = String(now.getMonth() + 1).padStart(2, "0")
  const day = String(now.getDate()).padStart(2, "0")
  return `${now.getFullYear()}-${month}-${day}`
}
