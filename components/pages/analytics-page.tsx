"use client"

import type { User } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { BarChart3, Download, DollarSign, Ship, Package, Clock, TrendingUp, Activity } from "lucide-react"
import { useState, useEffect } from "react"

interface AnalyticsPageProps {
  user: User
}

export function AnalyticsPage({ user }: AnalyticsPageProps) {
  const [timeframe, setTimeframe] = useState("7days")
  const [analytics, setAnalytics] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetchAnalytics()
    // Set up polling for real-time updates every 60 seconds
    const interval = setInterval(() => {
      fetchAnalytics()
    }, 60000)
    return () => clearInterval(interval)
  }, [timeframe])

  const fetchAnalytics = async () => {
    setLoading(true)
    const response = await fetch(`/api/analytics?timeframe=${timeframe}`)
    const result = await response.json()
    if (result.success) {
      setAnalytics(result.data)
    }
    setLoading(false)
  }

  const handleExport = async () => {
    const response = await fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ exportFormat: "json" }),
    })
    const result = await response.json()
    if (result.success) {
      alert("Analytics data exported successfully!")
    }
  }

  if (loading || !analytics) {
    return <div className="flex items-center justify-center h-64">Loading analytics...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold">Analytics Dashboard</h2>
          <p className="text-muted-foreground mt-1">Comprehensive port operations intelligence</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setTimeframe("7days")}>
            7 Days
          </Button>
          <Button variant="outline" size="sm" onClick={() => setTimeframe("30days")}>
            30 Days
          </Button>
          <Button variant="outline" size="sm" onClick={() => setTimeframe("90days")}>
            90 Days
          </Button>
          <Button onClick={handleExport} className="gap-2">
            <Download className="h-4 w-4" />
            Export
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-chart-1" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">GH₵ {analytics.revenue.total.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-1">+12% from last period</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Vessels</CardTitle>
            <Ship className="h-4 w-4 text-chart-2" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.activeVessels}</div>
            <p className="text-xs text-muted-foreground mt-1">of {analytics.totalVessels} total</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Cargo Cleared</CardTitle>
            <Package className="h-4 w-4 text-chart-3" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.clearedCargo}</div>
            <p className="text-xs text-muted-foreground mt-1">of {analytics.totalCargo} total</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Avg Clearance Time</CardTitle>
            <Clock className="h-4 w-4 text-chart-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.avgClearanceTime} hrs</div>
            <p className="text-xs text-muted-foreground mt-1">Target: {"<"}24 hrs</p>
          </CardContent>
        </Card>
      </div>

      {/* Operational KPIs */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Berth Utilization</CardTitle>
            <BarChart3 className="h-4 w-4 text-chart-1" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.berthUtilization || "0"}%</div>
            <p className="text-xs text-muted-foreground mt-1">
              {analytics.occupiedBerths || 0} of {analytics.totalBerths || 0} berths
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Vessel Turnaround</CardTitle>
            <Clock className="h-4 w-4 text-chart-2" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.avgTurnaroundTime || "0"} hrs</div>
            <p className="text-xs text-muted-foreground mt-1">Average vessel stay</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Throughput</CardTitle>
            <TrendingUp className="h-4 w-4 text-chart-3" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.throughput || "0"} TEU</div>
            <p className="text-xs text-muted-foreground mt-1">Container throughput</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">On-Time Performance</CardTitle>
            <Clock className="h-4 w-4 text-chart-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.onTimePerformance || "0"}%</div>
            <p className="text-xs text-muted-foreground mt-1">Vessels on schedule</p>
          </CardContent>
        </Card>
      </div>

      {/* Revenue Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Revenue Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-muted/50 rounded">
              <span className="font-medium">Port Charges</span>
              <span className="text-lg font-bold">GH₵ {analytics.revenue.portCharges.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-muted/50 rounded">
              <span className="font-medium">Service Fees</span>
              <span className="text-lg font-bold">GH₵ {analytics.revenue.serviceFees.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-muted/50 rounded">
              <span className="font-medium">Customs Duties</span>
              <span className="text-lg font-bold">GH₵ {analytics.revenue.customsDuties.toLocaleString()}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Trends Chart with Drill-down */}
      <Card>
        <CardHeader>
          <CardTitle>Operations Trends</CardTitle>
          <p className="text-sm text-muted-foreground">Click on bars to drill down into details</p>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-end justify-between gap-2">
            {analytics.trends.map((trend: any, index: number) => (
              <div
                key={index}
                className="flex-1 flex flex-col items-center gap-2 cursor-pointer group"
                onClick={() => {
                  // Drill-down functionality - could navigate to detailed view
                  alert(`Viewing details for ${trend.date}\nVessels: ${trend.vessels}\nCargo: ${trend.cargo}\nClearances: ${trend.clearances}`)
                }}
                title={`Click to view details for ${trend.date}`}
              >
                <div className="w-full space-y-1 group-hover:opacity-80 transition-opacity">
                  <div
                    className="w-full bg-chart-1 rounded-t hover:bg-chart-1/80 transition-colors"
                    style={{ height: `${(trend.vessels / 10) * 100}px` }}
                    title={`${trend.vessels} vessels`}
                  />
                  <div
                    className="w-full bg-chart-2 rounded-t hover:bg-chart-2/80 transition-colors"
                    style={{ height: `${(trend.cargo / 20) * 100}px` }}
                    title={`${trend.cargo} cargo items`}
                  />
                  <div
                    className="w-full bg-chart-3 rounded-t hover:bg-chart-3/80 transition-colors"
                    style={{ height: `${(trend.clearances / 15) * 100}px` }}
                    title={`${trend.clearances} clearances`}
                  />
                </div>
                <span className="text-xs text-muted-foreground rotate-45 origin-left whitespace-nowrap">
                  {trend.date.slice(5)}
                </span>
              </div>
            ))}
          </div>
          <div className="flex justify-center gap-6 mt-6">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-chart-1 rounded" />
              <span className="text-sm">Vessels</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-chart-2 rounded" />
              <span className="text-sm">Cargo</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-chart-3 rounded" />
              <span className="text-sm">Clearances</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Power BI Integration Note */}
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-primary" />
            Advanced Analytics Integration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            This dashboard provides real-time analytics. For advanced reporting and custom dashboards, integrate with
            Power BI or export data for n8n workflow automation.
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm">
              Connect Power BI
            </Button>
            <Button variant="outline" size="sm">
              Setup n8n Workflows
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
