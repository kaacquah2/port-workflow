/**
 * Monitor and sync workflow status from n8n
 */

export interface WorkflowExecution {
  id: string
  workflowId: string
  finished: boolean
  stoppedAt?: string
  startedAt: string
  mode: string
  retryOf?: string
  retrySuccessId?: string
  status: "success" | "error" | "waiting" | "running"
  data?: any
}

/**
 * Get workflow execution status from n8n
 */
export async function getWorkflowExecutionStatus(executionId: string): Promise<WorkflowExecution | null> {
  try {
    const n8nApiUrl = process.env.N8N_API_URL
    const n8nApiKey = process.env.N8N_API_KEY

    if (!n8nApiUrl || !n8nApiKey) {
      console.warn("[n8n] API credentials not configured")
      return null
    }

    const response = await fetch(`${n8nApiUrl}/executions/${executionId}`, {
      headers: {
        "X-N8N-API-KEY": n8nApiKey,
        "Content-Type": "application/json",
      },
    })

    if (!response.ok) {
      throw new Error(`Failed to get execution status: ${response.status}`)
    }

    return await response.json()
  } catch (error: any) {
    console.error(`[n8n] Failed to get workflow execution status for ${executionId}:`, error)
    return null
  }
}

/**
 * Sync workflow status from n8n to local database
 */
export async function syncWorkflowStatus(workflowId: string, executionId: string) {
  const execution = await getWorkflowExecutionStatus(executionId)

  if (!execution) {
    return { success: false, error: "Could not fetch execution status" }
  }

  // Map n8n status to local workflow status
  let localStatus: "pending" | "running" | "completed" | "failed" = "running"

  if (execution.finished) {
    if (execution.status === "success") {
      localStatus = "completed"
    } else if (execution.status === "error") {
      localStatus = "failed"
    }
  } else if (execution.status === "waiting") {
    localStatus = "pending"
  }

  // Update local workflow record
  // This would typically update the database
  // For now, we'll return the status to be handled by the caller
  return {
    success: true,
    status: localStatus,
    execution,
  }
}

