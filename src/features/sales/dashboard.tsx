import { ArrowRight, CalendarDays, Coins, Monitor, TrendingUp, Wallet, WalletCards } from "lucide-react"
import { Link, useSearchParams } from "react-router"
import { ErrorNotice } from "@/components/feedback"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useResource } from "@/hooks/use-resource"
import { cn } from "@/lib/utils"
import { formatMoney, formatSaleDate, localDate, type DashboardData } from "../../../shared/sales"
import { parseSalesPeriod, salesPeriodParams, type SalesPeriod } from "../../../shared/sales-period"
import { SalesPeriodFilter } from "./sales-period-filter"
import { SalesTable } from "./sales-table"

const monthName = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" })

function periodLabel(period: SalesPeriod) {
  if (period.mode === "month") return monthName.format(new Date(`${period.month}-01T00:00:00Z`))
  const from = formatSaleDate(period.from)
  return period.from === period.through ? from : `${from} – ${formatSaleDate(period.through)}`
}

export function Dashboard() {
  const [searchParams, setSearchParams] = useSearchParams()
  const period: SalesPeriod = parseSalesPeriod(searchParams) ?? { mode: "month", month: localDate().slice(0, 7) }
  const query = salesPeriodParams(period).toString()
  const { value, retry } = useResource<DashboardData>(`/dashboard?${query}`)
  const totals = value?.data?.totals
  const metrics = [
    { label: "Sales revenue", detail: "Total selling price", icon: Coins, value: totals && formatMoney(totals.revenue) },
    { label: "Gross profit", detail: "Revenue minus direct costs", icon: TrendingUp, value: totals && formatMoney(totals.profit), tone: (totals?.profit ?? 0) < 0 ? "text-destructive" : undefined },
    { label: "Expenses", detail: "Business spending in this period", icon: Wallet, value: totals && formatMoney(totals.expenses) },
    { label: "Net profit", detail: "Gross profit minus expenses", icon: WalletCards, value: totals && formatMoney(totals.netProfit), tone: (totals?.netProfit ?? 0) < 0 ? "text-destructive" : "text-primary" },
    { label: "Items sold", detail: "Sales in the selected period", icon: Monitor, value: totals?.count },
  ]

  return (
    <div className="flex flex-col gap-6">
      <header className="overview-banner relative isolate overflow-hidden rounded-2xl border border-border px-5 py-7 sm:px-8 sm:py-9">
        <div className="relative flex max-w-xl flex-col items-start gap-3">
          <Badge variant="secondary"><CalendarDays data-icon="inline-start" /> {periodLabel(period)}</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Sales overview</h1>
          <p className="max-w-md text-sm text-muted-foreground sm:text-base">Review sales, expenses, and net profit by month or date range.</p>
        </div>
      </header>
      <section aria-labelledby="sales-summary" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="sales-summary" className="text-lg font-semibold tracking-tight">Business totals</h2>
          <Badge variant="outline">USD</Badge>
        </div>
        <SalesPeriodFilter
          key={query}
          period={period}
          onApply={(selection) => setSearchParams(salesPeriodParams(selection))}
          onReset={() => setSearchParams({})}
        />
        {value?.error ? <ErrorNotice message={value.error} retry={retry} /> : (
          <div aria-busy={!totals} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:gap-4 2xl:grid-cols-5">
            {metrics.map(({ label, detail, icon: Icon, value, tone }) => (
              <Card key={label} className="gap-3 py-5">
                <CardHeader className="items-center gap-0 px-5">
                  <CardTitle className="text-sm leading-snug font-medium text-muted-foreground">{label}</CardTitle>
                  <CardAction className="row-span-1 self-center">
                    <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary"><Icon className="size-4" aria-hidden="true" /></span>
                  </CardAction>
                </CardHeader>
                <CardContent className="flex flex-col gap-1 px-5">
                  {value === undefined ? <Skeleton className="h-9 w-24 max-w-full" /> : <p className={cn("text-3xl leading-9 font-bold tracking-tight wrap-break-word tabular-nums", tone)}>{value}</p>}
                  <CardDescription className="text-xs">{detail}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
      {!value?.error ? <SalesTable title="Recent sales" sales={value?.data?.sales} filtered headerAction={(
        <Button asChild variant="outline" size="sm">
          <Link to="/sales">All sales <ArrowRight data-icon="inline-end" /></Link>
        </Button>
      )} /> : null}
    </div>
  )
}
