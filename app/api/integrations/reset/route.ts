import { type NextRequest, NextResponse } from "next/server"
import { authenticateRequest } from "@/lib/api-auth"
import { IntegrationManager } from "@/lib/integrations/integration-manager"

export async function POST(request: NextRequest) {
  try {
    const authResult = await authenticateRequest(request)

    if (!authResult.success || !authResult.user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    // Only admins can reset mock data
    if (authResult.user.userRole !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 })
    }

    IntegrationManager.resetAllMockData()

    return NextResponse.json({
      success: true,
      message: "All mock data has been reset",
    })
  } catch (error: any) {
    console.error("Error resetting mock data:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

