import { useState, useEffect } from "react"

export interface FormHistoryEntry {
  id: string
  formType: string
  entityId: string
  action: "create" | "update" | "delete"
  changes: Record<string, { old: any; new: any }>
  userId: string
  userName: string
  timestamp: string
}

export function useFormHistory(entityId: string, formType: string) {
  const [history, setHistory] = useState<FormHistoryEntry[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (entityId) {
      fetchHistory()
    }
  }, [entityId, formType])

  const fetchHistory = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/audit?entityId=${entityId}&entityType=${formType}`)
      const result = await response.json()
      if (result.success) {
        setHistory(result.data || [])
      }
    } catch (error) {
      console.error("Failed to fetch form history:", error)
    } finally {
      setLoading(false)
    }
  }

  return { history, loading, refetch: fetchHistory }
}

