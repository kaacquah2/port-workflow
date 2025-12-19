"use client"

import { useFormHistory } from "@/lib/hooks/use-form-history"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { History, Loader2 } from "lucide-react"
import { format } from "date-fns"

interface FormHistoryProps {
  entityId: string
  formType: string
}

export function FormHistory({ entityId, formType }: FormHistoryProps) {
  const { history, loading } = useFormHistory(entityId, formType)

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Form History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    )
  }

  if (history.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Form History</CardTitle>
          <CardDescription>No history available for this record</CardDescription>
        </CardHeader>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <History className="h-5 w-5" />
          Form History
        </CardTitle>
        <CardDescription>Audit trail of all changes to this record</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {history.map((entry) => (
            <div key={entry.id} className="border-l-2 border-muted pl-4 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge variant={entry.action === "create" ? "default" : entry.action === "update" ? "secondary" : "destructive"}>
                    {entry.action}
                  </Badge>
                  <span className="text-sm font-medium">{entry.userName}</span>
                </div>
                <span className="text-xs text-muted-foreground">
                  {format(new Date(entry.timestamp), "MMM dd, yyyy HH:mm")}
                </span>
              </div>
              {Object.keys(entry.changes).length > 0 && (
                <div className="text-sm space-y-1">
                  {Object.entries(entry.changes).map(([field, change]) => (
                    <div key={field} className="text-muted-foreground">
                      <span className="font-medium">{field}:</span>{" "}
                      <span className="line-through text-red-500">{String(change.old || "N/A")}</span>{" "}
                      → <span className="text-green-600">{String(change.new || "N/A")}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

