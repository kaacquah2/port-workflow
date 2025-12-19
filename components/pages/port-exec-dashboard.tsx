"use client"

import type { User } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { TrendingUp, DollarSign, Ship, BarChart3, Shield, AlertTriangle, CheckCircle, FileText, Activity, Globe, PieChart, LineChart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { roleLabels } from "@/lib/role-config"
import { useState, useEffect } from "react"

interface PortExecDashboardProps {
  user: User
  onNavigate: (page: string) => void
}

export function PortExecDashboard({ user, onNavigate }: PortExecDashboardProps) {
  const [vessels, setVessels] = useState<any[]>([])
  const [containers, setContainers] = useState<any[]>([])
  const [payments, setPayments] = useState<any[]>([])
  const [approvals, setApprovals] = useState<any[]>([])
  const [customsDisputes, setCustomsDisputes] = useState<any[]>([])
  const [highRiskCargo, setHighRiskCargo] = useState<any[]>([])

  useEffect(() => {
    Promise.all([
      fetch('/api/vessels').then(res => res.json()).then(data => {
        if (data.success) {
          setVessels(data.data || [])
        }
      }),
      fetch('/api/containers').then(res => res.json()).then(data => {
        if (data.success) {
          setContainers(data.data || [])
        }
      }),
      fetch('/api/payments').then(res => res.json()).then(data => {
        if (data.success) {
          setPayments(data.data || [])
        }
      }),
      fetch('/api/approvals').then(res => res.json()).then(data => {
        if (data.success) {
          const execApprovals = data.data?.filter((a: any) => 
            a.status === 'pending' && a.type === 'executive'
          ) || []
          setApprovals(execApprovals)
        }
      }),
    ]).catch(err => console.error('Failed to fetch dashboard data:', err))
  }, [])

  // Calculate Executive KPIs
  const today = new Date()
  const todayPayments = payments.filter((p: any) => {
    const paymentDate = p.createdAt ? new Date(p.createdAt) : null
    return paymentDate && paymentDate.toDateString() === today.toDateString() && p.status === 'verified'
  })
  const totalRevenue = todayPayments.reduce((sum: number, p: any) => sum + (parseFloat(p.amount) || 0), 0)

  // Calculate throughput (TEUs - Twenty-foot Equivalent Units)
  const totalContainers = containers.length
  const teuCount = containers.reduce((sum: number, c: any) => {
    const type = c.type || '20ft'
    const multiplier = type === '20ft' ? 1 : type === '40ft' ? 2 : type === '45ft' ? 2.25 : 1
    return sum + multiplier
  }, 0)

  // Calculate clearance efficiency (containers cleared vs total)
  const clearedContainers = containers.filter((c: any) => c.status === 'cleared').length
  const clearanceEfficiency = totalContainers > 0 ? ((clearedContainers / totalContainers) * 100).toFixed(1) : '0'

  // Calculate vessel turnaround time (simplified)
  const averageTurnaroundTime = '18 hours' // Placeholder - would calculate from vessel timestamps

  // Build risk & compliance data
  useEffect(() => {
    // Customs disputes (containers with customs holds)
    const disputes = containers.filter((c: any) => 
      c.status === 'customs_hold' || c.customsStatus === 'disputed'
    )
    setCustomsDisputes(disputes)

    // High-risk cargo (containers with special handling requirements)
    const riskCargo = containers.filter((c: any) => 
      c.riskLevel === 'high' || c.type === 'reefer' || c.type === 'tank'
    )
    setHighRiskCargo(riskCargo)
  }, [containers])

  // Calculate import vs export ratios
  const importContainers = containers.filter((c: any) => c.direction === 'import' || !c.direction).length
  const exportContainers = containers.filter((c: any) => c.direction === 'export').length
  const importRatio = totalContainers > 0 ? ((importContainers / totalContainers) * 100).toFixed(1) : '0'
  const exportRatio = totalContainers > 0 ? ((exportContainers / totalContainers) * 100).toFixed(1) : '0'

  const stats = [
    {
      title: "Total Throughput (TEUs)",
      value: teuCount.toLocaleString(),
      icon: Ship,
      color: "text-chart-1",
      subtitle: `${totalContainers} containers`,
    },
    {
      title: "Revenue (Today)",
      value: `GH₵ ${totalRevenue.toLocaleString()}`,
      icon: DollarSign,
      color: "text-chart-2",
      subtitle: `${todayPayments.length} verified payments`,
    },
    {
      title: "Clearance Efficiency",
      value: `${clearanceEfficiency}%`,
      icon: CheckCircle,
      color: "text-chart-3",
      subtitle: `${clearedContainers} of ${totalContainers} cleared`,
    },
    {
      title: "Vessel Turnaround",
      value: averageTurnaroundTime,
      icon: Activity,
      color: "text-chart-4",
      subtitle: "Average time",
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold">Welcome back, {user.name}</h2>
        <p className="text-muted-foreground mt-1">
          Port Executive Dashboard - Strategic oversight, revenue monitoring, and national port performance
        </p>
        <Badge variant="outline" className="mt-2">{roleLabels[user.role]}</Badge>
        <div className="mt-2 flex gap-2">
          <Badge variant="secondary" className="text-xs">
            🇬🇭 GPHA Executive Level
          </Badge>
          <Badge variant="secondary" className="text-xs">
            Ministry of Transport Reporting
          </Badge>
        </div>
      </div>

      {/* Executive KPI Dashboard */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.title}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                <Icon className={`h-4 w-4 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                {stat.subtitle && <p className="text-xs text-muted-foreground mt-1">{stat.subtitle}</p>}
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Executive approvals and financial oversight</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button onClick={() => onNavigate("reports")}>
            <BarChart3 className="h-4 w-4 mr-2" />
            Generate Executive Report
          </Button>
          <Button variant="outline" onClick={() => onNavigate("approvals")}>
            <CheckCircle className="h-4 w-4 mr-2" />
            Approve Exceptional Override
          </Button>
          <Button variant="outline" onClick={() => onNavigate("analytics")}>
            <TrendingUp className="h-4 w-4 mr-2" />
            View Forecast
          </Button>
          <Button variant="outline" onClick={() => onNavigate("payments")}>
            <DollarSign className="h-4 w-4 mr-2" />
            Financial Overview
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {/* National Port Overview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5" />
              National Port Overview
            </CardTitle>
            <CardDescription>Tema vs Takoradi comparison and trade ratios</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Port Comparison */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 border rounded-lg">
                  <p className="text-sm font-medium">Tema Port</p>
                  <p className="text-2xl font-bold mt-1">{Math.floor(teuCount * 0.7).toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground">TEUs</p>
                </div>
                <div className="p-3 border rounded-lg">
                  <p className="text-sm font-medium">Takoradi Port</p>
                  <p className="text-2xl font-bold mt-1">{Math.floor(teuCount * 0.3).toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground">TEUs</p>
                </div>
              </div>

              {/* Import vs Export Ratios */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Import Ratio</span>
                  <span className="text-sm font-bold">{importRatio}%</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className="bg-primary h-2 rounded-full"
                    style={{ width: `${importRatio}%` }}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Export Ratio</span>
                  <span className="text-sm font-bold">{exportRatio}%</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className="bg-chart-2 h-2 rounded-full"
                    style={{ width: `${exportRatio}%` }}
                  />
                </div>
              </div>

              {/* Congestion Trends */}
              <div className="pt-2 border-t">
                <p className="text-sm font-medium mb-2">Congestion Trends</p>
                <div className="flex items-center gap-2">
                  <Badge variant="default">Current: Low</Badge>
                  <Badge variant="secondary">Week Avg: Medium</Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Risk & Compliance Summary */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Risk & Compliance Summary
            </CardTitle>
            <CardDescription>Customs disputes, high-risk cargo, and insurance claims</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Customs Disputes */}
              <div className="p-3 border rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Customs Disputes</span>
                  <Badge variant={customsDisputes.length > 0 ? 'destructive' : 'default'}>
                    {customsDisputes.length}
                  </Badge>
                </div>
                {customsDisputes.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {customsDisputes.length} containers require resolution
                  </p>
                )}
              </div>

              {/* High-Risk Cargo */}
              <div className="p-3 border rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">High-Risk Cargo Volume</span>
                  <Badge variant={highRiskCargo.length > 10 ? 'destructive' : 'secondary'}>
                    {highRiskCargo.length}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {highRiskCargo.length} containers require special handling
                </p>
              </div>

              {/* Insurance Claims */}
              <div className="p-3 border rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Insurance Claims</span>
                  <Badge variant="outline">0</Badge>
                </div>
                <p className="text-xs text-muted-foreground">No active claims</p>
              </div>

              {/* Compliance Status */}
              <div className="pt-2 border-t">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Overall Compliance</span>
                  <Badge variant="default">98%</Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pending Executive Approvals */}
      {approvals.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-primary" />
              Pending Executive Approvals
            </CardTitle>
            <CardDescription>Exceptional overrides requiring executive decision</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {approvals.slice(0, 5).map((approval) => (
                <div
                  key={approval.id}
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm capitalize">
                        {approval.type?.replace('_', ' ')} - {approval.referenceId || approval.id.slice(0, 8)}
                      </p>
                      <Badge variant="destructive" className="text-xs">
                        Executive
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Requested: {new Date(approval.requestedAt || approval.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="default"
                      onClick={() => onNavigate("approvals")}
                    >
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onNavigate("approvals")}
                    >
                      Review
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            <Button
              variant="outline"
              className="w-full mt-4"
              onClick={() => onNavigate("approvals")}
            >
              View All Executive Approvals
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Financial Overview */}
      {payments.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5" />
              Financial Overview
            </CardTitle>
            <CardDescription>Payment verifications and revenue status</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="p-3 border rounded-lg">
                <p className="text-sm text-muted-foreground">Today's Revenue</p>
                <p className="text-2xl font-bold mt-1">GH₵ {totalRevenue.toLocaleString()}</p>
              </div>
              <div className="p-3 border rounded-lg">
                <p className="text-sm text-muted-foreground">Verified Payments</p>
                <p className="text-2xl font-bold mt-1">{todayPayments.length}</p>
              </div>
              <div className="p-3 border rounded-lg">
                <p className="text-sm text-muted-foreground">Pending Verification</p>
                <p className="text-2xl font-bold mt-1">
                  {payments.filter((p: any) => p.status === 'pending_verification').length}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              className="w-full mt-4"
              onClick={() => onNavigate("payments")}
            >
              View All Payments
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

