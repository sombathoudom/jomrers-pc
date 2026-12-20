import { CircleAlert } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

export function ErrorNotice({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <Alert variant="destructive" role="alert">
      <CircleAlert />
      <AlertTitle>Something needs your attention</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
      {retry ? <Button className="col-start-2 mt-2 w-fit" size="sm" variant="outline" onClick={retry}>Try again</Button> : null}
    </Alert>
  )
}
