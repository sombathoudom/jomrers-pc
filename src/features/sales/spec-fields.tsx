import { Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export function SpecFields({ rows, setRows }: { rows: string[]; setRows: (rows: string[]) => void }) {
  return (
    <FieldGroup>
      {rows.map((id, index) => (
        <FieldGroup key={id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] sm:items-end">
          <Field className="col-span-2 sm:col-span-1">
            <FieldLabel htmlFor={`part-${id}`}>Part {index + 1}</FieldLabel>
            <Input id={`part-${id}`} name={`part-${id}`} maxLength={50} placeholder="e.g. CPU" required />
          </Field>
          <Field>
            <FieldLabel htmlFor={`detail-${id}`}>Specification</FieldLabel>
            <Input id={`detail-${id}`} name={`detail-${id}`} maxLength={160} placeholder="e.g. Ryzen 5 7600" required />
          </Field>
          <Button type="button" size="icon" variant="outline" className="self-end" aria-label={`Remove part ${index + 1}`} onClick={() => setRows(rows.filter((row) => row !== id))}>
            <Trash2 />
          </Button>
        </FieldGroup>
      ))}
      <Button type="button" variant="outline" size="sm" className="w-fit" disabled={rows.length >= 20} onClick={() => setRows([...rows, crypto.randomUUID()])}>
        <Plus data-icon="inline-start" /> Add a part
      </Button>
    </FieldGroup>
  )
}
