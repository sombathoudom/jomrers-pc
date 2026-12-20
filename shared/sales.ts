import type { SaleInput } from "./sale-input.ts"

export const PAGE_SIZE = 10
export const MAX_AMOUNT = 99_999_999

export type SaleSummary = Pick<SaleInput, "id" | "soldOn" | "customer" | "pcName" | "price"> & {
  invoiceNumber: string
  profit: number
}

export type SavedSale = SaleInput & Pick<SaleSummary, "invoiceNumber">
export type InvoiceDetails = Omit<SavedSale, "partsCost" | "laborCost" | "fees">

export type SalesPage = {
  sales: SaleSummary[]
  nextCursor: string | null
}

export type DashboardData = SalesPage & {
  totals: { revenue: number; profit: number; count: number }
}

export function calculateProfit(sale: Pick<SaleInput, "price" | "partsCost" | "laborCost" | "fees">) {
  return sale.price - sale.partsCost - sale.laborCost - sale.fees
}

export function parseMoney(value: string) {
  const match = /^(\d{1,6})(?:\.(\d{0,2}))?$/.exec(value.trim())
  if (!match) return Number.NaN
  return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"))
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
