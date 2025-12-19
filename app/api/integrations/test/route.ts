import { type NextRequest, NextResponse } from "next/server"
import { authenticateRequest } from "@/lib/api-auth"
import { IntegrationManager } from "@/lib/integrations/integration-manager"
import type { IntegrationType } from "@/lib/integrations/integration-manager"

export async function POST(request: NextRequest) {
  try {
    const authResult = await authenticateRequest(request)

    if (!authResult.success || !authResult.user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    // Only admins can test integrations
    if (authResult.user.userRole !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 })
    }

    const body = await request.json()
    const { type } = body

    if (!type) {
      return NextResponse.json({ success: false, error: "Integration type is required" }, { status: 400 })
    }

    const result = await IntegrationManager.testIntegration(type as IntegrationType)

    return NextResponse.json({
      success: result.success,
      data: result,
    })
  } catch (error: any) {
    console.error("Error testing integration:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

