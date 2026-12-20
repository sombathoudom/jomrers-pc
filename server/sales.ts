import { neon } from "@neondatabase/serverless"
import type { SaleInput } from "../shared/sale-input"
import type { SaleDateRange } from "../shared/sales-period"
import { PAGE_SIZE, type DashboardData, type InvoiceDetails, type SaleDetails, type SaleSummary, type SalesPage } from "../shared/sales"

type SaleRow = Omit<InvoiceDetails, "specifications"> & SaleDetails["purchase"] & {
  category: SaleDetails["category"]
  specifications: string | null
  legacySpecs: { part: string; detail: string }[]
}

export function salesRepository(databaseUrl: string, ownerId: string) {
  const sql = neon(databaseUrl)

  async function list(cursor: number | null): Promise<SalesPage> {
    const rows = await sql`
      SELECT id, invoice_number::text AS "invoiceNumber", sold_on::text AS "soldOn",
             customer, pc_name AS item, price, price - parts_cost - labor_cost - fees AS profit
      FROM sales
      WHERE owner_id = ${ownerId} AND (${cursor}::integer IS NULL OR invoice_number < ${cursor})
      ORDER BY invoice_number DESC
      LIMIT ${PAGE_SIZE + 1}
    ` as SaleSummary[]

    const sales = rows.slice(0, PAGE_SIZE)
    return { sales, nextCursor: rows.length > PAGE_SIZE ? sales.at(-1)!.invoiceNumber : null }
  }

  async function dashboard({ from, through }: SaleDateRange): Promise<DashboardData> {
    const [page, totals] = await Promise.all([
      list(null),
      sql`
        SELECT COALESCE(SUM(price), 0)::text AS revenue,
               COALESCE(SUM(price - parts_cost - labor_cost - fees), 0)::text AS profit,
               COUNT(*)::text AS count
        FROM sales
        WHERE owner_id = ${ownerId} AND sold_on BETWEEN ${from}::date AND ${through}::date
      `,
    ])
    const { revenue, profit, count } = totals[0]
    return { ...page, totals: { revenue: Number(revenue), profit: Number(profit), count: Number(count) } }
  }

  async function find(id: string): Promise<SaleDetails | undefined> {
    const [sale] = await sql`
      SELECT id, invoice_number::text AS "invoiceNumber", sold_on::text AS "soldOn", customer,
             contact, pc_name AS item, category, specs AS "legacySpecs", specifications, notes, price,
             purchased_on::text AS "purchasedOn", parts_cost AS "buyPrice",
             labor_cost + fees AS "otherCost", other_cost_note AS "otherCostNote"
      FROM sales WHERE id = ${id} AND owner_id = ${ownerId}
    ` as SaleRow[]
    if (!sale) return

    const { category, legacySpecs, specifications, purchasedOn, buyPrice, otherCost, otherCostNote, ...invoice } = sale
    return {
      invoice: {
        ...invoice,
        specifications: specifications ?? legacySpecs.map(({ part, detail }) => `${part}: ${detail}`).join("\n"),
      },
      category,
      purchase: { purchasedOn, buyPrice, otherCost, otherCostNote },
    }
  }

  async function create(sale: SaleInput) {
    await sql`
      INSERT INTO sales (id, owner_id, sold_on, customer, contact, pc_name, specs, notes, price,
                         parts_cost, labor_cost, fees, category, specifications, purchased_on, other_cost_note)
      VALUES (${sale.id}, ${ownerId}, ${sale.soldOn}, ${sale.customer}, ${sale.contact}, ${sale.category},
              '[]'::jsonb, ${sale.notes}, ${sale.price}, ${sale.buyPrice}, 0, ${sale.otherCost},
              ${sale.category}, ${sale.specifications}, ${sale.purchasedOn}, ${sale.otherCostNote})
      ON CONFLICT (id) DO NOTHING
    `
    return find(sale.id)
  }

  return { list, dashboard, find, create }
}
