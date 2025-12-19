"use client"

import { useState, useEffect } from "react"
import type { User } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { MapPin, Package, TrendingUp, Activity, Search } from "lucide-react"

interface YardPageProps {
  user: User
}

export function YardPage({ user }: YardPageProps) {
  const [slots, setSlots] = useState<any[]>([])
  const [utilization, setUtilization] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchYardData()
    const interval = setInterval(() => {
      fetchYardData()
    }, 30000)
    return () => clearInterval(interval)
  }, [])

  const fetchYardData = async () => {
    try {
      const response = await fetch("/api/yard")
      const result = await response.json()
      if (result.success) {
        setSlots(result.data)
        setUtilization(result.utilization)
      }
      setLoading(false)
    } catch (error) {
      console.error("Failed to fetch yard data:", error)
      setLoading(false)
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64">Loading yard data...</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold">Container Yard Management</h2>
        <p className="text-muted-foreground mt-1">Manage container storage and yard operations</p>
      </div>

      {/* Utilization Stats */}
      {utilization && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Slots</CardTitle>
              <MapPin className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{utilization.total}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Occupied</CardTitle>
              <Package className="h-4 w-4 text-chart-1" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{utilization.occupied}</div>
              <p className="text-xs text-muted-foreground mt-1">{utilization.utilization}% utilization</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Available</CardTitle>
              <Activity className="h-4 w-4 text-chart-2" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{utilization.available}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Reserved</CardTitle>
              <TrendingUp className="h-4 w-4 text-chart-3" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{utilization.reserved}</div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Yard Zones</CardTitle>
          <CardDescription>Container storage zones and utilization</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-muted-foreground">Yard zone management coming soon...</div>
        </CardContent>
      </Card>
    </div>
  )
}

