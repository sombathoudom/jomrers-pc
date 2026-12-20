import { useState, type FormEvent } from "react"
import { ListFilter, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { parseSalesPeriod, salesDateRange, type SalesPeriod } from "../../../shared/sales-period"

export function SalesPeriodFilter({ period, onApply, onReset }: {
  period: SalesPeriod
  onApply: (period: SalesPeriod) => void
  onReset: () => void
}) {
  const { from, through } = salesDateRange(period)
  const [mode, setMode] = useState(period.mode)
  const [error, setError] = useState("")

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const params = new URLSearchParams()
    for (const name of ["month", "from", "through"]) {
      const value = fields.get(name)
      if (typeof value === "string") params.set(name, value)
    }
    const selection = parseSalesPeriod(params)
    if (!selection) {
      setError("Choose a valid month, or enter dates with the start on or before the end.")
      return
    }
    setError("")
    onApply(selection)
  }

  return (
    <form aria-label="Filter sales totals" onSubmit={submit} onReset={() => {
      setMode("month")
      setError("")
      onReset()
    }} className="rounded-xl border border-border bg-card px-4 py-4">
      <FieldGroup className="flex-row flex-wrap items-end gap-3">
        <Field className="w-auto min-w-32 flex-1 md:max-w-40">
          <FieldLabel htmlFor="period-mode">Filter by</FieldLabel>
          <NativeSelect id="period-mode" value={mode} onChange={(event) => {
            setMode(event.target.value === "range" ? "range" : "month")
            setError("")
          }}>
            <NativeSelectOption value="month">Month</NativeSelectOption>
            <NativeSelectOption value="range">Date range</NativeSelectOption>
          </NativeSelect>
        </Field>
        {mode === "month" ? (
          <Field data-invalid={error ? true : undefined} className="w-auto min-w-40 flex-1 md:max-w-52">
            <FieldLabel htmlFor="report-month">Month</FieldLabel>
            <Input id="report-month" name="month" type="month" min="1000-01" max="9999-12" placeholder="YYYY-MM" defaultValue={from.slice(0, 7)} required aria-invalid={Boolean(error)} />
          </Field>
        ) : (
          <>
            <Field data-invalid={error ? true : undefined} className="w-auto min-w-36 flex-1 md:max-w-52">
              <FieldLabel htmlFor="report-from">From date</FieldLabel>
              <Input id="report-from" name="from" type="date" min="1000-01-01" max="9999-12-31" defaultValue={from} required aria-invalid={Boolean(error)} />
            </Field>
            <Field data-invalid={error ? true : undefined} className="w-auto min-w-36 flex-1 md:max-w-52">
              <FieldLabel htmlFor="report-through">To date</FieldLabel>
              <Input id="report-through" name="through" type="date" min="1000-01-01" max="9999-12-31" defaultValue={through} required aria-invalid={Boolean(error)} />
            </Field>
          </>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="outline"><ListFilter data-icon="inline-start" /> Apply filter</Button>
          <Button type="reset" variant="ghost"><RotateCcw data-icon="inline-start" /> Reset</Button>
        </div>
      </FieldGroup>
      {error ? <p role="alert" className="mt-2 text-sm text-destructive">{error}</p> : null}
    </form>
  )
}
