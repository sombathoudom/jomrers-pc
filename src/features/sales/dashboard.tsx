import { ArrowRight, Coins, Monitor, TrendingUp } from "lucide-react"
import { Link } from "react-router"
import { ErrorNotice } from "@/components/feedback"
import { PageHeading } from "@/components/page-heading"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useResource } from "@/hooks/use-resource"
import { formatMoney, localDate, type DashboardData } from "../../../shared/sales"
import { SalesTable } from "./sales-table"

const monthName = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" })

export function Dashboard() {
  const month = localDate().slice(0, 7)
  const { value, retry } = useResource<DashboardData>(`/dashboard?month=${month}`)
  const totals = value?.data?.totals
  const metrics = [
    { label: "Sales revenue", icon: Coins, value: totals && formatMoney(totals.revenue) },
    { label: "Gross profit", icon: TrendingUp, value: totals && formatMoney(totals.profit) },
    { label: "PCs sold", icon: Monitor, value: totals?.count },
  ]

  return (
    <>
      <PageHeading eyebrow={monthName.format(new Date())} title="Overview" description="Track what you sold, what it cost, and what you earned." />
      {value?.error ? <ErrorNotice message={value.error} retry={retry} /> : (
        <div className="flex flex-col gap-6">
          <section aria-label={totals ? "Monthly totals" : "Loading monthly totals"} aria-busy={!totals} className="grid gap-3 sm:grid-cols-3">
            {metrics.map(({ label, icon: Icon, value }) => (
              <Card key={label}>
                <CardHeader className="grid-cols-[1fr_auto] items-center">
                  <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
                  <Icon className="size-4 text-primary" aria-hidden="true" />
                </CardHeader>
                <CardContent>
                  {value === undefined ? <Skeleton className="h-8 w-24" /> : <p className="text-2xl font-semibold tabular-nums">{value}</p>}
                </CardContent>
              </Card>
            ))}
          </section>
          <SalesTable title="Recent sales" sales={value?.data?.sales} action={value?.data?.sales.length ? (
            <Button asChild variant="outline" size="sm">
              <Link to="/sales">All sales <ArrowRight data-icon="inline-end" /></Link>
            </Button>
          ) : undefined} />
        </div>
      )}
    </>
  )
}
