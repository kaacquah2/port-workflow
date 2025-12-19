"use client"

import { useState, useEffect } from "react"
import type { User } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Bell, CheckCircle, AlertTriangle, Info } from "lucide-react"

interface NotificationsPageProps {
  user: User
}

export function NotificationsPage({ user }: NotificationsPageProps) {
  const [notifications, setNotifications] = useState<any[]>([])

  useEffect(() => {
    fetch(`/api/notifications?userId=${user.id}`)
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setNotifications(data.data || [])
        }
      })
      .catch(err => console.error('Failed to fetch notifications:', err))
  }, [user.id])

  const refreshNotifications = () => {
    fetch(`/api/notifications?userId=${user.id}`)
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setNotifications(data.data || [])
        }
      })
  }

  const handleMarkRead = async (id: string) => {
    const response = await fetch(`/api/notifications?id=${id}`, {
      method: "PATCH",
    })

    if (response.ok) {
      refreshNotifications()
    }
  }

  const handleMarkAllRead = async () => {
    for (const notification of notifications.filter((n) => !n.read)) {
      await fetch(`/api/notifications?id=${notification.id}`, {
        method: "PATCH",
      })
    }
    refreshNotifications()
  }

  const unreadCount = notifications.filter((n) => !n.read).length

  const getIcon = (type: string) => {
    switch (type) {
      case "urgent":
        return AlertTriangle
      case "warning":
        return AlertTriangle
      default:
        return Info
    }
  }

  const getIconColor = (type: string) => {
    switch (type) {
      case "urgent":
        return "text-red-600"
      case "warning":
        return "text-accent"
      default:
        return "text-chart-1"
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold">Notifications</h2>
          <p className="text-muted-foreground mt-1">
            {unreadCount > 0
              ? `You have ${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}`
              : "You're all caught up!"}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button onClick={handleMarkAllRead} variant="outline">
            <CheckCircle className="h-4 w-4 mr-2" />
            Mark All Read
          </Button>
        )}
      </div>

      <div className="space-y-3">
        {notifications.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Bell className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No notifications yet</p>
            </CardContent>
          </Card>
        ) : (
          notifications.map((notification) => {
            const Icon = getIcon(notification.type)
            return (
              <Card key={notification.id} className={notification.read ? "opacity-60" : "border-l-4 border-l-chart-1"}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1">
                      <Icon className={`h-5 w-5 mt-0.5 ${getIconColor(notification.type)}`} />
                      <div className="flex-1">
                        <CardTitle className="text-base">{notification.title}</CardTitle>
                        <p className="text-sm text-muted-foreground mt-1">{notification.message}</p>
                        <p className="text-xs text-muted-foreground mt-2">
                          {new Date(notification.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={notification.type === "urgent" ? "destructive" : "outline"}>
                        {notification.type}
                      </Badge>
                      {!notification.read && (
                        <Button size="sm" variant="ghost" onClick={() => handleMarkRead(notification.id)}>
                          Mark Read
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
              </Card>
            )
          })
        )}
      </div>
    </div>
  )
}
