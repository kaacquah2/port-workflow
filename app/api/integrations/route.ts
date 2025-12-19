import { type NextRequest, NextResponse } from "next/server"
import { authenticateRequest } from "@/lib/api-auth"
import { IntegrationManager } from "@/lib/integrations/integration-manager"
import type { IntegrationType } from "@/lib/integrations/integration-manager"

export async function GET(request: NextRequest) {
  try {
    const authResult = await authenticateRequest(request)

    if (!authResult.success || !authResult.user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    // Only admins can view integration configs
    if (authResult.user.userRole !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 })
    }

    const configs = IntegrationManager.getAllConfigs()

    return NextResponse.json({
      success: true,
      data: configs,
    })
  } catch (error: any) {
    console.error("Error fetching integration configs:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const authResult = await authenticateRequest(request)

    if (!authResult.success || !authResult.user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    // Only admins can update integration configs
    if (authResult.user.userRole !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 })
    }

    const body = await request.json()
    const { type, ...updates } = body

    if (!type) {
      return NextResponse.json({ success: false, error: "Integration type is required" }, { status: 400 })
    }

    IntegrationManager.updateConfig(type as IntegrationType, updates)

    return NextResponse.json({
      success: true,
      message: "Integration configuration updated",
    })
  } catch (error: any) {
    console.error("Error updating integration config:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

