/**
 * Security Monitor
 * Monitors and alerts on suspicious activities
 */

import { type NextRequest } from "next/server"
import { createAuditLog } from "@/lib/db/queries"
import type { AuthContext } from "@/lib/api-auth"

export interface SecurityEvent {
  type: "failed_login" | "rate_limit_exceeded" | "unauthorized_access" | "suspicious_activity" | "data_breach_attempt"
  severity: "low" | "medium" | "high" | "critical"
  userId?: string
  ipAddress: string
  details: string
  timestamp: string
}

// In-memory store for recent security events (use Redis in production)
const recentSecurityEvents: SecurityEvent[] = []
const MAX_EVENTS = 1000

/**
 * Log security event
 */
export async function logSecurityEvent(event: SecurityEvent): Promise<void> {
  try {
    // Add to in-memory store
    recentSecurityEvents.push(event)
    if (recentSecurityEvents.length > MAX_EVENTS) {
      recentSecurityEvents.shift()
    }

    // Log to audit trail
    if (event.userId) {
      await createAuditLog({
        userId: event.userId,
        userName: "Security System",
        action: `SECURITY: ${event.type}`,
        entityType: "security",
        entityId: "",
        details: JSON.stringify({
          severity: event.severity,
          type: event.type,
          details: event.details,
          ipAddress: event.ipAddress,
        }),
        timestamp: event.timestamp,
        ipAddress: event.ipAddress,
      })
    }

    // Log to console (in production, send to monitoring service)
    console.warn(`[Security] ${event.severity.toUpperCase()}: ${event.type}`, {
      userId: event.userId,
      ipAddress: event.ipAddress,
      details: event.details,
    })

    // TODO: Send alerts for high/critical events
    if (event.severity === "high" || event.severity === "critical") {
      // Send to monitoring service (Sentry, PagerDuty, etc.)
      // await sendSecurityAlert(event)
    }
  } catch (error) {
    console.error("[Security] Failed to log security event:", error)
  }
}

/**
 * Detect suspicious activity patterns
 */
export function detectSuspiciousActivity(ipAddress: string, userId?: string): boolean {
  const recentEvents = recentSecurityEvents.filter(
    (e) =>
      e.ipAddress === ipAddress &&
      (e.timestamp > new Date(Date.now() - 15 * 60 * 1000).toISOString()) // Last 15 minutes
  )

  // Check for multiple failed logins
  const failedLogins = recentEvents.filter((e) => e.type === "failed_login").length
  if (failedLogins >= 5) {
    logSecurityEvent({
      type: "suspicious_activity",
      severity: "high",
      userId,
      ipAddress,
      details: `Multiple failed login attempts (${failedLogins}) from IP ${ipAddress}`,
      timestamp: new Date().toISOString(),
    })
    return true
  }

  // Check for rate limit violations
  const rateLimitViolations = recentEvents.filter((e) => e.type === "rate_limit_exceeded").length
  if (rateLimitViolations >= 10) {
    logSecurityEvent({
      type: "suspicious_activity",
      severity: "medium",
      userId,
      ipAddress,
      details: `Multiple rate limit violations (${rateLimitViolations}) from IP ${ipAddress}`,
      timestamp: new Date().toISOString(),
    })
    return true
  }

  // Check for unauthorized access attempts
  const unauthorizedAttempts = recentEvents.filter((e) => e.type === "unauthorized_access").length
  if (unauthorizedAttempts >= 3) {
    logSecurityEvent({
      type: "suspicious_activity",
      severity: "high",
      userId,
      ipAddress,
      details: `Multiple unauthorized access attempts (${unauthorizedAttempts}) from IP ${ipAddress}`,
      timestamp: new Date().toISOString(),
    })
    return true
  }

  return false
}

/**
 * Get client IP address
 */
export function getClientIP(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    request.headers.get("cf-connecting-ip") ||
    "unknown"
  )
}

/**
 * Get recent security events
 */
export function getRecentSecurityEvents(limit: number = 100): SecurityEvent[] {
  return recentSecurityEvents.slice(-limit).reverse()
}

/**
 * Get security events by type
 */
export function getSecurityEventsByType(type: SecurityEvent["type"]): SecurityEvent[] {
  return recentSecurityEvents.filter((e) => e.type === type).reverse()
}

/**
 * Get security events by severity
 */
export function getSecurityEventsBySeverity(severity: SecurityEvent["severity"]): SecurityEvent[] {
  return recentSecurityEvents.filter((e) => e.severity === severity).reverse()
}

