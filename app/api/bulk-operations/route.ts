import { type NextRequest, NextResponse } from "next/server"
import { BulkOperationsManager, type BulkOperationRequest } from "@/lib/operations/bulk-operations"
import {
  getVessels,
  getCargo,
  getContainers,
  getCustomsEntries,
  getInvoices,
  getPayments,
  getApprovals,
  getDocuments,
} from "@/lib/db/queries"

export async function POST(request: NextRequest) {
  try {
    const body: BulkOperationRequest = await request.json()

    if (!body.operation || !body.entityType || !body.entityIds || body.entityIds.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields: operation, entityType, entityIds",
        },
        { status: 400 }
      )
    }

    // Fetch all data from database
    const [
      vessels,
      cargo,
      containers,
      customs,
      invoices,
      payments,
      approvals,
      documents,
    ] = await Promise.all([
      getVessels(),
      getCargo(),
      getContainers(),
      getCustomsEntries(),
      getInvoices(),
      getPayments(),
      getApprovals(),
      getDocuments(),
    ])

    const dataSource = {
      vessels,
      cargo,
      containers,
      customs,
      invoices,
      payments,
      approvals,
      documents,
    }

    const result = await BulkOperationsManager.executeOperation(body, dataSource)

    return NextResponse.json({
      success: true,
      data: result,
    })
  } catch (error: any) {
    console.error("Bulk operation error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Bulk operation failed",
        details: error.message,
      },
      { status: 500 }
    )
  }
}

