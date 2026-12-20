import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { calculateProfit, formatMoney, formatSaleDate, type SaleDetails } from "../../../shared/sales"

export function PurchaseDetails({ purchase, price }: { purchase: SaleDetails["purchase"]; price: number }) {
  const profit = calculateProfit({ price, ...purchase })
  const details = [
    { label: "Purchase date", value: purchase.purchasedOn ? formatSaleDate(purchase.purchasedOn) : "Not recorded" },
    { label: "Buy price", value: formatMoney(purchase.buyPrice) },
    { label: "Other cost", value: formatMoney(purchase.otherCost) },
    { label: "Gross profit", value: formatMoney(profit), tone: profit < 0 ? "text-destructive" : "text-primary" },
  ]

  return (
    <Card className="no-print mx-auto mt-5 w-full max-w-3xl gap-4">
      <CardHeader>
        <CardTitle><h2>Private purchase details</h2></CardTitle>
        <CardDescription>Only visible to you. Excluded from the customer’s invoice.</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {details.map(({ label, value, tone }) => (
            <div key={label}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className={cn("font-semibold tabular-nums", tone)}>{value}</dd>
            </div>
          ))}
          {purchase.otherCostNote ? (
            <div className="col-span-full">
              <dt className="text-sm text-muted-foreground">Other cost note</dt>
              <dd className="wrap-break-word whitespace-pre-wrap">{purchase.otherCostNote}</dd>
            </div>
          ) : null}
        </dl>
      </CardContent>
    </Card>
  )
}
