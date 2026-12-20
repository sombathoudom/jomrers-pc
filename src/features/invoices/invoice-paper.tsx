import type { Ref } from "react"
import { formatInvoiceNumber, formatMoney, formatSaleDate, type InvoiceDetails } from "../../../shared/sales"

export function InvoicePaper({ sale, paperRef }: { sale: InvoiceDetails; paperRef: Ref<HTMLElement> }) {
  return (
    <article ref={paperRef} className="invoice-paper mx-auto w-full max-w-3xl rounded-xl p-5 sm:p-9">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#7b9b34] pb-5">
        <div className="flex items-center gap-3">
          <img src="/jomrers-logo.webp" alt="" width="64" height="64" className="rounded-full" />
          <div>
            <p className="text-xl font-bold tracking-tight">Jomrers PC</p>
            <p className="text-sm text-[#4e5649]">Custom PC builds</p>
          </div>
        </div>
        <div>
          <h2 className="text-xl font-bold uppercase">Invoice</h2>
          <p className="font-semibold">{formatInvoiceNumber(sale.invoiceNumber)}</p>
          <p className="text-sm text-[#4e5649]">{formatSaleDate(sale.soldOn)}</p>
        </div>
      </header>
      <section aria-label="Customer" className="py-5">
        <p className="text-xs font-semibold tracking-widest text-[#4e5649] uppercase">Bill to</p>
        <p className="mt-1 font-semibold wrap-break-word">{sale.customer}</p>
        {sale.contact ? <p className="text-sm wrap-break-word text-[#4e5649]">{sale.contact}</p> : null}
      </section>
      <section aria-label="PC purchase" className="border-y border-[#d8ded3] py-4">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
          <p className="font-semibold wrap-break-word">{sale.pcName}</p>
          <p className="font-semibold tabular-nums">{formatMoney(sale.price)}</p>
        </div>
        {sale.specs.length ? (
          <dl className="mt-3 grid gap-x-5 gap-y-1 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,3fr)]">
            {sale.specs.map(({ part, detail }, index) => (
              <div key={index} className="flex flex-wrap gap-x-2 sm:contents">
                <dt className="font-medium wrap-break-word text-[#4e5649]">{part}</dt>
                <dd className="min-w-0 wrap-break-word">{detail}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </section>
      <div className="flex flex-wrap items-center justify-between gap-2 py-5 font-bold">
        <p>Total (USD)</p>
        <p className="text-xl tabular-nums">{formatMoney(sale.price)}</p>
      </div>
      {sale.notes ? (
        <section aria-label="Warranty and notes" className="rounded-md border border-[#d8ded3] p-3">
          <p className="text-xs font-semibold tracking-widest text-[#4e5649] uppercase">Warranty & notes</p>
          <p className="mt-1 text-sm wrap-break-word whitespace-pre-wrap">{sale.notes}</p>
        </section>
      ) : null}
      <footer className="mt-5 text-sm text-[#4e5649]">Thank you for choosing Jomrers PC.</footer>
    </article>
  )
}
