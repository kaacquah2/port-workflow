/**
 * Security Events API
 * Get security monitoring events
 */

import { type NextRequest, NextResponse } from "next/server"
import { withAuth, type AuthContext } from "@/lib/api-auth"
import { getRecentSecurityEvents, getSecurityEventsByType, getSecurityEventsBySeverity } from "@/lib/security/security-monitor"

async function getSecurityEventsHandler(request: NextRequest, context: AuthContext) {
  // Only admins can view security events
  if (context.userRole !== "ADMIN") {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 403 })
  }

  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get("type") as "failed_login" | "rate_limit_exceeded" | "unauthorized_access" | "suspicious_activity" | "data_breach_attempt" | null
    const severity = searchParams.get("severity") as "low" | "medium" | "high" | "critical" | null
    const limit = parseInt(searchParams.get("limit") || "100")

    let events

    if (type) {
      events = getSecurityEventsByType(type)
    } else if (severity) {
      events = getSecurityEventsBySeverity(severity)
    } else {
      events = getRecentSecurityEvents(limit)
    }

    return NextResponse.json({
      success: true,
      data: events,
      count: events.length,
    })
  } catch (error: any) {
    console.error("Error fetching security events:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export const GET = withAuth(getSecurityEventsHandler, ["canManageUsers"])

