import { neon } from "@neondatabase/serverless"
import type { SaleEdit, SaleInput } from "../shared/sale-input"
import type { SaleDateRange } from "../shared/sales-period"
import { MAX_AMOUNT, PAGE_SIZE, type DashboardData, type InvoiceDetails, type SaleDetails, type SaleSummary, type SalesPage } from "../shared/sales"

type SaleRow = Omit<InvoiceDetails, "specifications"> & SaleDetails["purchase"] & Pick<SaleDetails, "category" | "revision"> & {
  specifications: string | null
  legacySpecs: { part: string; detail: string }[]
}

export function salesRepository(databaseUrl: string, ownerId: string) {
  const sql = neon(databaseUrl)

  async function list(cursor: number | null, range?: SaleDateRange): Promise<SalesPage> {
    const rows = await sql`
      SELECT id, invoice_number::text AS "invoiceNumber", sold_on::text AS "soldOn",
             customer, pc_name AS item, price, price - parts_cost - labor_cost - fees AS profit
      FROM sales
      WHERE owner_id = ${ownerId} AND (${cursor}::integer IS NULL OR invoice_number < ${cursor})
        AND sold_on BETWEEN COALESCE(${range?.from ?? null}::date, '-infinity'::date)
                        AND COALESCE(${range?.through ?? null}::date, 'infinity'::date)
      ORDER BY invoice_number DESC
      LIMIT ${PAGE_SIZE + 1}
    ` as SaleSummary[]

    const sales = rows.slice(0, PAGE_SIZE)
    return { sales, nextCursor: rows.length > PAGE_SIZE ? sales.at(-1)!.invoiceNumber : null }
  }

  async function dashboard(range: SaleDateRange): Promise<DashboardData> {
    const { from, through } = range
    const [page, totals] = await Promise.all([
      list(null, range),
      sql`
        SELECT COALESCE(SUM(price), 0)::text AS revenue,
               COALESCE(SUM(price - parts_cost - labor_cost - fees), 0)::text AS profit,
               COUNT(*)::text AS count,
               (
                 SELECT COALESCE(SUM(amount), 0)::text
                 FROM expenses
                 WHERE owner_id = ${ownerId} AND spent_on BETWEEN ${from}::date AND ${through}::date
               ) AS expenses
        FROM sales
        WHERE owner_id = ${ownerId} AND sold_on BETWEEN ${from}::date AND ${through}::date
      `,
    ])
    const { revenue, profit, count, expenses } = totals[0]
    const grossProfit = Number(profit)
    const expenseTotal = Number(expenses)
    return {
      ...page,
      totals: { revenue: Number(revenue), profit: grossProfit, count: Number(count), expenses: expenseTotal, netProfit: grossProfit - expenseTotal },
    }
  }

  async function find(id: string): Promise<SaleDetails | undefined> {
    const [sale] = await sql`
      SELECT id, xmin::text AS revision, invoice_number::text AS "invoiceNumber", sold_on::text AS "soldOn", customer,
             contact, pc_name AS item, category, specs AS "legacySpecs", specifications, notes, price,
             purchased_on::text AS "purchasedOn", parts_cost AS "buyPrice",
             labor_cost + fees AS "otherCost", other_cost_note AS "otherCostNote"
      FROM sales WHERE id = ${id} AND owner_id = ${ownerId}
    ` as SaleRow[]
    if (!sale) return

    const { revision, category, legacySpecs, specifications, purchasedOn, buyPrice, otherCost, otherCostNote, ...invoice } = sale
    return {
      invoice: {
        ...invoice,
        specifications: specifications ?? legacySpecs.map(({ part, detail }) => `${part}: ${detail}`).join("\n"),
      },
      category,
      revision,
      purchase: { purchasedOn, buyPrice, otherCost, otherCostNote },
    }
  }

  async function create(sale: SaleInput) {
    const { fees, laborCost } = splitOtherCost(sale.otherCost)
    await sql`
      INSERT INTO sales (id, owner_id, sold_on, customer, contact, pc_name, specs, notes, price,
                         parts_cost, labor_cost, fees, category, specifications, purchased_on, other_cost_note)
      VALUES (${sale.id}, ${ownerId}, ${sale.soldOn}, ${sale.customer}, ${sale.contact}, ${sale.category},
              '[]'::jsonb, ${sale.notes}, ${sale.price}, ${sale.buyPrice}, ${laborCost}, ${fees},
              ${sale.category}, ${sale.specifications}, ${sale.purchasedOn}, ${sale.otherCostNote})
      ON CONFLICT (id) DO NOTHING
    `
    return find(sale.id)
  }

  async function update(sale: SaleEdit, revision: string) {
    const { fees, laborCost } = splitOtherCost(sale.otherCost)
    // The row version prevents two open forms from silently overwriting each other.
    const [updated] = await sql`
      UPDATE sales
      SET sold_on = ${sale.soldOn}, customer = ${sale.customer}, contact = ${sale.contact},
          category = ${sale.category}, pc_name = COALESCE(${sale.category}, pc_name),
          specifications = ${sale.specifications}, notes = ${sale.notes}, price = ${sale.price},
          parts_cost = ${sale.buyPrice}, labor_cost = ${laborCost}, fees = ${fees},
          purchased_on = ${sale.purchasedOn}, other_cost_note = ${sale.otherCostNote}
      WHERE id = ${sale.id} AND owner_id = ${ownerId} AND xmin::text = ${revision}
      RETURNING id
    `
    return Boolean(updated)
  }

  return { list, dashboard, find, create, update }
}

function splitOtherCost(total: number) {
  const fees = Math.min(total, MAX_AMOUNT)
  return { fees, laborCost: total - fees }
}
