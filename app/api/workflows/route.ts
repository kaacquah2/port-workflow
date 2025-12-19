import { type NextRequest, NextResponse } from "next/server"
import { getWorkflows, getWorkflow, createWorkflow, updateWorkflow, createWorkflowStep } from "@/lib/db/queries"
import {
  triggerVesselClearance,
  triggerCargoInspection,
  triggerApprovalChain,
  triggerCustomsClearance,
} from "@/lib/n8n/trigger"
import { withRateLimit, standardRateLimit } from "@/lib/rate-limit"
import { withAuth, type AuthContext } from "@/lib/api-auth"
import { parsePagination, paginateData } from "@/lib/pagination"

async function getWorkflowsHandler(request: NextRequest, context: AuthContext) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")
    const entityId = searchParams.get("entityId")
    const type = searchParams.get("type")
    const search = searchParams.get("search")

    let workflows = await getWorkflows()

    // Apply filters
    if (status) {
      workflows = workflows.filter(w => w.status === status)
    }
    if (entityId) {
      workflows = workflows.filter(w => w.entityId === entityId)
    }
    if (type) {
      workflows = workflows.filter(w => w.type === type)
    }
    if (search) {
      const searchLower = search.toLowerCase()
      workflows = workflows.filter(
        (w) =>
          w.entityId.toLowerCase().includes(searchLower) ||
          w.type.toLowerCase().includes(searchLower)
      )
    }

    // Sort by created date (newest first)
    workflows.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    // Apply pagination
    const paginationParams = parsePagination(request)
    const result = paginateData(workflows, paginationParams)

    return NextResponse.json({ success: true, ...result })
  } catch (error: any) {
    console.error("Error fetching workflows:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export const GET = withRateLimit(withAuth(getWorkflowsHandler), standardRateLimit)

async function createWorkflowHandler(request: NextRequest, context: AuthContext) {
  // Permission check is handled by withAuth wrapper with 'canManageWorkflows' permission
  const body = await request.json()
  const { type, entityId, triggeredBy, entityData } = body

  if (!type || !entityId || !triggeredBy) {
    return NextResponse.json(
      { success: false, error: "Missing required fields: type, entityId, triggeredBy" },
      { status: 400 }
    )
  }

  // Create workflow record in database
  const workflow = await createWorkflow({
    type,
    entityId,
    triggeredBy,
    status: "running",
  })

  // Trigger actual n8n workflow based on type
  let n8nResult
  try {
    switch (type) {
      case "vessel_clearance":
        n8nResult = await triggerVesselClearance(entityId, entityData || {})
        break
      case "cargo_inspection":
        n8nResult = await triggerCargoInspection(entityId, entityData || {})
        break
      case "approval_processing":
      case "approval_chain":
        n8nResult = await triggerApprovalChain(entityId, entityData || {})
        break
      case "customs_clearance":
        n8nResult = await triggerCustomsClearance(entityId, entityData || {})
        break
      default:
        console.warn(`[Workflow] Unknown workflow type: ${type}, skipping n8n trigger`)
    }

    if (n8nResult && !n8nResult.success) {
      console.error(`[Workflow] n8n trigger failed: ${n8nResult.error}`)
      // Update workflow status to failed
      await updateWorkflow(workflow.id, {
        status: "failed",
      })
    } else if (n8nResult?.success) {
      // Update workflow with execution ID if available
      await updateWorkflow(workflow.id, {
        status: "running",
      })
    }
  } catch (error: any) {
    console.error(`[Workflow] Error triggering n8n workflow:`, error)
    await updateWorkflow(workflow.id, {
      status: "failed",
    })
  }

  // Create workflow steps if provided
  if (body.steps && Array.isArray(body.steps)) {
    for (const step of body.steps) {
      await createWorkflowStep(workflow.id, {
        name: step.name,
        status: step.status || "pending",
        assignedTo: step.assignedTo,
        completedBy: step.completedBy,
        startedAt: step.startedAt,
        completedAt: step.completedAt,
        automatedAction: step.automatedAction || false,
      })
    }
  }

  // Fetch updated workflow with steps
  const result = await getWorkflow(workflow.id)

  if (!result) {
    return NextResponse.json({ success: false, error: "Failed to create workflow" }, { status: 500 })
  }

  return NextResponse.json({
    success: true,
    message: "Workflow initiated",
    data: {
      ...result,
      n8nTriggered: n8nResult?.success || false,
      n8nExecutionId: n8nResult?.executionId,
    },
  })
}

export const POST = withAuth(createWorkflowHandler, ['canManageWorkflows'])

async function updateWorkflowHandler(request: NextRequest, context: AuthContext) {
  // Permission check is handled by withAuth wrapper with 'canManageWorkflows' permission
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")
    const body = await request.json()

    if (!id) {
      return NextResponse.json({ success: false, error: "Workflow ID required" }, { status: 400 })
    }

    const workflow = await updateWorkflow(id, body)
    if (!workflow) {
      return NextResponse.json({ success: false, error: "Workflow not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: workflow })
  } catch (error: any) {
    console.error("Error updating workflow:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export const PATCH = withAuth(updateWorkflowHandler, ['canManageWorkflows'])

async function deleteWorkflowHandler(request: NextRequest, context: AuthContext) {
  // Only admins and port managers can delete workflows
  if (!context.userRole || (context.userRole !== 'ADMIN' && context.userRole !== 'PORT_MANAGER')) {
    return NextResponse.json({ success: false, error: "Insufficient permissions to delete workflows" }, { status: 403 })
  }
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ success: false, error: "Workflow ID required" }, { status: 400 })
    }

    // Get workflow before deleting
    const workflow = await getWorkflow(id)
    if (!workflow) {
      return NextResponse.json({ success: false, error: "Workflow not found" }, { status: 404 })
    }

    // Delete from database (cascade will delete steps)
    const { createClient } = await import("@/lib/supabase/server")
    const supabase = await createClient()
    const { error } = await supabase.from('workflows').delete().eq('id', id)

    if (error) throw error

    return NextResponse.json({ success: true, message: "Workflow deleted successfully", data: workflow })
  } catch (error: any) {
    console.error("Error deleting workflow:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export const DELETE = withAuth(deleteWorkflowHandler, ['canManageWorkflows'])
