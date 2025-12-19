import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { rolePermissions } from "@/lib/role-config"
import type { UserRole } from "@/lib/types"

export interface AuthContext {
  userId: string
  userRole: UserRole
  organizationId?: string
  organizationType?: string
}

/**
 * Middleware to authenticate API requests
 */
export async function authenticateRequest(request: NextRequest): Promise<{
  success: boolean
  user?: AuthContext
  error?: string
  status?: number
}> {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError) {
      console.error("[API Auth] Auth error:", authError.message, authError.status)
      
      // Check if it's a connection/timeout error
      const errorMessage = authError.message?.toLowerCase() || ''
      if (errorMessage.includes('fetch failed') || 
          errorMessage.includes('timeout') || 
          errorMessage.includes('connect') ||
          errorMessage.includes('network')) {
        // Log security event for connection issues (non-critical)
        try {
          const { logSecurityEvent, getClientIP } = await import("@/lib/security/security-monitor")
          await logSecurityEvent({
            type: "suspicious_activity",
            severity: "low",
            ipAddress: getClientIP(request),
            details: `Supabase connection issue during authentication: ${authError.message}`,
            timestamp: new Date().toISOString(),
          })
        } catch {
          // Ignore if security logging fails
        }
        
        return {
          success: false,
          error: "Service temporarily unavailable - Database connection issue. Please check your internet connection and try again.",
          status: 503,
        }
      }
      
      return {
        success: false,
        error: "Unauthorized - Authentication required",
        status: 401,
      }
    }

    if (!user) {
      console.warn("[API Auth] No user found in session")
      return {
        success: false,
        error: "Unauthorized - Authentication required",
        status: 401,
      }
    }

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("*, organization:organizations(*)")
      .eq("id", user.id)
      .single()

    if (profileError || !profile) {
      return {
        success: false,
        error: "User profile not found",
        status: 404,
      }
    }

    return {
      success: true,
      user: {
        userId: user.id,
        userRole: profile.role as UserRole,
        organizationId: profile.organization_id,
        organizationType: profile.organization?.type,
      },
    }
  } catch (error: any) {
    console.error("Authentication error:", error)
    return {
      success: false,
      error: "Authentication failed",
      status: 500,
    }
  }
}

/**
 * Check if user has required permission
 */
export function hasPermission(userRole: UserRole, permission: keyof typeof rolePermissions[UserRole]): boolean {
  return rolePermissions[userRole][permission] || false
}

/**
 * Wrapper for API routes that require authentication
 * Now includes automatic audit logging and security monitoring
 */
export function withAuth(
  handler: (request: NextRequest, context: AuthContext) => Promise<NextResponse>,
  requiredPermissions?: Array<keyof typeof rolePermissions[UserRole]>
) {
  return async (request: NextRequest) => {
    const authResult = await authenticateRequest(request)

    if (!authResult.success || !authResult.user) {
      // Log failed authentication attempt
      const { logSecurityEvent, getClientIP } = await import("@/lib/security/security-monitor")
      await logSecurityEvent({
        type: "unauthorized_access",
        severity: "medium",
        ipAddress: getClientIP(request),
        details: `Failed authentication attempt to ${request.url}`,
        timestamp: new Date().toISOString(),
      })

      return NextResponse.json(
        { success: false, error: authResult.error || "Unauthorized" },
        { status: authResult.status || 401 }
      )
    }

    // Check permissions if required
    if (requiredPermissions && requiredPermissions.length > 0) {
      const hasAllPermissions = requiredPermissions.every((permission) =>
        authResult.user ? hasPermission(authResult.user.userRole, permission) : false
      )

      if (!hasAllPermissions) {
        // Log unauthorized access attempt
        const { logSecurityEvent, getClientIP } = await import("@/lib/security/security-monitor")
        await logSecurityEvent({
          type: "unauthorized_access",
          severity: "high",
          userId: authResult.user.userId,
          ipAddress: getClientIP(request),
          details: `Permission denied: User ${authResult.user.userId} attempted to access ${request.url} without required permissions: ${requiredPermissions.join(', ')}`,
          timestamp: new Date().toISOString(),
        })

        console.error(`[API Auth] Permission denied for user ${authResult.user.userId} with role ${authResult.user.userRole}. Required permissions: ${requiredPermissions.join(', ')}`)
        console.error(`[API Auth] User permissions:`, rolePermissions[authResult.user.userRole])
        return NextResponse.json(
          { success: false, error: `Insufficient permissions. Required: ${requiredPermissions.join(', ')}` },
          { status: 403 }
        )
      }
    }

    return handler(request, authResult.user)
  }
}

/**
 * Optional auth - returns user if authenticated, but doesn't fail if not
 */
export async function optionalAuth(request: NextRequest): Promise<AuthContext | null> {
  const authResult = await authenticateRequest(request)
  return authResult.success && authResult.user ? authResult.user : null
}

