"use client"

import type { User } from "@/lib/types"
import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { BarChart3, TrendingUp, Clock, Package, Download, Calendar } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface ReportsPageProps {
  user: User
}

export function ReportsPage({ user }: ReportsPageProps) {
  const [vessels, setVessels] = useState<any[]>([])
  const [cargo, setCargo] = useState<any[]>([])
  const [approvals, setApprovals] = useState<any[]>([])
  const [dateRange, setDateRange] = useState("7d")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")

  useEffect(() => {
    Promise.all([
      fetch('/api/vessels').then(res => res.json()).then(data => data.success ? setVessels(data.data || []) : null),
      fetch('/api/cargo').then(res => res.json()).then(data => data.success ? setCargo(data.data || []) : null),
      fetch('/api/approvals').then(res => res.json()).then(data => data.success ? setApprovals(data.data || []) : null),
    ]).catch(err => console.error('Failed to fetch report data:', err))
  }, [])

  const stats = {
    totalVessels: vessels.length,
    dockedVessels: vessels.filter((v) => v.status === "docked").length,
    totalCargo: cargo.length,
    clearedCargo: cargo.filter((c) => c.status === "cleared").length,
    pendingApprovals: approvals.filter((a) => a.status === "pending").length,
    approvedToday: approvals.filter(
      (a) =>
        a.status === "approved" && a.approvedAt && new Date(a.approvedAt).toDateString() === new Date().toDateString(),
    ).length,
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold">Reports & Analytics</h2>
        <p className="text-muted-foreground mt-1">Port operations performance metrics</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Vessels</CardTitle>
            <BarChart3 className="h-4 w-4 text-chart-1" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalVessels}</div>
            <p className="text-xs text-muted-foreground mt-1">{stats.dockedVessels} currently docked</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Cargo Processed</CardTitle>
            <Package className="h-4 w-4 text-chart-2" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalCargo}</div>
            <p className="text-xs text-muted-foreground mt-1">{stats.clearedCargo} cleared</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Approvals Today</CardTitle>
            <TrendingUp className="h-4 w-4 text-chart-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.approvedToday}</div>
            <p className="text-xs text-muted-foreground mt-1">{stats.pendingApprovals} pending</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Export */}
      <Card>
        <CardHeader>
          <CardTitle>Report Filters</CardTitle>
          <CardDescription>Filter and export report data</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-4">
          <div className="space-y-2">
            <Label>Date Range</Label>
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7d">Last 7 days</SelectItem>
                <SelectItem value="30d">Last 30 days</SelectItem>
                <SelectItem value="90d">Last 90 days</SelectItem>
                <SelectItem value="custom">Custom Range</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {dateRange === "custom" && (
            <>
              <div className="space-y-2">
                <Label>Start Date</Label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-[180px]"
                />
              </div>
              <div className="space-y-2">
                <Label>End Date</Label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-[180px]"
                />
              </div>
            </>
          )}
          <div className="flex items-end">
            <Button
              variant="outline"
              onClick={() => {
                const params = new URLSearchParams()
                if (dateRange !== "custom") {
                  params.append("range", dateRange)
                } else {
                  if (startDate) params.append("startDate", startDate)
                  if (endDate) params.append("endDate", endDate)
                }
                window.open(`/api/export?type=reports&format=csv&${params.toString()}`, "_blank")
              }}
            >
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Clearance Time Analysis</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-muted/50 rounded">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-muted-foreground" />
                <span className="font-medium">Average Clearance Time</span>
              </div>
              <span className="text-2xl font-bold">18.5 hrs</span>
            </div>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div className="text-center p-3 border rounded">
                <p className="text-muted-foreground">Fastest</p>
                <p className="text-xl font-bold mt-1">12 hrs</p>
              </div>
              <div className="text-center p-3 border rounded">
                <p className="text-muted-foreground">Slowest</p>
                <p className="text-xl font-bold mt-1">36 hrs</p>
              </div>
              <div className="text-center p-3 border rounded">
                <p className="text-muted-foreground">Target</p>
                <p className="text-xl font-bold mt-1">{"<"}24 hrs</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Vessel Types Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {["Container", "Bulk Carrier", "General Cargo"].map((type) => {
                const count = vessels.filter((v) => v.type === type).length
                const percentage = (count / vessels.length) * 100
                return (
                  <div key={type} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span>{type}</span>
                      <span className="font-medium">{count}</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-primary" style={{ width: `${percentage}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Revenue Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between p-3 bg-muted/50 rounded">
                <span className="text-muted-foreground">Port Charges</span>
                <span className="font-bold">GH₵ 1,250,000</span>
              </div>
              <div className="flex justify-between p-3 bg-muted/50 rounded">
                <span className="text-muted-foreground">Service Fees</span>
                <span className="font-bold">GH₵ 380,000</span>
              </div>
              <div className="flex justify-between p-3 bg-primary/10 rounded">
                <span className="font-semibold">Total Revenue</span>
                <span className="font-bold text-primary">GH₵ 1,630,000</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
