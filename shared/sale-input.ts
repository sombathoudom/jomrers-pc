import { z } from "zod"
import { MAX_AMOUNT, MAX_OTHER_COST, MAX_SPECIFICATIONS_LENGTH, SALE_CATEGORIES } from "./sales.ts"

const amount = z.number().int().min(0).max(MAX_AMOUNT)

const saleFields = z.object({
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
  otherCost: z.number().int().min(0).max(MAX_OTHER_COST),
  otherCostNote: z.string().trim().max(600),
})

export const saleInputSchema = saleFields.refine((sale) => sale.purchasedOn <= sale.soldOn, {
  path: ["purchasedOn"],
  message: "Purchase date must be on or before the sale date.",
}).refine((sale) => sale.otherCost === 0 || sale.otherCostNote.length > 0, {
  path: ["otherCostNote"],
  message: "Add a note explaining the other cost.",
})

export const saleEditSchema = saleFields.extend({
  purchasedOn: z.iso.date().nullable(),
  category: z.enum(SALE_CATEGORIES).nullable(),
  specifications: z.string().trim().max(MAX_SPECIFICATIONS_LENGTH),
}).refine((sale) => sale.purchasedOn === null || sale.purchasedOn <= sale.soldOn, {
  path: ["purchasedOn"],
  message: "Purchase date must be on or before the sale date.",
})

export type SaleInput = z.infer<typeof saleInputSchema>
export type SaleEdit = z.infer<typeof saleEditSchema>
