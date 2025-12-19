import { type NextRequest, NextResponse } from "next/server"
import {
  updateVessel,
  deleteVessel,
  updateCargo,
  deleteCargo,
  updateApproval,
  verifyDocument,
  verifyPayment,
} from "@/lib/db/queries"
import { withRateLimit, strictRateLimit } from "@/lib/rate-limit"

async function bulkOperationHandler(request: NextRequest) {
  const body = await request.json()
  const { operation, entityType, ids, updates } = body

  if (!operation || !entityType || !ids || !Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json(
      { success: false, error: "Missing required fields: operation, entityType, ids" },
      { status: 400 }
    )
  }

  const results: Array<{ id: string; success: boolean; error?: string }> = []

  // Process operations in parallel for better performance
  const operations = ids.map(async (id: string) => {
    try {
      switch (entityType) {
        case "vessels":
          if (operation === "update") {
            const vessel = await updateVessel(id, updates)
            return { id, success: !!vessel, error: vessel ? undefined : "Vessel not found" }
          } else if (operation === "delete") {
            const vessel = await deleteVessel(id)
            return { id, success: !!vessel, error: vessel ? undefined : "Vessel not found" }
          }
          break

        case "cargo":
          if (operation === "update") {
            const cargo = await updateCargo(id, updates)
            return { id, success: !!cargo, error: cargo ? undefined : "Cargo not found" }
          } else if (operation === "delete") {
            const cargo = await deleteCargo(id)
            return { id, success: !!cargo, error: cargo ? undefined : "Cargo not found" }
          }
          break

        case "approvals":
          if (operation === "update") {
            const approval = await updateApproval(id, updates)
            return { id, success: !!approval, error: approval ? undefined : "Approval not found" }
          } else if (operation === "approve") {
            const approval = await updateApproval(id, {
              status: "approved",
              approvedAt: new Date().toISOString(),
              ...updates,
            })
            return { id, success: !!approval, error: approval ? undefined : "Approval not found" }
          } else if (operation === "reject") {
            const approval = await updateApproval(id, {
              status: "rejected",
              rejectedAt: new Date().toISOString(),
              ...updates,
            })
            return { id, success: !!approval, error: approval ? undefined : "Approval not found" }
          } else if (operation === "delete") {
            // Soft delete by updating status
            const approval = await updateApproval(id, {
              status: "cancelled",
              ...updates,
            })
            return { id, success: !!approval, error: approval ? undefined : "Approval not found" }
          }
          break

        case "documents":
          if (operation === "verify") {
            const document = await verifyDocument(id, true)
            return { id, success: !!document, error: document ? undefined : "Document not found" }
          } else if (operation === "delete") {
            // Documents don't have a delete function, so we'll skip or mark as deleted
            // For now, return an error indicating delete is not supported
            return { id, success: false, error: "Document deletion not supported via bulk operations" }
          }
          break

        case "payments":
          if (operation === "verify") {
            // verifyPayment requires verifiedBy parameter
            const verifiedBy = updates.verifiedBy || "system"
            const payment = await verifyPayment(id, verifiedBy)
            return { id, success: !!payment, error: payment ? undefined : "Payment not found" }
          } else if (operation === "delete") {
            // Payments don't have a delete function, so we'll skip or mark as deleted
            // For now, return an error indicating delete is not supported
            return { id, success: false, error: "Payment deletion not supported via bulk operations" }
          }
          break

        default:
          return { id, success: false, error: `Unsupported entity type: ${entityType}` }
      }
      return { id, success: false, error: `Unsupported operation: ${operation}` }
    } catch (error: any) {
      return { id, success: false, error: error.message || "Unknown error" }
    }
  })

  const operationResults = await Promise.all(operations)
  results.push(...operationResults)

  const successCount = results.filter((r) => r.success).length
  const failureCount = results.filter((r) => !r.success).length

  return NextResponse.json({
    success: failureCount === 0,
    message: `Processed ${ids.length} items: ${successCount} succeeded, ${failureCount} failed`,
    results,
    summary: {
      total: ids.length,
      succeeded: successCount,
      failed: failureCount,
    },
  })
}

export const POST = withRateLimit(bulkOperationHandler, strictRateLimit)

