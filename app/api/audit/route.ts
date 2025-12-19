import { type NextRequest, NextResponse } from "next/server"
import { getAuditLogs, createAuditLog } from "@/lib/db/queries"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const entityId = searchParams.get("entityId")
    const userId = searchParams.get("userId")
    const action = searchParams.get("action")

    const auditLogs = await getAuditLogs({
      entityId: entityId || undefined,
      userId: userId || undefined,
      action: action || undefined,
    })

    return NextResponse.json({ success: true, data: auditLogs })
  } catch (error: any) {
    console.error("Error fetching audit logs:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const log = await createAuditLog({
      userId: body.userId,
      userName: body.userName || "Unknown",
      action: body.action,
      entityType: body.entityType,
      entityId: body.entityId,
      details: body.details,
      ipAddress: body.ipAddress,
      timestamp: body.timestamp || new Date().toISOString(),
    })

    return NextResponse.json({
      success: true,
      message: "Audit log created",
      data: log,
    })
  } catch (error: any) {
    console.error("Error creating audit log:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
