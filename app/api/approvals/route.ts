import { type NextRequest, NextResponse } from "next/server"
import { getApprovals, getPendingApprovals, getApproval, createApproval, updateApproval, createAuditLog } from "@/lib/db/queries"
import { createClient } from "@/lib/supabase/server"
import { withAuth, type AuthContext } from "@/lib/api-auth"
import { parsePagination, paginateData } from "@/lib/pagination"

async function getApprovalsHandler(request: NextRequest, context: AuthContext) {
  try {
    const { searchParams } = new URL(request.url)
    const role = searchParams.get("role")
    const status = searchParams.get("status")
    const type = searchParams.get("type")
    const search = searchParams.get("search")

    let approvals = role ? await getPendingApprovals(role) : await getApprovals()

    // Apply filters
    if (status) {
      approvals = approvals.filter((a) => a.status === status)
    }
    if (type) {
      approvals = approvals.filter((a) => a.type === type)
    }
    if (search) {
      const searchLower = search.toLowerCase()
      approvals = approvals.filter(
        (a) =>
          a.referenceId.toLowerCase().includes(searchLower) ||
          a.type.toLowerCase().includes(searchLower) ||
          (a.comments && a.comments.toLowerCase().includes(searchLower))
      )
    }

    // Apply pagination
    const paginationParams = parsePagination(request)
    const result = paginateData(approvals, paginationParams)

    return NextResponse.json({ success: true, ...result })
  } catch (error: any) {
    console.error("Error fetching approvals:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export const GET = withAuth(getApprovalsHandler)

async function createApprovalHandler(request: NextRequest, context: AuthContext) {
  try {
    const body = await request.json()
    console.log("[v0] API: Creating approval request", body)

    const approval = await createApproval({
      type: body.type,
      referenceId: body.referenceId,
      requestedBy: body.requestedBy,
      requestedAt: body.requestedAt || new Date().toISOString(),
      approvedBy: body.approvedBy,
      approvedAt: body.approvedAt,
      status: body.status || "pending",
      level: body.level || 1,
      nextApprover: body.nextApprover,
      comments: body.comments,
      amount: body.amount,
    })

    // Create audit log
    await createAuditLog({
      userId: body.requestedBy,
      userName: "User",
      action: "CREATE_APPROVAL",
      entityType: "approval",
      entityId: approval.id,
      details: `Created ${approval.type} approval for ${approval.referenceId}`,
      timestamp: new Date().toISOString(),
    })

    // Trigger n8n approval chain workflow
    try {
      const { triggerApprovalChain } = await import("@/lib/n8n/trigger")
      await triggerApprovalChain(approval.id, approval)
      console.log(`[n8n] Triggered approval chain workflow for ${approval.id}`)
    } catch (error) {
      console.error("[n8n] Failed to trigger approval chain workflow:", error)
    }

    return NextResponse.json({
      success: true,
      message: "Approval request created",
      data: approval,
    })
  } catch (error: any) {
    console.error("Error creating approval:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export const POST = withAuth(createApprovalHandler)

async function updateApprovalHandler(request: NextRequest, context: AuthContext) {
  // Check if user has permission to approve
  if (!context.userRole || (context.userRole !== 'ADMIN' && context.userRole !== 'PORT_MANAGER' && context.userRole !== 'PORT_EXEC')) {
    return NextResponse.json({ success: false, error: "Insufficient permissions to update approvals" }, { status: 403 })
  }
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")
    const body = await request.json()

    if (!id) {
      return NextResponse.json({ success: false, error: "Approval ID required" }, { status: 400 })
    }

    const approval = await updateApproval(id, body)

    if (!approval) {
      return NextResponse.json({ success: false, error: "Approval not found" }, { status: 404 })
    }

    console.log("[v0] API: Approval updated", id, body)
    return NextResponse.json({ success: true, data: approval })
  } catch (error: any) {
    console.error("Error updating approval:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export const PATCH = withAuth(updateApprovalHandler, ['canApproveVessel', 'canExecutiveApprove'])

async function deleteApprovalHandler(request: NextRequest, context: AuthContext) {
  // Only admins can delete approvals
  if (context.userRole !== 'ADMIN') {
    return NextResponse.json({ success: false, error: "Only administrators can delete approvals" }, { status: 403 })
  }
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ success: false, error: "Approval ID required" }, { status: 400 })
    }

    // Get approval before deleting for audit log
    const approval = await getApproval(id)
    if (!approval) {
      return NextResponse.json({ success: false, error: "Approval not found" }, { status: 404 })
    }

    // Delete from database
    const supabase = await createClient()
    const { error } = await supabase.from('approvals').delete().eq('id', id)

    if (error) throw error

    return NextResponse.json({ success: true, message: "Approval deleted successfully", data: approval })
  } catch (error: any) {
    console.error("Error deleting approval:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export const DELETE = withAuth(deleteApprovalHandler, ['canManageUsers'])
