import { ArrowLeft, ArrowRight } from "lucide-react"
import { useState } from "react"
import { ErrorNotice } from "@/components/feedback"
import { PageHeading } from "@/components/page-heading"
import { Button } from "@/components/ui/button"
import { useResource } from "@/hooks/use-resource"
import type { SalesPage } from "../../../shared/sales"
import { SalesTable } from "./sales-table"

export function History() {
  const [cursors, setCursors] = useState<string[]>([])
  const cursor = cursors.at(-1)
  const { value, retry } = useResource<SalesPage>(cursor ? `/sales?before=${encodeURIComponent(cursor)}` : "/sales")
  const next = value?.data?.nextCursor

  return (
    <>
      <PageHeading eyebrow="Records" title="Sales history" description="Review past sales and reopen customer invoices." />
      {value?.error ? <ErrorNotice message={value.error} retry={retry} /> : null}
      {!value?.error ? (
        <SalesTable title="Recorded sales" sales={value?.data?.sales} action={cursor || next ? (
          <nav aria-label="Sales pages" className="flex items-center gap-2">
            <Button size="sm" variant="outline" disabled={!cursor} onClick={() => setCursors((pages) => pages.slice(0, -1))}>
              <ArrowLeft data-icon="inline-start" /> Previous
            </Button>
            <span className="px-1 text-sm text-muted-foreground">Page {cursors.length + 1}</span>
            <Button size="sm" variant="outline" disabled={!next} onClick={() => next && setCursors((pages) => [...pages, next])}>
              Next <ArrowRight data-icon="inline-end" />
            </Button>
          </nav>
        ) : undefined} />
      ) : cursor ? (
        <Button className="mt-4" variant="outline" onClick={() => setCursors((pages) => pages.slice(0, -1))}>Previous page</Button>
      ) : null}
    </>
  )
}
