import { neon } from "@neondatabase/serverless"
import type { SaleInput } from "../shared/sale-input"
import { PAGE_SIZE, type DashboardData, type SaleSummary, type SalesPage, type SavedSale } from "../shared/sales"

export function salesRepository(databaseUrl: string, ownerId: string) {
  const sql = neon(databaseUrl)

  async function list(cursor: number | null): Promise<SalesPage> {
    const rows = await sql`
      SELECT id, invoice_number::text AS "invoiceNumber", sold_on::text AS "soldOn",
             customer, pc_name AS "pcName", price, price - parts_cost - labor_cost - fees AS profit
      FROM sales
      WHERE owner_id = ${ownerId} AND (${cursor}::integer IS NULL OR invoice_number < ${cursor})
      ORDER BY invoice_number DESC
      LIMIT ${PAGE_SIZE + 1}
    ` as SaleSummary[]

    const sales = rows.slice(0, PAGE_SIZE)
    return { sales, nextCursor: rows.length > PAGE_SIZE ? sales.at(-1)!.invoiceNumber : null }
  }

  async function dashboard(month: string): Promise<DashboardData> {
    const firstDay = `${month}-01`
    const [page, totals] = await Promise.all([
      list(null),
      sql`
        SELECT COALESCE(SUM(price), 0)::text AS revenue,
               COALESCE(SUM(price - parts_cost - labor_cost - fees), 0)::text AS profit,
               COUNT(*)::text AS count
        FROM sales
        WHERE owner_id = ${ownerId} AND sold_on >= ${firstDay}::date
          AND sold_on < ${firstDay}::date + interval '1 month'
      `,
    ])
    const { revenue, profit, count } = totals[0]
    return { ...page, totals: { revenue: Number(revenue), profit: Number(profit), count: Number(count) } }
  }

  async function find(id: string): Promise<SavedSale | undefined> {
    const [sale] = await sql`
      SELECT id, invoice_number::text AS "invoiceNumber", sold_on::text AS "soldOn", customer,
             contact, pc_name AS "pcName", specs, notes, price, parts_cost AS "partsCost",
             labor_cost AS "laborCost", fees
      FROM sales WHERE id = ${id} AND owner_id = ${ownerId}
    ` as SavedSale[]
    return sale
  }

  async function create(sale: SaleInput) {
    await sql`
      INSERT INTO sales (id, owner_id, sold_on, customer, contact, pc_name, specs, notes, price,
                         parts_cost, labor_cost, fees)
      VALUES (${sale.id}, ${ownerId}, ${sale.soldOn}, ${sale.customer}, ${sale.contact}, ${sale.pcName},
              ${JSON.stringify(sale.specs)}::jsonb, ${sale.notes}, ${sale.price}, ${sale.partsCost},
              ${sale.laborCost}, ${sale.fees})
      ON CONFLICT (id) DO NOTHING
    `
    return find(sale.id)
  }

  return { list, dashboard, find, create }
}
