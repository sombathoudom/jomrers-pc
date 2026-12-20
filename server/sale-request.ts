import { isDeepStrictEqual } from "node:util"
import { saleEditSchema, type SaleEdit } from "../shared/sale-input"
import type { SaleDetails } from "../shared/sales"

export function matchesSavedSale(saved: SaleDetails, input: SaleEdit) {
  const stored = saleEditSchema.safeParse({ ...saved.invoice, ...saved.purchase, category: saved.category })
  return stored.success && isDeepStrictEqual(stored.data, input)
}
