import { z } from "zod"
import { MAX_AMOUNT, MAX_SPECIFICATIONS_LENGTH, SALE_CATEGORIES } from "./sales.ts"

const amount = z.number().int().min(0).max(MAX_AMOUNT)

export const saleInputSchema = z.object({
  id: z.uuid(),
  purchasedOn: z.iso.date(),
  soldOn: z.iso.date(),
  customer: z.string().trim().min(1).max(120),
  contact: z.string().trim().max(160),
  category: z.enum(SALE_CATEGORIES),
  specifications: z.string().trim().min(1, "Enter the item details or specifications.").max(MAX_SPECIFICATIONS_LENGTH),
  notes: z.string().trim().max(600),
  price: amount.positive(),
  buyPrice: amount,
  otherCost: amount,
  otherCostNote: z.string().trim().max(600),
}).refine((sale) => sale.purchasedOn <= sale.soldOn, {
  path: ["purchasedOn"],
  message: "Purchase date must be on or before the sale date.",
}).refine((sale) => sale.otherCost === 0 || sale.otherCostNote.length > 0, {
  path: ["otherCostNote"],
  message: "Add a note explaining the other cost.",
})

export type SaleInput = z.infer<typeof saleInputSchema>
