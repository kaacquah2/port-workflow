/**
 * Enhanced Notification System
 * Real-time notifications with preferences and delivery channels
 */

export type NotificationChannel = "in_app" | "email" | "sms" | "push" | "webhook"
export type NotificationPriority = "low" | "normal" | "high" | "urgent"
export type NotificationCategory = 
  | "vessel"
  | "cargo"
  | "customs"
  | "approval"
  | "payment"
  | "system"
  | "alert"
  | "reminder"

export interface NotificationPreference {
  userId: string
  categories: Record<NotificationCategory, {
    enabled: boolean
    channels: NotificationChannel[]
    priority: NotificationPriority
  }>
  quietHours?: {
    enabled: boolean
    start: string // HH:mm format
    end: string // HH:mm format
    timezone: string
  }
  digest?: {
    enabled: boolean
    frequency: "daily" | "weekly"
    time: string // HH:mm format
  }
}

export interface EnhancedNotification {
  id: string
  userId: string
  title: string
  message: string
  category: NotificationCategory
  priority: NotificationPriority
  channels: NotificationChannel[]
  data?: Record<string, any>
  read: boolean
  readAt?: string
  actionUrl?: string
  actionLabel?: string
  createdAt: string
  expiresAt?: string
  metadata?: {
    entityType?: string
    entityId?: string
    relatedNotifications?: string[]
  }
}

export interface NotificationDelivery {
  id: string
  notificationId: string
  channel: NotificationChannel
  status: "pending" | "sent" | "delivered" | "failed"
  sentAt?: string
  deliveredAt?: string
  error?: string
  retryCount: number
}

/**
 * Enhanced Notification Manager
 */
export class EnhancedNotificationManager {
  private static notifications: EnhancedNotification[] = []
  private static preferences: Map<string, NotificationPreference> = new Map()
  private static deliveries: NotificationDelivery[] = []

  /**
   * Create notification
   */
  static createNotification(data: {
    userId: string
    title: string
    message: string
    category: NotificationCategory
    priority?: NotificationPriority
    channels?: NotificationChannel[]
    data?: Record<string, any>
    actionUrl?: string
    actionLabel?: string
    expiresAt?: string
    metadata?: EnhancedNotification["metadata"]
  }): EnhancedNotification {
    const preference = this.getUserPreference(data.userId)
    const categoryPref = preference.categories[data.category]

    // Determine channels based on preference
    const channels = data.channels || categoryPref?.channels || ["in_app"]

    // Check quiet hours
    if (preference.quietHours?.enabled && this.isQuietHours(preference.quietHours)) {
      // Only send urgent notifications during quiet hours
      if (data.priority !== "urgent" && categoryPref?.priority !== "urgent") {
        // Queue for later delivery
        channels.splice(channels.indexOf("push"), 1)
        channels.splice(channels.indexOf("sms"), 1)
      }
    }

    const notification: EnhancedNotification = {
      id: `NOTIF${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      userId: data.userId,
      title: data.title,
      message: data.message,
      category: data.category,
      priority: data.priority || categoryPref?.priority || "normal",
      channels,
      data: data.data,
      read: false,
      actionUrl: data.actionUrl,
      actionLabel: data.actionLabel,
      createdAt: new Date().toISOString(),
      expiresAt: data.expiresAt,
      metadata: data.metadata,
    }

    this.notifications.push(notification)

    // Deliver notification through all channels
    this.deliverNotification(notification)

    return notification
  }

  /**
   * Deliver notification through channels
   */
  private static async deliverNotification(notification: EnhancedNotification): Promise<void> {
    for (const channel of notification.channels) {
      const delivery: NotificationDelivery = {
        id: `DELIV${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        notificationId: notification.id,
        channel,
        status: "pending",
        retryCount: 0,
      }

      this.deliveries.push(delivery)

      try {
        await this.sendThroughChannel(notification, channel)
        delivery.status = "sent"
        delivery.sentAt = new Date().toISOString()
      } catch (error: any) {
        delivery.status = "failed"
        delivery.error = error.message
        // Retry logic could be added here
      }
    }
  }

  /**
   * Send notification through specific channel
   */
  private static async sendThroughChannel(
    notification: EnhancedNotification,
    channel: NotificationChannel
  ): Promise<void> {
    switch (channel) {
      case "in_app":
        // Already stored in notifications array
        break
      case "email":
        await this.sendEmail(notification)
        break
      case "sms":
        await this.sendSMS(notification)
        break
      case "push":
        await this.sendPush(notification)
        break
      case "webhook":
        await this.sendWebhook(notification)
        break
    }
  }

  /**
   * Send email notification
   */
  private static async sendEmail(notification: EnhancedNotification): Promise<void> {
    try {
      const { IntegrationManager } = await import("@/lib/integrations/integration-manager")
      
      if (IntegrationManager.isEnabled("email")) {
        const emailService = IntegrationManager.getEmailService()
        const email = (notification.data as any)?.email || (notification.metadata as any)?.email
        
        if (email && typeof email === "string") {
          await emailService.sendTransactional(
            email,
            notification.category === "payment" ? "payment_receipt" :
            notification.category === "approval" ? "status_update" :
            notification.category === "alert" ? "alert" : "status_update",
            {
              title: notification.title,
              message: notification.message,
              entityType: notification.category,
              entityId: notification.id,
              status: notification.data?.status,
              actionUrl: notification.actionUrl,
            }
          )
          console.log(`[Email] Notification sent to ${email}: ${notification.title}`)
        } else {
          console.warn(`[Email] No email address found for user ${notification.userId}`)
        }
      }
    } catch (error) {
      console.error(`[Email] Failed to send notification to user ${notification.userId}:`, error)
      // Don't throw - notification should still be created even if email fails
    }
  }

  /**
   * Send SMS notification
   */
  private static async sendSMS(notification: EnhancedNotification): Promise<void> {
    try {
      const { IntegrationManager } = await import("@/lib/integrations/integration-manager")
      
      if (IntegrationManager.isEnabled("sms")) {
        const smsService = IntegrationManager.getSMSService()
        const phoneNumber = (notification.data as any)?.phoneNumber || (notification.metadata as any)?.phoneNumber
        
        if (phoneNumber && typeof phoneNumber === "string") {
          await smsService.sendStatusUpdate(
            phoneNumber,
            notification.category,
            notification.id,
            notification.message
          )
          console.log(`[SMS] Notification sent to ${phoneNumber}: ${notification.title}`)
        } else {
          console.warn(`[SMS] No phone number found for user ${notification.userId}`)
        }
      }
    } catch (error) {
      console.error(`[SMS] Failed to send notification to user ${notification.userId}:`, error)
      // Don't throw - notification should still be created even if SMS fails
    }
  }

  /**
   * Send push notification
   */
  private static async sendPush(notification: EnhancedNotification): Promise<void> {
    console.log(`[Notifications] Sending push to user ${notification.userId}: ${notification.title}`)
    // In production, integrate with push notification service (FCM, APNS, etc.)
  }

  /**
   * Send webhook notification
   */
  private static async sendWebhook(notification: EnhancedNotification): Promise<void> {
    console.log(`[Notifications] Sending webhook for notification ${notification.id}`)
    // In production, send HTTP POST to configured webhook URL
  }

  /**
   * Get user notifications
   */
  static getUserNotifications(userId: string, options?: {
    unreadOnly?: boolean
    category?: NotificationCategory
    limit?: number
  }): EnhancedNotification[] {
    let notifications = this.notifications.filter((n) => n.userId === userId)

    if (options?.unreadOnly) {
      notifications = notifications.filter((n) => !n.read)
    }

    if (options?.category) {
      notifications = notifications.filter((n) => n.category === options.category)
    }

    // Filter expired notifications
    notifications = notifications.filter((n) => {
      if (!n.expiresAt) return true
      return new Date(n.expiresAt) > new Date()
    })

    // Sort by priority and creation date
    notifications.sort((a, b) => {
      const priorityOrder = { urgent: 4, high: 3, normal: 2, low: 1 }
      const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority]
      if (priorityDiff !== 0) return priorityDiff
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    })

    if (options?.limit) {
      notifications = notifications.slice(0, options.limit)
    }

    return notifications
  }

  /**
   * Mark notification as read
   */
  static markAsRead(notificationId: string, userId: string): boolean {
    const notification = this.notifications.find(
      (n) => n.id === notificationId && n.userId === userId
    )

    if (notification && !notification.read) {
      notification.read = true
      notification.readAt = new Date().toISOString()
      return true
    }

    return false
  }

  /**
   * Mark all as read
   */
  static markAllAsRead(userId: string): number {
    const unread = this.notifications.filter((n) => n.userId === userId && !n.read)
    unread.forEach((n) => {
      n.read = true
      n.readAt = new Date().toISOString()
    })
    return unread.length
  }

  /**
   * Get user preference
   */
  static getUserPreference(userId: string): NotificationPreference {
    if (!this.preferences.has(userId)) {
      // Default preferences
      const defaultPreference: NotificationPreference = {
        userId,
        categories: {
          vessel: { enabled: true, channels: ["in_app", "email"], priority: "normal" },
          cargo: { enabled: true, channels: ["in_app", "email"], priority: "normal" },
          customs: { enabled: true, channels: ["in_app", "email"], priority: "normal" },
          approval: { enabled: true, channels: ["in_app", "email", "push"], priority: "high" },
          payment: { enabled: true, channels: ["in_app", "email", "sms"], priority: "high" },
          system: { enabled: true, channels: ["in_app"], priority: "low" },
          alert: { enabled: true, channels: ["in_app", "email", "push", "sms"], priority: "urgent" },
          reminder: { enabled: true, channels: ["in_app", "email"], priority: "normal" },
        },
      }
      this.preferences.set(userId, defaultPreference)
    }

    return this.preferences.get(userId)!
  }

  /**
   * Update user preference
   */
  static updateUserPreference(userId: string, updates: Partial<NotificationPreference>): NotificationPreference {
    const preference = this.getUserPreference(userId)
    Object.assign(preference, updates)
    this.preferences.set(userId, preference)
    return preference
  }

  /**
   * Check if in quiet hours
   */
  private static isQuietHours(quietHours: NotificationPreference["quietHours"]): boolean {
    if (!quietHours?.enabled) return false

    const now = new Date()
    const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`

    const start = quietHours.start
    const end = quietHours.end

    // Handle overnight quiet hours (e.g., 22:00 - 08:00)
    if (start > end) {
      return currentTime >= start || currentTime <= end
    }

    return currentTime >= start && currentTime <= end
  }

  /**
   * Get unread count
   */
  static getUnreadCount(userId: string): number {
    return this.notifications.filter((n) => n.userId === userId && !n.read).length
  }
}

