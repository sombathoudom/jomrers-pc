import { z } from "zod"
import { MAX_AMOUNT } from "./sales.ts"

const amount = z.number().int().min(0).max(MAX_AMOUNT)

export const saleInputSchema = z.object({
  id: z.uuid(),
  soldOn: z.iso.date(),
  customer: z.string().trim().min(1).max(120),
  contact: z.string().trim().max(160),
  pcName: z.string().trim().min(1).max(120),
  specs: z.array(z.object({
    part: z.string().trim().min(1).max(50),
    detail: z.string().trim().min(1).max(160),
  })).max(20),
  notes: z.string().trim().max(600),
  price: amount.positive(),
  partsCost: amount,
  laborCost: amount,
  fees: amount,
})

export type SaleInput = z.infer<typeof saleInputSchema>
