/**
 * Audit Logger
 * Automatically logs user actions for security and compliance
 */

import { type NextRequest, NextResponse } from "next/server"
import { createAuditLog } from "@/lib/db/queries"
import type { AuthContext } from "@/lib/api-auth"

export interface AuditLogData {
  action: string
  entityType: string
  entityId?: string
  details?: string
  success?: boolean
  error?: string
}

/**
 * Get client IP address from request
 */
function getClientIP(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    request.headers.get("cf-connecting-ip") ||
    "unknown"
  )
}

/**
 * Create audit log entry
 */
export async function logAuditEvent(
  request: NextRequest,
  context: AuthContext,
  data: AuditLogData
): Promise<void> {
  try {
    await createAuditLog({
      userId: context.userId,
      userName: `${context.userRole}`, // Will be enhanced with actual name
      action: data.action,
      entityType: data.entityType,
      entityId: data.entityId || "",
      details: data.details || JSON.stringify({ success: data.success, error: data.error }),
      timestamp: new Date().toISOString(),
      ipAddress: getClientIP(request),
    })
  } catch (error) {
    // Don't fail the request if audit logging fails
    console.error("[Audit] Failed to log event:", error)
  }
}

/**
 * Middleware to automatically log API requests
 */
export function withAuditLogging(
  handler: (request: NextRequest, context: AuthContext) => Promise<NextResponse>,
  action: string,
  entityType: string
) {
  return async (request: NextRequest, context: AuthContext): Promise<NextResponse> => {
    const method = request.method
    const url = new URL(request.url)
    const entityId = url.searchParams.get("id") || undefined

    // Log request
    await logAuditEvent(request, context, {
      action: `${method} ${action}`,
      entityType,
      entityId,
      details: `API ${method} request to ${url.pathname}`,
    })

    try {
      const response = await handler(request, context)

      // Log response
      const responseData = await response.clone().json().catch(() => ({}))
      await logAuditEvent(request, context, {
        action: `${method} ${action}`,
        entityType,
        entityId,
        success: response.ok,
        details: response.ok
          ? `Success: ${method} ${action}`
          : `Failed: ${responseData.error || "Unknown error"}`,
        error: response.ok ? undefined : responseData.error,
      })

      return response
    } catch (error: any) {
      // Log error
      await logAuditEvent(request, context, {
        action: `${method} ${action}`,
        entityType,
        entityId,
        success: false,
        error: error.message,
        details: `Error: ${error.message}`,
      })

      throw error
    }
  }
}

