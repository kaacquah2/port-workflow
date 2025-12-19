"use client"

import { useState, useEffect } from "react"
import type { UserRole } from "@/lib/types"
import { roleLabels } from "@/lib/role-config"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Ship } from "lucide-react"

interface RoleSelectorProps {
  onRoleSelected: (userId: string, role: UserRole) => void
}

export function RoleSelector({ onRoleSelected }: RoleSelectorProps) {
  const [selectedUserId, setSelectedUserId] = useState<string>("")
  const [users, setUsers] = useState<any[]>([])

  // Fetch users on mount
  useEffect(() => {
    fetch('/api/users')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setUsers(data.data || [])
        }
      })
      .catch(err => console.error('Failed to fetch users:', err))
  }, [])

  const handleLogin = () => {
    if (selectedUserId) {
      const user = users.find(u => u.id === selectedUserId)
      if (user) {
        onRoleSelected(user.id, user.role)
      }
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/5 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-4">
          <div className="flex justify-center">
            <div className="bg-primary/10 p-4 rounded-lg">
              <Ship className="h-12 w-12 text-primary" />
            </div>
          </div>
          <div>
            <CardTitle className="text-2xl font-bold text-balance">Ghana Ports & Harbours Authority</CardTitle>
            <CardDescription className="text-base mt-2">
              Integrated Port Operations & Approval Workflow System
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium">Select User Role</label>
            <Select value={selectedUserId} onValueChange={setSelectedUserId}>
              <SelectTrigger>
                <SelectValue placeholder="Choose your role..." />
              </SelectTrigger>
              <SelectContent>
                {users.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    <div className="flex flex-col">
                      <span className="font-medium">{user.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {roleLabels[user.role as keyof typeof roleLabels]}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button onClick={handleLogin} disabled={!selectedUserId} className="w-full" size="lg">
            Access Dashboard
          </Button>

          <div className="pt-4 border-t text-center text-xs text-muted-foreground">
            <p>Demo System - No Authentication Required</p>
            <p className="mt-1">All workflow features enabled</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
