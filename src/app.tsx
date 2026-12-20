import { lazy, Suspense, useEffect, useState } from "react"
import { Link, Route, Routes } from "react-router"
import { Brand } from "@/components/brand"
import { ErrorNotice } from "@/components/feedback"
import { PageHeading } from "@/components/page-heading"
import { Shell } from "@/components/shell"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { SignIn } from "@/features/auth/sign-in"
import { Dashboard } from "@/features/sales/dashboard"
import { api, errorMessage } from "@/lib/api"

const History = lazy(() => import("@/features/sales/history").then((module) => ({ default: module.History })))
const NewSale = lazy(() => import("@/features/sales/sale-editor").then((module) => ({ default: module.NewSale })))
const EditSale = lazy(() => import("@/features/sales/sale-editor").then((module) => ({ default: module.EditSale })))
const Expenses = lazy(() => import("@/features/expenses/expenses").then((module) => ({ default: module.Expenses })))
const InvoicePage = lazy(() => import("@/features/invoices/invoice-page").then((module) => ({ default: module.InvoicePage })))

function PageSkeleton() {
  return (
    <div role="status" aria-label="Loading page" className="flex flex-col gap-5">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-5 w-60 max-w-full" />
      <Skeleton className="h-72 w-full" />
    </div>
  )
}

export function App() {
  const [status, setStatus] = useState<"loading" | "signed-in" | "signed-out" | "error">("loading")
  const [sessionError, setSessionError] = useState("")
  const [attempt, setAttempt] = useState(0)
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    const controller = new AbortController()
    api<{ signedIn: boolean }>("/auth/session", { signal: controller.signal }).then(
      (result) => {
        if (!controller.signal.aborted) setStatus(result.signedIn ? "signed-in" : "signed-out")
      },
      (error: unknown) => {
        if (controller.signal.aborted) return
        setSessionError(errorMessage(error))
        setStatus("error")
      },
    )
    return () => controller.abort()
  }, [attempt])

  async function signOut() {
    setSigningOut(true)
    setError("")
    try {
      await api("/auth/sign-out", { method: "POST" })
      setStatus("signed-out")
    } catch {
      setError("Couldn’t sign out. Try again.")
    } finally {
      setSigningOut(false)
    }
  }

  if (status === "signed-out") return <SignIn onSignedIn={() => setStatus("signed-in")} />

  if (status !== "signed-in") {
    return (
      <main className="mx-auto flex max-w-md flex-col gap-7 px-5 py-12">
        <Brand />
        {status === "loading" ? <PageSkeleton /> : <ErrorNotice message={sessionError} retry={() => {
          setStatus("loading")
          setAttempt((value) => value + 1)
        }} />}
      </main>
    )
  }

  return (
    <Suspense fallback={<main className="mx-auto max-w-4xl px-5 py-12"><PageSkeleton /></main>}>
      <Routes>
        <Route element={<Shell signOut={signOut} signingOut={signingOut} error={error} />}>
          <Route index element={<Dashboard />} />
          <Route path="sales" element={<History />} />
          <Route path="sales/new" element={<NewSale />} />
          <Route path="sales/:id/edit" element={<EditSale />} />
          <Route path="expenses" element={<Expenses />} />
          <Route path="invoices/:id" element={<InvoicePage />} />
          <Route path="*" element={
            <PageHeading eyebrow="404" title="Page not found" description="This page doesn’t exist." action={<Button asChild><Link to="/">Back to overview</Link></Button>} />
          } />
        </Route>
      </Routes>
    </Suspense>
  )
}
