import { useRef, useState, type FormEvent } from "react"
import { ArrowRight } from "lucide-react"
import { Link, useNavigate, useParams } from "react-router"
import { ErrorNotice } from "@/components/feedback"
import { PageHeading } from "@/components/page-heading"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { useResource } from "@/hooks/use-resource"
import { api, errorMessage } from "@/lib/api"
import { saleEditSchema, saleInputSchema } from "../../../shared/sale-input"
import { calculateProfit, formatInvoiceNumber, formatMoney, localDate, MAX_OTHER_COST, MAX_SPECIFICATIONS_LENGTH, parseMoney, SALE_CATEGORIES, type SaleDetails } from "../../../shared/sales"

const moneyFields = [
  { name: "buyPrice", label: "Buy price", required: true },
  { name: "price", label: "Sale price", required: true },
  { name: "otherCost", label: "Other cost", required: false },
] as const

const specificationsExample = `🔹 CPU: Intel Core i5-14400F
🔹 GPU: MSI RTX 3060 12GB
🔹 RAM: 16GB DDR4
🔹 SSD: 512GB NVMe
🔹 Cooling: Liquid Cooling
🔹 Case: White + ARGB Fans`

export function NewSale() {
  return <SaleForm />
}

export function EditSale() {
  const { id } = useParams()
  const { value, retry } = useResource<SaleDetails>(`/sales/${encodeURIComponent(id ?? "")}`)

  if (value?.data) return <SaleForm key={value.data.invoice.id} existing={value.data} />

  return (
    <>
      <PageHeading eyebrow="Sales" title="Edit sale" description="Update a saved sale and its invoice." />
      {value?.error ? <ErrorNotice message={value.error} retry={retry} /> : (
        <div role="status" aria-label="Loading sale" className="grid gap-5 xl:grid-cols-[3fr_2fr]">
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      )}
    </>
  )
}

function SaleForm({ existing }: { existing?: SaleDetails }) {
  const initialInvoice = existing?.invoice
  const initialPurchase = existing?.purchase
  const [amounts, setAmounts] = useState(() => ({
    price: moneyInputValue(initialInvoice?.price),
    buyPrice: moneyInputValue(initialPurchase?.buyPrice),
    otherCost: moneyInputValue(initialPurchase?.otherCost),
  }))
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  const [id] = useState(() => initialInvoice?.id ?? crypto.randomUUID())
  const saving = useRef(false)
  const navigate = useNavigate()
  const amountsInCents = {
    price: parseMoney(amounts.price),
    buyPrice: parseMoney(amounts.buyPrice),
    otherCost: parseMoney(amounts.otherCost || "0", MAX_OTHER_COST),
  }
  const profit = calculateProfit(amountsInCents)
  const hasNewOtherCost = amountsInCents.otherCost !== initialPurchase?.otherCost
  const requiresCostNote = amountsInCents.otherCost > 0 && (hasNewOtherCost || Boolean(initialPurchase?.otherCostNote))

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving.current) return
    const form = new FormData(event.currentTarget)
    const schema = existing ? saleEditSchema : saleInputSchema
    const parsed = schema.safeParse({
      id,
      purchasedOn: form.get("purchasedOn") || null,
      soldOn: form.get("soldOn"),
      customer: form.get("customer"),
      contact: form.get("contact"),
      category: form.get("category") || null,
      specifications: form.get("specifications"),
      notes: form.get("notes"),
      otherCostNote: form.get("otherCostNote"),
      ...amountsInCents,
    })
    if (!parsed.success) {
      const issue = parsed.error.issues[0]
      setError(issue.code === "custom" ? issue.message : "Check the customer, item details, dates, and prices. The sale price must be above zero.")
      return
    }

    saving.current = true
    setPending(true)
    setError("")
    try {
      const sale = await api<{ id: string }>(existing ? `/sales/${id}` : "/sales", {
        method: existing ? "PUT" : "POST",
        body: JSON.stringify(existing ? { revision: existing.revision, sale: parsed.data } : parsed.data),
      })
      navigate(`/invoices/${sale.id}`, { replace: true })
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      saving.current = false
      setPending(false)
    }
  }

  return (
    <>
      <PageHeading
        eyebrow={initialInvoice ? formatInvoiceNumber(initialInvoice.invoiceNumber) : "New record"}
        title={existing ? "Edit sale" : "Record a sale"}
        description={existing ? "Changes update the existing invoice without changing its number." : "Enter the item details and what it cost, then download the customer’s invoice."}
      />
      <form className="flex flex-col gap-5" onSubmit={submit}>
        {error ? <ErrorNotice message={error} /> : null}
        <div className="grid gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Card>
            <CardHeader>
              <CardTitle>Customer & item</CardTitle>
              <CardDescription>These details appear on the invoice.</CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <FieldGroup className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="customer">Customer name</FieldLabel>
                    <Input id="customer" name="customer" maxLength={120} defaultValue={initialInvoice?.customer} required />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="category">Category</FieldLabel>
                    <NativeSelect id="category" name="category" defaultValue={existing?.category ?? ""} required={!existing || Boolean(existing.category)}>
                      <NativeSelectOption value="">{existing ? "No category" : "Select a category"}</NativeSelectOption>
                      {SALE_CATEGORIES.map((category) => <NativeSelectOption key={category} value={category}>{category}</NativeSelectOption>)}
                    </NativeSelect>
                  </Field>
                </FieldGroup>
                <Field>
                  <FieldLabel htmlFor="contact">Customer contact (optional)</FieldLabel>
                  <Input id="contact" name="contact" maxLength={160} placeholder="Phone or email" defaultValue={initialInvoice?.contact} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="specifications">Item details & specifications</FieldLabel>
                  <Textarea id="specifications" name="specifications" rows={7} maxLength={MAX_SPECIFICATIONS_LENGTH} placeholder={specificationsExample} aria-describedby="specifications-help" defaultValue={initialInvoice?.specifications} required={!existing || Boolean(initialInvoice?.specifications)} />
                  <FieldDescription id="specifications-help">Paste a parts list or enter the model and details. Line breaks are kept on the invoice.</FieldDescription>
                </Field>
                <Field>
                  <FieldLabel htmlFor="notes">Warranty & invoice notes (optional)</FieldLabel>
                  <Textarea id="notes" name="notes" maxLength={600} defaultValue={initialInvoice?.notes} />
                </Field>
              </FieldGroup>
            </CardContent>
          </Card>
          <Card className="self-start">
            <CardHeader>
              <CardTitle>Dates & pricing</CardTitle>
              <CardDescription>Only the sale date and sale price appear on the invoice.</CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <FieldGroup className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="purchasedOn">Purchase date</FieldLabel>
                    <Input id="purchasedOn" name="purchasedOn" type="date" defaultValue={initialPurchase?.purchasedOn ?? undefined} required={!existing || Boolean(initialPurchase?.purchasedOn)} />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="soldOn">Sale date</FieldLabel>
                    <Input id="soldOn" name="soldOn" type="date" defaultValue={initialInvoice?.soldOn ?? localDate()} required />
                  </Field>
                </FieldGroup>
                {moneyFields.map(({ name, label, required }) => (
                  <Field key={name}>
                    <FieldLabel htmlFor={name}>{label} (USD)</FieldLabel>
                    <Input id={name} name={name} inputMode="decimal" placeholder="0.00" pattern={name === "otherCost" ? "[0-9]{1,7}(\\.[0-9]{0,2})?" : "[0-9]{1,6}(\\.[0-9]{0,2})?"} title="Use up to two decimal places, e.g. 750.00" required={required} value={amounts[name]} onChange={(event) => setAmounts({ ...amounts, [name]: event.target.value })} />
                  </Field>
                ))}
                <Field>
                  <FieldLabel htmlFor="otherCostNote">Other cost note</FieldLabel>
                  <Textarea id="otherCostNote" name="otherCostNote" rows={2} maxLength={600} placeholder="e.g. Delivery and replacement fans" defaultValue={initialPurchase?.otherCostNote} required={requiresCostNote} />
                </Field>
                <p className="flex justify-between gap-3 rounded-lg bg-muted px-3 py-3 text-sm">
                  <span>Gross profit</span>
                  <strong className={profit < 0 ? "text-destructive" : "text-primary"}>{Number.isFinite(profit) ? formatMoney(profit) : "—"}</strong>
                </p>
              </FieldGroup>
            </CardContent>
          </Card>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {existing ? <Button asChild variant="outline"><Link to={`/invoices/${id}`}>Cancel</Link></Button> : null}
          <Button type="submit" disabled={pending}>
            {pending ? <Spinner data-icon="inline-start" /> : null}
            {pending ? "Saving sale…" : existing ? "Save changes" : "Save sale & view invoice"}
            {pending ? null : <ArrowRight data-icon="inline-end" />}
          </Button>
        </div>
      </form>
    </>
  )
}

function moneyInputValue(cents?: number) {
  return cents === undefined ? "" : (cents / 100).toFixed(2)
}
