/**
 * Two-Factor Authentication (2FA)
 * Optional 2FA implementation using TOTP (Time-based One-Time Password)
 */

import { createClient } from "@/lib/supabase/server"
import { createAuditLog } from "@/lib/db/queries"

export interface TwoFactorConfig {
  enabled: boolean
  secret?: string
  backupCodes?: string[]
  verifiedAt?: string
}

/**
 * Generate a secret for 2FA (in production, use a proper TOTP library like 'otplib')
 */
export async function generate2FASecret(userId: string): Promise<{ secret: string; qrCodeUrl: string }> {
  // In production, use: import { authenticator } from 'otplib'
  // For now, generate a mock secret
  const secret = `SECRET-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  
  // Generate QR code URL (in production, use proper TOTP QR code generation)
  const qrCodeUrl = `otpauth://totp/GhanaPorts:${userId}?secret=${secret}&issuer=GhanaPorts`

  // Store secret in user profile (in production, encrypt this)
  const supabase = await createClient()
  await supabase
    .from("profiles")
    .update({
      two_factor_secret: secret, // Add this column to profiles table
      two_factor_enabled: false, // Not enabled until verified
    })
    .eq("id", userId)

  return { secret, qrCodeUrl }
}

/**
 * Verify 2FA code
 */
export async function verify2FACode(userId: string, code: string): Promise<boolean> {
  const supabase = await createClient()
  const { data: profile } = await supabase
    .from("profiles")
    .select("two_factor_secret, two_factor_enabled")
    .eq("id", userId)
    .single()

  if (!profile?.two_factor_secret) {
    return false
  }

  // In production, use: import { authenticator } from 'otplib'
  // const isValid = authenticator.verify({ token: code, secret: profile.two_factor_secret })
  
  // Mock verification (replace with real TOTP verification)
  const isValid = code.length === 6 && /^\d+$/.test(code)

  if (isValid) {
    // Enable 2FA after first successful verification
    await supabase
      .from("profiles")
      .update({
        two_factor_enabled: true,
        two_factor_verified_at: new Date().toISOString(),
      })
      .eq("id", userId)

    // Log 2FA verification
    await createAuditLog({
      userId,
      userName: "System",
      action: "2FA_ENABLED",
      entityType: "security",
      entityId: userId,
      details: "Two-factor authentication enabled",
      timestamp: new Date().toISOString(),
    })
  }

  return isValid
}

/**
 * Check if 2FA is enabled for user
 */
export async function is2FAEnabled(userId: string): Promise<boolean> {
  const supabase = await createClient()
  const { data: profile } = await supabase
    .from("profiles")
    .select("two_factor_enabled")
    .eq("id", userId)
    .single()

  return profile?.two_factor_enabled === true
}

/**
 * Disable 2FA for user
 */
export async function disable2FA(userId: string): Promise<void> {
  const supabase = await createClient()
  await supabase
    .from("profiles")
    .update({
      two_factor_enabled: false,
      two_factor_secret: null,
      two_factor_verified_at: null,
    })
    .eq("id", userId)

  // Log 2FA disable
  await createAuditLog({
    userId,
    userName: "System",
    action: "2FA_DISABLED",
    entityType: "security",
    entityId: userId,
    details: "Two-factor authentication disabled",
    timestamp: new Date().toISOString(),
  })
}

/**
 * Generate backup codes for 2FA
 */
export async function generateBackupCodes(userId: string): Promise<string[]> {
  const codes: string[] = []
  for (let i = 0; i < 10; i++) {
    codes.push(Math.random().toString(36).substr(2, 8).toUpperCase())
  }

  // Store backup codes (in production, hash them)
  const supabase = await createClient()
  await supabase
    .from("profiles")
    .update({
      two_factor_backup_codes: codes.join(","), // Add this column to profiles table
    })
    .eq("id", userId)

  return codes
}

