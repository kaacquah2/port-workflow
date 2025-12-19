import { type NextRequest, NextResponse } from "next/server"
import { getNotifications, markNotificationRead, createNotification } from "@/lib/db/queries"
import { createClient } from "@/lib/supabase/server"
import { IntegrationManager } from "@/lib/integrations/integration-manager"

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    // Allow userId query param as fallback for admin/system use
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("userId") || user.id
    const type = searchParams.get("type")
    const read = searchParams.get("read")
    const search = searchParams.get("search")

    let notifications = await getNotifications(userId)

    // Apply filters
    if (type) {
      notifications = notifications.filter((n) => n.type === type)
    }
    if (read !== null) {
      const isRead = read === "true"
      notifications = notifications.filter((n) => n.read === isRead)
    }
    if (search) {
      const searchLower = search.toLowerCase()
      notifications = notifications.filter(
        (n) =>
          n.title.toLowerCase().includes(searchLower) ||
          n.message.toLowerCase().includes(searchLower)
      )
    }

    // Sort by created date (newest first)
    notifications.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    // Apply pagination
    const { parsePagination, paginateData } = await import("@/lib/pagination")
    const paginationParams = parsePagination(request)
    const result = paginateData(notifications, paginationParams)

    return NextResponse.json({ success: true, ...result })
  } catch (error: any) {
    console.error("Error fetching notifications:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, title, message, type, actionUrl } = body

    if (!userId || !title || !message) {
      return NextResponse.json({ success: false, error: "Missing required fields" }, { status: 400 })
    }

    const notification = await createNotification({
      userId,
      title,
      message,
      type: type || "info",
      read: false,
      actionUrl,
    })

    // Send SMS notification if enabled and phone number provided
    if (IntegrationManager.isEnabled("sms") && body.phoneNumber) {
      try {
        const smsService = IntegrationManager.getSMSService()
        await smsService.sendStatusUpdate(
          body.phoneNumber,
          type || "info",
          notification.id,
          message
        )
        console.log(`[SMS] Notification sent to ${body.phoneNumber}`)
      } catch (error) {
        console.error("[SMS] Failed to send notification:", error)
        // Don't fail the request if SMS fails
      }
    }

    // Send Email notification if enabled and email provided
    if (IntegrationManager.isEnabled("email") && body.email) {
      try {
        const emailService = IntegrationManager.getEmailService()
        await emailService.sendTransactional(
          body.email,
          type === "payment" ? "payment_receipt" :
          type === "approval" ? "status_update" :
          type === "alert" ? "alert" : "status_update",
          {
            title,
            message,
            entityType: type || "info",
            entityId: notification.id,
            actionUrl,
          }
        )
        console.log(`[Email] Notification sent to ${body.email}`)
      } catch (error) {
        console.error("[Email] Failed to send notification:", error)
        // Don't fail the request if email fails
      }
    }

    return NextResponse.json({
      success: true,
      message: "Notification created successfully",
      data: notification,
    })
  } catch (error: any) {
    console.error("Error creating notification:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ success: false, error: "Notification ID required" }, { status: 400 })
    }

    const notification = await markNotificationRead(id)

    if (!notification) {
      return NextResponse.json({ success: false, error: "Notification not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: notification })
  } catch (error: any) {
    console.error("Error updating notification:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ success: false, error: "Notification ID required" }, { status: 400 })
    }

    // Get notification before deleting
    const notifications = await getNotifications("") // We need the notification, but we don't have getNotification by id
    const notification = notifications.find(n => n.id === id)

    if (!notification) {
      return NextResponse.json({ success: false, error: "Notification not found" }, { status: 404 })
    }

    // Delete from database
    const supabase = await createClient()
    const { error } = await supabase.from('notifications').delete().eq('id', id)

    if (error) throw error

    return NextResponse.json({ success: true, message: "Notification deleted successfully", data: notification })
  } catch (error: any) {
    console.error("Error deleting notification:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
