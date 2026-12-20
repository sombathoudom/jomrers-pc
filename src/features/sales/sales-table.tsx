import { ArrowUpRight, Plus, ReceiptText } from "lucide-react"
import { Link } from "react-router"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { formatInvoiceNumber, formatMoney, formatSaleDate, type SaleSummary } from "../../../shared/sales"

export function SalesTable({ sales, title, action }: {
  sales?: SaleSummary[]
  title: string
  action?: React.ReactNode
}) {
  return (
    <Card aria-busy={!sales}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>Open a sale to view and download its invoice.</CardDescription>
      </CardHeader>
      <CardContent>
        {!sales ? (
          <div role="status" aria-label="Loading sales" className="flex flex-col gap-3">
            {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-12 w-full" />)}
          </div>
        ) : sales.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon"><ReceiptText /></EmptyMedia>
              <EmptyTitle>No sales yet</EmptyTitle>
              <EmptyDescription>Record your first PC sale to create an invoice.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button asChild>
                <Link to="/sales/new"><Plus data-icon="inline-start" /> Record a sale</Link>
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice / PC</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Sale</TableHead>
                <TableHead className="text-right">Profit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sales.map((sale) => (
                <TableRow key={sale.id}>
                  <TableCell>
                    <Link to={`/invoices/${sale.id}`} className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
                      {formatInvoiceNumber(sale.invoiceNumber)} <ArrowUpRight className="size-3" aria-hidden="true" />
                    </Link>
                    <p className="max-w-56 truncate text-muted-foreground">{sale.pcName}</p>
                  </TableCell>
                  <TableCell><p className="max-w-44 truncate">{sale.customer}</p></TableCell>
                  <TableCell>{formatSaleDate(sale.soldOn)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatMoney(sale.price)}</TableCell>
                  <TableCell className={cn("text-right font-semibold tabular-nums", sale.profit < 0 ? "text-destructive" : "text-primary")}>
                    {formatMoney(sale.profit)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        {action ? <div className="mt-4 flex justify-end">{action}</div> : null}
      </CardContent>
    </Card>
  )
}
