import { useRef, useState } from "react"
import { Download, Pencil, Printer } from "lucide-react"
import { Link, useParams } from "react-router"
import { ErrorNotice } from "@/components/feedback"
import { PageHeading } from "@/components/page-heading"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { useResource } from "@/hooks/use-resource"
import { formatInvoiceNumber, type SaleDetails } from "../../../shared/sales"
import { InvoicePaper } from "./invoice-paper"
import { PurchaseDetails } from "./purchase-details"

export function InvoicePage() {
  const { id } = useParams()
  const { value, retry } = useResource<SaleDetails>(`/sales/${encodeURIComponent(id ?? "")}`)
  const paper = useRef<HTMLElement>(null)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState("")
  const sale = value?.data
  const invoiceNumber = sale ? formatInvoiceNumber(sale.invoice.invoiceNumber) : null

  async function downloadPng() {
    if (!paper.current || !invoiceNumber || exporting) return
    setExportError("")
    setExporting(true)
    const node = paper.current

    try {
      const { toBlob } = await import("html-to-image")
      const blob = await toBlob(node, { backgroundColor: "#ffffff", pixelRatio: 2, skipFonts: true })
      if (!blob) throw new Error("No image generated")
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = `${invoiceNumber}.png`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 5_000)
    } catch {
      setExportError("Couldn’t download the PNG. Try again or choose Print / Save PDF.")
    } finally {
      setExporting(false)
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="Customer copy"
        title={invoiceNumber ?? "Invoice"}
        description="Preview the invoice before printing or sharing a copy."
        action={sale ? (
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline"><Link to={`/sales/${sale.invoice.id}/edit`}><Pencil data-icon="inline-start" /> Edit sale</Link></Button>
            <Button variant="outline" onClick={() => window.print()}><Printer data-icon="inline-start" /> Print / Save PDF</Button>
            <Button disabled={exporting} onClick={downloadPng}>
              {exporting ? <Spinner data-icon="inline-start" /> : <Download data-icon="inline-start" />}
              {exporting ? "Preparing PNG…" : "Download PNG"}
            </Button>
          </div>
        ) : undefined}
      />
      {exportError ? <div className="no-print mb-4"><ErrorNotice message={exportError} /></div> : null}
      {value?.error ? <ErrorNotice message={value.error} retry={retry} /> : null}
      {!value ? (
        <div role="status" aria-label="Loading invoice">
          <Skeleton className="mx-auto h-[28rem] w-full max-w-3xl" />
        </div>
      ) : null}
      {sale ? (
        <>
          <InvoicePaper sale={sale.invoice} paperRef={paper} />
          <PurchaseDetails purchase={sale.purchase} price={sale.invoice.price} />
        </>
      ) : null}
    </>
  )
}
