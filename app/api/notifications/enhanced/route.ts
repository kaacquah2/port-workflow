import { type NextRequest, NextResponse } from "next/server"
import { EnhancedNotificationManager, type EnhancedNotification } from "@/lib/notifications/enhanced-notifications"

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const userId = searchParams.get("userId")
  const unreadOnly = searchParams.get("unreadOnly") === "true"
  const category = searchParams.get("category") as any
  const limit = searchParams.get("limit") ? parseInt(searchParams.get("limit")!) : undefined

  if (!userId) {
    return NextResponse.json({ success: false, error: "User ID required" }, { status: 400 })
  }

  const notifications = EnhancedNotificationManager.getUserNotifications(userId, {
    unreadOnly,
    category,
    limit,
  })

  const unreadCount = EnhancedNotificationManager.getUnreadCount(userId)

  return NextResponse.json({
    success: true,
    data: notifications,
    unreadCount,
  })
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const notification = EnhancedNotificationManager.createNotification(body)

    return NextResponse.json({
      success: true,
      message: "Notification created",
      data: notification,
    })
  } catch (error: any) {
    console.error("Notification error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to create notification",
        details: error.message,
      },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")
  const userId = searchParams.get("userId")
  const action = searchParams.get("action") // "read" | "read_all"

  if (!userId) {
    return NextResponse.json({ success: false, error: "User ID required" }, { status: 400 })
  }

  if (action === "read_all") {
    const count = EnhancedNotificationManager.markAllAsRead(userId)
    return NextResponse.json({ success: true, message: `Marked ${count} notifications as read` })
  }

  if (id && action === "read") {
    const success = EnhancedNotificationManager.markAsRead(id, userId)
    if (!success) {
      return NextResponse.json({ success: false, error: "Notification not found" }, { status: 404 })
    }
    return NextResponse.json({ success: true, message: "Notification marked as read" })
  }

  return NextResponse.json({ success: false, error: "Invalid action" }, { status: 400 })
}

