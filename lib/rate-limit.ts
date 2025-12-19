import { type NextRequest, NextResponse } from "next/server"

interface RateLimitStore {
  [key: string]: {
    count: number
    resetTime: number
  }
}

// In-memory store (use Redis in production)
const rateLimitStore: RateLimitStore = {}

interface RateLimitOptions {
  windowMs: number // Time window in milliseconds
  maxRequests: number // Maximum requests per window
  identifier?: (request: NextRequest, userId?: string) => string // Custom identifier function
  perUser?: boolean // If true, rate limit per user instead of IP
}

/**
 * Rate limiting middleware
 * Supports both IP-based and per-user rate limiting
 */
export async function rateLimit(
  request: NextRequest,
  options: RateLimitOptions = {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 100, // 100 requests per minute
    perUser: false, // Default to IP-based
  },
  userId?: string
): Promise<{ success: boolean; remaining: number; resetTime: number; error?: string }> {
  // Get identifier (IP address or user ID)
  let identifier: string
  
  if (options.identifier) {
    identifier = options.identifier(request, userId)
  } else if (options.perUser && userId) {
    // Per-user rate limiting
    identifier = `user:${userId}`
  } else {
    // IP-based rate limiting (default)
    identifier =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown"
  }

  const now = Date.now()
  const windowStart = now - options.windowMs

  // Clean up old entries
  Object.keys(rateLimitStore).forEach((key) => {
    if (rateLimitStore[key].resetTime < now) {
      delete rateLimitStore[key]
    }
  })

  // Get or create rate limit entry
  let entry = rateLimitStore[identifier]

  if (!entry || entry.resetTime < now) {
    // Create new entry or reset expired one
    entry = {
      count: 0,
      resetTime: now + options.windowMs,
    }
    rateLimitStore[identifier] = entry
  }

  // Increment count
  entry.count++

  const remaining = Math.max(0, options.maxRequests - entry.count)
  const success = entry.count <= options.maxRequests

  return {
    success,
    remaining,
    resetTime: entry.resetTime,
    error: success
      ? undefined
      : `Rate limit exceeded. Maximum ${options.maxRequests} requests per ${options.windowMs / 1000} seconds.`,
  }
}

/**
 * Strict rate limit for sensitive operations
 */
export async function strictRateLimit(request: NextRequest) {
  return rateLimit(request, {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 10, // 10 requests per minute
  })
}

/**
 * Standard rate limit for general API usage
 */
export async function standardRateLimit(request: NextRequest) {
  return rateLimit(request, {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 100, // 100 requests per minute
  })
}

/**
 * Per-user rate limit (stricter for authenticated users)
 */
export async function perUserRateLimit(request: NextRequest, userId?: string) {
  return rateLimit(
    request,
    {
      windowMs: 60 * 1000, // 1 minute
      maxRequests: 50, // 50 requests per minute per user
      perUser: true,
    },
    userId
  )
}

/**
 * Wrapper for API routes with rate limiting
 * Supports both IP-based and per-user rate limiting
 * Includes security monitoring for rate limit violations
 */
export function withRateLimit(
  handler: (request: NextRequest, context?: any) => Promise<NextResponse>,
  rateLimitFn: (request: NextRequest, userId?: string) => Promise<Awaited<ReturnType<typeof rateLimit>>> = standardRateLimit,
  usePerUser: boolean = false
): (request: NextRequest, context?: any) => Promise<NextResponse> {
  return async (request: NextRequest, context?: any): Promise<NextResponse> => {
    const userId = usePerUser && context?.userId ? context.userId : undefined
    const rateLimitResult = await rateLimitFn(request, userId)

    if (!rateLimitResult.success) {
      // Log rate limit violation for security monitoring
      try {
        const { logSecurityEvent, getClientIP } = await import("@/lib/security/security-monitor")
        await logSecurityEvent({
          type: "rate_limit_exceeded",
          severity: "medium",
          userId,
          ipAddress: getClientIP(request),
          details: `Rate limit exceeded for ${userId ? `user ${userId}` : `IP ${getClientIP(request)}`} on ${request.url}`,
          timestamp: new Date().toISOString(),
        })
      } catch (error) {
        // Don't fail if security logging fails
        console.error("[Rate Limit] Failed to log security event:", error)
      }

      return NextResponse.json(
        {
          success: false,
          error: rateLimitResult.error,
          rateLimit: {
            remaining: rateLimitResult.remaining,
            resetTime: new Date(rateLimitResult.resetTime).toISOString(),
          },
        },
        {
          status: 429,
          headers: {
            "X-RateLimit-Limit": "100",
            "X-RateLimit-Remaining": rateLimitResult.remaining.toString(),
            "X-RateLimit-Reset": rateLimitResult.resetTime.toString(),
            "Retry-After": Math.ceil((rateLimitResult.resetTime - Date.now()) / 1000).toString(),
          },
        }
      )
    }

    const response = await handler(request)

    // Add rate limit headers to successful responses
    response.headers.set("X-RateLimit-Limit", "100")
    response.headers.set("X-RateLimit-Remaining", rateLimitResult.remaining.toString())
    response.headers.set("X-RateLimit-Reset", rateLimitResult.resetTime.toString())

    return response
  }
}

