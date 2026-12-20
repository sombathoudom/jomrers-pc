import { LayoutDashboard, LogOut, Plus, ReceiptText, Wallet } from "lucide-react"
import { Link, NavLink, Outlet } from "react-router"
import { Brand } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { ErrorNotice } from "@/components/feedback"
import { cn } from "@/lib/utils"

const links = [
  { path: "/", label: "Overview", icon: LayoutDashboard },
  { path: "/sales", label: "Sales history", icon: ReceiptText },
  { path: "/expenses", label: "Expenses", icon: Wallet },
]

type ShellProps = { signOut: () => void; signingOut: boolean; error: string }

export function Shell({ signOut, signingOut, error }: ShellProps) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] 2xl:grid-cols-[17rem_minmax(0,1fr)] print:block">
      <aside className="no-print flex flex-col gap-4 border-b border-border bg-sidebar px-4 py-4 sm:px-6 lg:sticky lg:top-0 lg:h-dvh lg:gap-8 lg:overflow-y-auto lg:border-r lg:border-b-0 lg:py-8">
        <div className="flex flex-wrap items-center justify-between gap-3 lg:flex-col lg:items-stretch lg:gap-5">
          <Link to="/" aria-label="Jomrers PC overview"><Brand /></Link>
          <Button asChild size="sm">
            <Link to="/sales/new"><Plus data-icon="inline-start" /> New sale</Link>
          </Button>
        </div>
        <div className="flex flex-col gap-2">
          <p className="hidden px-3 text-xs font-semibold tracking-widest text-muted-foreground uppercase lg:block">Workspace</p>
          <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-1 lg:flex-col lg:items-stretch">
            {links.map(({ path, label, icon: Icon }) => (
              <NavLink key={path} to={path} end className={({ isActive }) => cn(
                "flex items-center gap-2 rounded-lg border border-transparent px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                isActive && "border-primary/20 bg-primary/10 text-primary hover:text-primary",
              )}>
                <Icon className="size-4" aria-hidden="true" /> {label}
              </NavLink>
            ))}
            <Button type="button" variant="ghost" size="sm" className="ml-auto lg:hidden" disabled={signingOut} onClick={signOut}>
              <LogOut data-icon="inline-start" /> Sign out
            </Button>
          </nav>
        </div>
        <Button type="button" variant="ghost" className="mt-auto hidden justify-start lg:inline-flex" disabled={signingOut} onClick={signOut}>
          <LogOut data-icon="inline-start" /> Sign out
        </Button>
      </aside>
      <main className="min-w-0 px-4 py-6 sm:px-8 lg:py-9 2xl:px-12 print:p-0">
        <div className="mx-auto max-w-[96rem] print:max-w-none">
          {error ? <div className="no-print mb-5"><ErrorNotice message={error} /></div> : null}
          <Outlet />
        </div>
      </main>
    </div>
  )
}
