import { type NextRequest, NextResponse } from "next/server"
import { EnhancedNotificationManager, type NotificationPreference } from "@/lib/notifications/enhanced-notifications"

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const userId = searchParams.get("userId")

  if (!userId) {
    return NextResponse.json({ success: false, error: "User ID required" }, { status: 400 })
  }

  const preference = EnhancedNotificationManager.getUserPreference(userId)

  return NextResponse.json({
    success: true,
    data: preference,
  })
}

export async function PATCH(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const userId = searchParams.get("userId")
  const body = await request.json()

  if (!userId) {
    return NextResponse.json({ success: false, error: "User ID required" }, { status: 400 })
  }

  const updated = EnhancedNotificationManager.updateUserPreference(userId, body)

  return NextResponse.json({
    success: true,
    message: "Preferences updated",
    data: updated,
  })
}

