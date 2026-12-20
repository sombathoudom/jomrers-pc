export type SalesPeriod =
  | { mode: "month"; month: string }
  | { mode: "range"; from: string; through: string }

export type SaleDateRange = { from: string; through: string }

const monthPattern = /^[1-9]\d{3}-(0[1-9]|1[0-2])$/
const datePattern = /^[1-9]\d{3}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/

function isCalendarDate(value: string) {
  if (!datePattern.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function parseSalesPeriod(params: URLSearchParams): SalesPeriod | null {
  const month = params.get("month")
  const from = params.get("from")
  const through = params.get("through")

  if (month && from === null && through === null && monthPattern.test(month)) {
    return { mode: "month", month }
  }
  if (month === null && from && through && isCalendarDate(from) && isCalendarDate(through) && from <= through) {
    return { mode: "range", from, through }
  }
  return null
}

export function salesDateRange(period: SalesPeriod): SaleDateRange {
  if (period.mode === "range") return { from: period.from, through: period.through }

  const [year, month] = period.month.split("-").map(Number)
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return { from: `${period.month}-01`, through: `${period.month}-${lastDay}` }
}

export function salesPeriodParams(period: SalesPeriod) {
  return new URLSearchParams(period.mode === "month"
    ? { month: period.month }
    : { from: period.from, through: period.through })
}
