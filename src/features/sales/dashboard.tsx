import { ArrowRight, CalendarDays, Coins, Monitor, TrendingUp } from "lucide-react"
import { Link } from "react-router"
import { ErrorNotice } from "@/components/feedback"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useResource } from "@/hooks/use-resource"
import { cn } from "@/lib/utils"
import { formatMoney, localDate, type DashboardData } from "../../../shared/sales"
import { SalesTable } from "./sales-table"

const monthName = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" })

export function Dashboard() {
  const today = new Date()
  const month = localDate(today).slice(0, 7)
  const { value, retry } = useResource<DashboardData>(`/dashboard?month=${month}`)
  const totals = value?.data?.totals
  const metrics = [
    { label: "Sales revenue", detail: "Total selling price", icon: Coins, value: totals && formatMoney(totals.revenue) },
    { label: "Gross profit", detail: "Revenue minus direct costs", icon: TrendingUp, value: totals && formatMoney(totals.profit), tone: (totals?.profit ?? 0) < 0 ? "text-destructive" : "text-primary" },
    { label: "Items sold", detail: "Sales recorded this month", icon: Monitor, value: totals?.count },
  ]

  return (
    <div className="flex flex-col gap-6">
      <header className="overview-banner relative isolate overflow-hidden rounded-2xl border border-border px-5 py-7 sm:px-8 sm:py-9">
        <div className="relative flex max-w-xl flex-col items-start gap-3">
          <Badge variant="secondary"><CalendarDays data-icon="inline-start" /> {monthName.format(today)}</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Sales overview</h1>
          <p className="max-w-md text-sm text-muted-foreground sm:text-base">See how sales are doing this month and open recent invoices.</p>
        </div>
      </header>
      {value?.error ? <ErrorNotice message={value.error} retry={retry} /> : (
        <>
          <section aria-labelledby="monthly-summary" aria-busy={!totals} className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <h2 id="monthly-summary" className="text-lg font-semibold tracking-tight">This month</h2>
              <Badge variant="outline">USD</Badge>
            </div>
            <div className="grid gap-3 sm:grid-cols-3 xl:gap-4">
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
          </section>
          <SalesTable title="Recent sales" sales={value?.data?.sales} headerAction={value?.data?.sales.length ? (
            <Button asChild variant="outline" size="sm">
              <Link to="/sales">All sales <ArrowRight data-icon="inline-end" /></Link>
            </Button>
          ) : undefined} />
        </>
      )}
    </div>
  )
}
