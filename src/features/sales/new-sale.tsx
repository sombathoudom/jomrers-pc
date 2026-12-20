import { useRef, useState, type FormEvent } from "react"
import { ArrowRight } from "lucide-react"
import { useNavigate } from "react-router"
import { ErrorNotice } from "@/components/feedback"
import { PageHeading } from "@/components/page-heading"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { api, errorMessage } from "@/lib/api"
import { saleInputSchema } from "../../../shared/sale-input"
import { calculateProfit, formatMoney, localDate, parseMoney, type SavedSale } from "../../../shared/sales"
import { SpecFields } from "./spec-fields"

const moneyFields = [
  { name: "price", label: "Selling price" },
  { name: "partsCost", label: "Parts cost" },
  { name: "laborCost", label: "Labor cost" },
  { name: "fees", label: "Direct fees" },
] as const

export function NewSale() {
  const [rows, setRows] = useState<string[]>([])
  const [amounts, setAmounts] = useState({ price: "", partsCost: "", laborCost: "", fees: "" })
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  const [id] = useState(() => crypto.randomUUID())
  const saving = useRef(false)
  const navigate = useNavigate()
  const amountsInCents = {
    price: parseMoney(amounts.price),
    partsCost: parseMoney(amounts.partsCost || "0"),
    laborCost: parseMoney(amounts.laborCost || "0"),
    fees: parseMoney(amounts.fees || "0"),
  }
  const profit = calculateProfit(amountsInCents)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving.current) return
    const form = new FormData(event.currentTarget)
    const parsed = saleInputSchema.safeParse({
      id,
      soldOn: form.get("soldOn"),
      customer: form.get("customer"),
      contact: form.get("contact"),
      pcName: form.get("pcName"),
      specs: rows.map((row) => ({ part: form.get(`part-${row}`), detail: form.get(`detail-${row}`) })),
      notes: form.get("notes"),
      ...amountsInCents,
    })
    if (!parsed.success) {
      setError("Enter a customer and PC name, a valid date, and a selling price above zero.")
      return
    }

    saving.current = true
    setPending(true)
    setError("")
    try {
      const sale = await api<SavedSale>("/sales", { method: "POST", body: JSON.stringify(parsed.data) })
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
      <PageHeading eyebrow="New record" title="Record a PC sale" description="Enter the sale once, then download the invoice straight away." />
      <form className="flex flex-col gap-5" onSubmit={submit}>
        {error ? <ErrorNotice message={error} /> : null}
        <div className="grid gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Card>
            <CardHeader>
              <CardTitle>Customer & build</CardTitle>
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
                    <FieldLabel htmlFor="soldOn">Sale date</FieldLabel>
                    <Input id="soldOn" name="soldOn" type="date" defaultValue={localDate()} required />
                  </Field>
                </FieldGroup>
                <Field>
                  <FieldLabel htmlFor="contact">Customer contact (optional)</FieldLabel>
                  <Input id="contact" name="contact" maxLength={160} placeholder="Phone or email" />
                </Field>
                <Field>
                  <FieldLabel htmlFor="pcName">PC name</FieldLabel>
                  <Input id="pcName" name="pcName" maxLength={120} placeholder="e.g. Custom gaming PC" required />
                </Field>
                <SpecFields rows={rows} setRows={setRows} />
                <Field>
                  <FieldLabel htmlFor="notes">Warranty & invoice notes (optional)</FieldLabel>
                  <Textarea id="notes" name="notes" maxLength={600} />
                </Field>
              </FieldGroup>
            </CardContent>
          </Card>
          <Card className="self-start">
            <CardHeader>
              <CardTitle>Pricing & costs</CardTitle>
              <CardDescription>Amounts are in USD. Only the selling price appears on the invoice.</CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                {moneyFields.map(({ name, label }) => (
                  <Field key={name}>
                    <FieldLabel htmlFor={name}>{label} (USD)</FieldLabel>
                    <Input id={name} name={name} inputMode="decimal" placeholder="0.00" pattern={"[0-9]{1,6}(\\.[0-9]{0,2})?"} title="Use up to two decimal places, e.g. 750.00" required={name === "price"} value={amounts[name]} onChange={(event) => setAmounts({ ...amounts, [name]: event.target.value })} />
                  </Field>
                ))}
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
