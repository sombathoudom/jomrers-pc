import { useRef, useState, type FormEvent } from "react"
import { ArrowRight } from "lucide-react"
import { useNavigate } from "react-router"
import { ErrorNotice } from "@/components/feedback"
import { PageHeading } from "@/components/page-heading"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { api, errorMessage } from "@/lib/api"
import { saleInputSchema } from "../../../shared/sale-input"
import { calculateProfit, formatMoney, localDate, MAX_SPECIFICATIONS_LENGTH, parseMoney, SALE_CATEGORIES } from "../../../shared/sales"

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
  const [amounts, setAmounts] = useState({ price: "", buyPrice: "", otherCost: "" })
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  const [id] = useState(() => crypto.randomUUID())
  const saving = useRef(false)
  const navigate = useNavigate()
  const amountsInCents = {
    price: parseMoney(amounts.price),
    buyPrice: parseMoney(amounts.buyPrice),
    otherCost: parseMoney(amounts.otherCost || "0"),
  }
  const profit = calculateProfit(amountsInCents)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving.current) return
    const form = new FormData(event.currentTarget)
    const parsed = saleInputSchema.safeParse({
      id,
      purchasedOn: form.get("purchasedOn"),
      soldOn: form.get("soldOn"),
      customer: form.get("customer"),
      contact: form.get("contact"),
      category: form.get("category"),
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
      const sale = await api<{ id: string }>("/sales", { method: "POST", body: JSON.stringify(parsed.data) })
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
      <PageHeading eyebrow="New record" title="Record a sale" description="Enter the item details and what it cost, then download the customer’s invoice." />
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
                    <Input id="customer" name="customer" maxLength={120} required />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="category">Category</FieldLabel>
                    <NativeSelect id="category" name="category" defaultValue="" required>
                      <NativeSelectOption value="" disabled>Select a category</NativeSelectOption>
                      {SALE_CATEGORIES.map((category) => <NativeSelectOption key={category} value={category}>{category}</NativeSelectOption>)}
                    </NativeSelect>
                  </Field>
                </FieldGroup>
                <Field>
                  <FieldLabel htmlFor="contact">Customer contact (optional)</FieldLabel>
                  <Input id="contact" name="contact" maxLength={160} placeholder="Phone or email" />
                </Field>
                <Field>
                  <FieldLabel htmlFor="specifications">Item details & specifications</FieldLabel>
                  <Textarea id="specifications" name="specifications" rows={7} maxLength={MAX_SPECIFICATIONS_LENGTH} placeholder={specificationsExample} aria-describedby="specifications-help" required />
                  <FieldDescription id="specifications-help">Paste a parts list or enter the model and details. Line breaks are kept on the invoice.</FieldDescription>
                </Field>
                <Field>
                  <FieldLabel htmlFor="notes">Warranty & invoice notes (optional)</FieldLabel>
                  <Textarea id="notes" name="notes" maxLength={600} />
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
                    <Input id="purchasedOn" name="purchasedOn" type="date" required />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="soldOn">Sale date</FieldLabel>
                    <Input id="soldOn" name="soldOn" type="date" defaultValue={localDate()} required />
                  </Field>
                </FieldGroup>
                {moneyFields.map(({ name, label, required }) => (
                  <Field key={name}>
                    <FieldLabel htmlFor={name}>{label} (USD)</FieldLabel>
                    <Input id={name} name={name} inputMode="decimal" placeholder="0.00" pattern={"[0-9]{1,6}(\\.[0-9]{0,2})?"} title="Use up to two decimal places, e.g. 750.00" required={required} value={amounts[name]} onChange={(event) => setAmounts({ ...amounts, [name]: event.target.value })} />
                  </Field>
                ))}
                <Field>
                  <FieldLabel htmlFor="otherCostNote">Other cost note</FieldLabel>
                  <Textarea id="otherCostNote" name="otherCostNote" rows={2} maxLength={600} placeholder="e.g. Delivery and replacement fans" required={amountsInCents.otherCost > 0} />
                </Field>
                <p className="flex justify-between gap-3 rounded-lg bg-muted px-3 py-3 text-sm">
                  <span>Gross profit</span>
                  <strong className={profit < 0 ? "text-destructive" : "text-primary"}>{Number.isFinite(profit) ? formatMoney(profit) : "—"}</strong>
                </p>
              </FieldGroup>
            </CardContent>
          </Card>
        </div>
        <Button className="self-end" type="submit" disabled={pending}>
          {pending ? <Spinner data-icon="inline-start" /> : null}
          {pending ? "Saving sale…" : "Save sale & view invoice"}
          {pending ? null : <ArrowRight data-icon="inline-end" />}
        </Button>
      </form>
    </>
  )
}
