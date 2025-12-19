import { type NextRequest, NextResponse } from "next/server"
import { withRateLimit, standardRateLimit } from "@/lib/rate-limit"

/**
 * Get list of available n8n workflows
 */
async function getWorkflowsHandler(request: NextRequest) {
  const n8nApiUrl = process.env.N8N_API_URL
  const n8nApiKey = process.env.N8N_API_KEY

  if (!n8nApiUrl || !n8nApiKey) {
    return NextResponse.json(
      {
        success: false,
        error: "n8n API not configured",
        message: "N8N_API_URL and N8N_API_KEY must be set in environment variables",
      },
      { status: 500 }
    )
  }

  try {
    const response = await fetch(`${n8nApiUrl}/workflows`, {
      headers: {
        "X-N8N-API-KEY": n8nApiKey,
        "Content-Type": "application/json",
      },
    })

    if (!response.ok) {
      throw new Error(`n8n API responded with ${response.status}`)
    }

    const workflows = await response.json()

    return NextResponse.json({
      success: true,
      data: workflows,
    })
  } catch (error: any) {
    console.error("[n8n] Failed to fetch workflows:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch workflows from n8n",
        details: error.message,
      },
      { status: 500 }
    )
  }
}

/**
 * Get workflow execution history
 */
async function getExecutionsHandler(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const workflowId = searchParams.get("workflowId")
  const limit = searchParams.get("limit") || "10"

  const n8nApiUrl = process.env.N8N_API_URL
  const n8nApiKey = process.env.N8N_API_KEY

  if (!n8nApiUrl || !n8nApiKey) {
    return NextResponse.json(
      {
        success: false,
        error: "n8n API not configured",
      },
      { status: 500 }
    )
  }

  try {
    const url = workflowId
      ? `${n8nApiUrl}/executions?workflowId=${workflowId}&limit=${limit}`
      : `${n8nApiUrl}/executions?limit=${limit}`

    const response = await fetch(url, {
      headers: {
        "X-N8N-API-KEY": n8nApiKey,
        "Content-Type": "application/json",
      },
    })

    if (!response.ok) {
      throw new Error(`n8n API responded with ${response.status}`)
    }

    const executions = await response.json()

    return NextResponse.json({
      success: true,
      data: executions,
    })
  } catch (error: any) {
    console.error("[n8n] Failed to fetch executions:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch executions from n8n",
        details: error.message,
      },
      { status: 500 }
    )
  }
}

export const GET = withRateLimit(
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url)
    const executions = searchParams.get("executions")

    if (executions === "true") {
      return getExecutionsHandler(request)
    }
    return getWorkflowsHandler(request)
  },
  standardRateLimit
)

