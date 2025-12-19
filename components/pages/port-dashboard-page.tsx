"use client"

import type { User } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Ship, Package, Clock, CheckCircle, AlertTriangle, Plus, FileCheck, TrendingUp, BarChart3, Workflow, MapPin, Activity, Users, DollarSign, Shield, FileText, Settings } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { rolePermissions, roleLabels } from "@/lib/role-config"
import { useState, useEffect } from "react"

interface PortDashboardPageProps {
  user: User
  onNavigate: (page: string) => void
}

export function PortDashboardPage({ user, onNavigate }: PortDashboardPageProps) {
  const [vessels, setVessels] = useState<any[]>([])
  const [cargo, setCargo] = useState<any[]>([])
  const [approvals, setApprovals] = useState<any[]>([])
  const [notifications, setNotifications] = useState<any[]>([])
  const permissions = rolePermissions[user.role]
  const [workflows, setWorkflows] = useState<any[]>([])
  const [n8nWorkflows, setN8nWorkflows] = useState<any[]>([])
  const [berths, setBerths] = useState<any[]>([])
  const [berthUtilization, setBerthUtilization] = useState<number>(0)
  const [users, setUsers] = useState<any[]>([])
  const [payments, setPayments] = useState<any[]>([])

  useEffect(() => {
    // Fetch data from API routes based on role
    const fetchPromises: Promise<any>[] = [
      fetch('/api/vessels').then(res => res.json()).then(data => data.success ? setVessels(data.data || []) : null),
      fetch('/api/cargo').then(res => res.json()).then(data => data.success ? setCargo(data.data || []) : null),
      fetch('/api/notifications').then(res => res.json()).then(data => data.success ? setNotifications(data.data || []) : null),
    ]

    // Role-specific data fetching
    if (permissions.canApproveVessel || permissions.canExecutiveApprove) {
      fetchPromises.push(
        fetch('/api/approvals').then(res => res.json()).then(data => data.success ? setApprovals(data.data?.filter((a: any) => a.status === 'pending' && a.nextApprover === user.role) || []) : null)
      )
    }

    if (permissions.canManageWorkflows) {
      fetchPromises.push(
        fetch('/api/workflows').then(res => res.json()).then(data => data.success ? setWorkflows(data.data || []) : null)
      )
    }

    if (permissions.canManageUsers) {
      fetchPromises.push(
        fetch('/api/users').then(res => res.json()).then(data => data.success ? setUsers(data.data || []) : null)
      )
    }

    if (permissions.canVerifyFinance || permissions.canExecutiveApprove) {
      fetchPromises.push(
        fetch('/api/payments').then(res => res.json()).then(data => data.success ? setPayments(data.data || []) : null)
      )
    }

    Promise.all(fetchPromises).catch(err => console.error('Failed to fetch dashboard data:', err))

    // Fetch n8n workflows if API is configured
    if (process.env.NEXT_PUBLIC_N8N_API_URL) {
      fetch("/api/n8n/workflows")
        .then((res) => res.json())
        .then((data) => {
          if (data.success) {
            setN8nWorkflows(data.data || [])
          }
        })
        .catch((err) => console.error("Failed to fetch n8n workflows:", err))
    }

    // Fetch berths and calculate utilization
    fetch("/api/berths")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setBerths(data.data)
          const total = data.data.length
          const occupied = data.data.filter((b: any) => b.status === "occupied").length
          const utilization = total > 0 ? ((occupied / total) * 100).toFixed(1) : "0"
          setBerthUtilization(parseFloat(utilization))
        }
      })
      .catch((err) => console.error("Failed to fetch berths:", err))

    // Set up polling for real-time updates every 30 seconds
    const interval = setInterval(() => {
      fetch("/api/berths")
        .then((res) => res.json())
        .then((data) => {
          if (data.success) {
            setBerths(data.data)
            const total = data.data.length
            const occupied = data.data.filter((b: any) => b.status === "occupied").length
            const utilization = total > 0 ? ((occupied / total) * 100).toFixed(1) : "0"
            setBerthUtilization(parseFloat(utilization))
          }
        })
        .catch((err) => console.error("Failed to fetch berths:", err))
    }, 30000)

    return () => clearInterval(interval)
  }, [])

  const activeWorkflows = workflows.filter((w) => w.status === "running" || w.status === "pending")
  const recentWorkflows = workflows.slice(0, 3)

  // Role-specific stats and content
  const getRoleSpecificStats = () => {
    const baseStats: any[] = []

    // PORT_OFFICER specific stats
    if (user.role === "PORT_OFFICER") {
      baseStats.push(
        {
          title: "Active Vessels",
          value: vessels.filter((v) => v.status === "docked").length,
          icon: Ship,
          color: "text-chart-1",
          onClick: () => onNavigate("vessels"),
        },
        {
          title: "Cargo to Inspect",
          value: cargo.filter((c) => c.status === "pending_inspection").length,
          icon: Package,
          color: "text-chart-2",
          onClick: () => onNavigate("cargo"),
        },
        {
          title: "Berth Utilization",
          value: `${berthUtilization}%`,
          icon: MapPin,
          color: "text-chart-3",
          subtitle: `${berths.filter((b: any) => b.status === "occupied").length} of ${berths.length} occupied`,
          onClick: () => onNavigate("berths"),
        },
        {
          title: "My Tasks",
          value: cargo.filter((c) => c.status === "pending_inspection").length + vessels.filter((v) => v.status === "docked").length,
          icon: Activity,
          color: "text-chart-4",
        }
      )
    }
    // PORT_MANAGER specific stats
    else if (user.role === "PORT_MANAGER") {
      baseStats.push(
        {
          title: "Pending Approvals",
          value: approvals.length,
          icon: FileCheck,
          color: "text-chart-1",
          onClick: () => onNavigate("approvals"),
        },
        {
          title: "Active Vessels",
          value: vessels.filter((v) => v.status === "docked").length,
          icon: Ship,
          color: "text-chart-2",
          onClick: () => onNavigate("vessels"),
        },
        {
          title: "Active Workflows",
          value: activeWorkflows.length,
          icon: Workflow,
          color: "text-chart-3",
          onClick: () => onNavigate("workflows"),
        },
        {
          title: "Berth Utilization",
          value: `${berthUtilization}%`,
          icon: MapPin,
          color: "text-chart-4",
          subtitle: `${berths.filter((b: any) => b.status === "occupied").length} of ${berths.length} occupied`,
          onClick: () => onNavigate("berths"),
        }
      )
    }
    // PORT_EXEC specific stats
    else if (user.role === "PORT_EXEC") {
      baseStats.push(
        {
          title: "Executive Approvals",
          value: approvals.filter((a: any) => a.type === "executive").length,
          icon: CheckCircle,
          color: "text-chart-1",
          onClick: () => onNavigate("approvals"),
        },
        {
          title: "Financial Verifications",
          value: payments.filter((p: any) => p.status === "pending_verification").length,
          icon: DollarSign,
          color: "text-chart-2",
          onClick: () => onNavigate("payments"),
        },
        {
          title: "Total Revenue (Today)",
          value: `GH₵ ${payments.filter((p: any) => p.status === "verified").reduce((sum: number, p: any) => sum + (p.amount || 0), 0).toLocaleString()}`,
          icon: TrendingUp,
          color: "text-chart-3",
        },
        {
          title: "System Health",
          value: "98%",
          icon: Activity,
          color: "text-chart-4",
          subtitle: "All systems operational",
        }
      )
    }
    // Default fallback
    else {
      baseStats.push(
        {
          title: "Active Vessels",
          value: vessels.filter((v) => v.status === "docked").length,
          icon: Ship,
          color: "text-chart-1",
        },
        {
          title: "Pending Cargo",
          value: cargo.filter((c) => c.status === "pending_inspection").length,
          icon: Package,
          color: "text-chart-2",
        },
        {
          title: "Pending Approvals",
          value: approvals.length,
          icon: Clock,
          color: "text-chart-3",
        },
        {
          title: "Berth Utilization",
          value: `${berthUtilization}%`,
          icon: MapPin,
          color: "text-chart-4",
          subtitle: `${berths.filter((b: any) => b.status === "occupied").length} of ${berths.length} occupied`,
          onClick: () => onNavigate("berths"),
        }
      )
    }

    return baseStats
  }

  const stats = getRoleSpecificStats()

  const getRoleSpecificWelcome = () => {
    switch (user.role) {
      case "PORT_OFFICER":
        return {
          title: `Welcome back, ${user.name}`,
          subtitle: "Port Operations Officer Dashboard - Manage vessel operations and cargo inspections"
        }
      case "PORT_MANAGER":
        return {
          title: `Welcome back, ${user.name}`,
          subtitle: "Port Manager Dashboard - Oversee port operations, approvals, and workflows"
        }
      case "PORT_EXEC":
        return {
          title: `Welcome back, ${user.name}`,
          subtitle: "Port Executive Dashboard - Executive oversight and financial verification"
        }
      default:
        return {
          title: `Welcome back, ${user.name}`,
          subtitle: "Port Operations Dashboard"
        }
    }
  }

  const welcome = getRoleSpecificWelcome()

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold">{welcome.title}</h2>
        <p className="text-muted-foreground mt-1">{welcome.subtitle}</p>
        <Badge variant="outline" className="mt-2">{roleLabels[user.role]}</Badge>
      </div>

      {/* Stats Grid */}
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
                {stat.onClick && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-2 text-xs"
                    onClick={stat.onClick}
                  >
                    View Details →
                  </Button>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Role-Specific Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>
            {user.role === "PORT_OFFICER" && "Common tasks for port operations"}
            {user.role === "PORT_MANAGER" && "Manage approvals, workflows, and operations"}
            {user.role === "PORT_EXEC" && "Executive approvals and financial oversight"}
            {!["PORT_OFFICER", "PORT_MANAGER", "PORT_EXEC"].includes(user.role) && "Common tasks for port operations"}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {permissions.canCreateVessel && (
            <Button onClick={() => onNavigate("vessels")}>
              <Plus className="h-4 w-4 mr-2" />
              Register Vessel
            </Button>
          )}
          {permissions.canInspectCargo && (
            <Button variant="outline" onClick={() => onNavigate("cargo")}>
              <Package className="h-4 w-4 mr-2" />
              Inspect Cargo
            </Button>
          )}
          {permissions.canApproveVessel && (
            <Button variant="outline" onClick={() => onNavigate("approvals")}>
              <FileCheck className="h-4 w-4 mr-2" />
              Review Approvals
            </Button>
          )}
          {permissions.canExecutiveApprove && (
            <Button variant="outline" onClick={() => onNavigate("approvals")}>
              <CheckCircle className="h-4 w-4 mr-2" />
              Executive Approvals
            </Button>
          )}
          {permissions.canVerifyFinance && (
            <Button variant="outline" onClick={() => onNavigate("payments")}>
              <DollarSign className="h-4 w-4 mr-2" />
              Verify Payments
            </Button>
          )}
          {permissions.canManageWorkflows && (
            <Button variant="outline" onClick={() => onNavigate("workflows")}>
              <Workflow className="h-4 w-4 mr-2" />
              Manage Workflows
            </Button>
          )}
          {permissions.canManageUsers && (
            <Button variant="outline" onClick={() => onNavigate("users")}>
              <Users className="h-4 w-4 mr-2" />
              Manage Users
            </Button>
          )}
          {permissions.canViewReports && (
            <Button variant="outline" onClick={() => onNavigate("reports")}>
              <BarChart3 className="h-4 w-4 mr-2" />
              Generate Report
            </Button>
          )}
          {permissions.canExportAnalytics && (
            <Button variant="outline" onClick={() => onNavigate("analytics")}>
              <TrendingUp className="h-4 w-4 mr-2" />
              View Analytics
            </Button>
          )}
          <Button variant="outline" onClick={() => onNavigate("notifications")}>
            <Clock className="h-4 w-4 mr-2" />
            View Notifications
          </Button>
        </CardContent>
      </Card>

      {/* Role-Specific Content Sections */}
      
      {/* PORT_EXEC: Financial Overview */}
      {user.role === "PORT_EXEC" && payments.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-primary" />
              Financial Overview
            </CardTitle>
            <CardDescription>Payment verifications and financial status</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {payments.slice(0, 5).map((payment: any) => (
                <div
                  key={payment.id}
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div>
                    <p className="font-medium">
                      {payment.referenceId} - {payment.type}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Amount: GH₵ {payment.amount?.toLocaleString()} • Status: {payment.status}
                    </p>
                  </div>
                  <Button onClick={() => onNavigate("payments")} size="sm" variant="outline">
                    View
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pending Approvals (for roles that can approve) */}
      {approvals.length > 0 && (permissions.canApproveVessel || permissions.canExecutiveApprove) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-accent" />
              {user.role === "PORT_EXEC" ? "Pending Executive Approval" : "Pending Your Approval"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {approvals.map((approval) => (
                <div
                  key={approval.id}
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div>
                    <p className="font-medium capitalize">
                      {approval.type} Approval - {approval.referenceId}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Requested on {new Date(approval.requestedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Button onClick={() => onNavigate("approvals")} size="sm">
                    Review
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Active Workflows */}
      {activeWorkflows.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Workflow className="h-5 w-5" />
              Active Workflows ({activeWorkflows.length})
            </CardTitle>
            <CardDescription>Automated processes currently running</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {activeWorkflows.map((workflow) => (
                <div key={workflow.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/10 p-2 rounded">
                      <Workflow className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium capitalize">{workflow.type.replace("_", " ")}</p>
                      <p className="text-sm text-muted-foreground">Entity: {workflow.entityId}</p>
                    </div>
                  </div>
                  <Badge variant={workflow.status === "running" ? "default" : "secondary"}>
                    {workflow.status}
                  </Badge>
                </div>
              ))}
            </div>
            <Button
              variant="outline"
              className="w-full mt-4"
              onClick={() => onNavigate("workflows")}
            >
              View All Workflows
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Recent Activity - Role Specific */}
      {user.role === "PORT_OFFICER" && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>My Vessel Assignments</CardTitle>
              <CardDescription>Vessels assigned to you for operations</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {vessels.slice(0, 3).map((vessel) => {
                  const vesselWorkflow = workflows.find((w) => w.entityId === vessel.id && w.type === "vessel_clearance")
                  return (
                    <div key={vessel.id} className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{vessel.name}</p>
                        <p className="text-sm text-muted-foreground">{vessel.type}</p>
                        {vesselWorkflow && (
                          <Badge variant="outline" className="mt-1 text-xs">
                            <Workflow className="h-3 w-3 mr-1" />
                            {vesselWorkflow.status}
                          </Badge>
                        )}
                      </div>
                      <Badge
                        variant={
                          vessel.status === "docked" ? "default" : vessel.status === "cleared" ? "secondary" : "outline"
                        }
                      >
                        {vessel.status}
                      </Badge>
                    </div>
                  )
                })}
              </div>
              <Button variant="outline" className="w-full mt-4" onClick={() => onNavigate("vessels")}>
                View All Vessels
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Cargo Inspection Queue</CardTitle>
              <CardDescription>Cargo items pending your inspection</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {cargo.filter((c) => c.status === "pending_inspection").slice(0, 3).map((item) => {
                  const cargoWorkflow = workflows.find((w) => w.entityId === item.id && w.type === "cargo_inspection")
                  return (
                    <div key={item.id} className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{item.description}</p>
                        <p className="text-sm text-muted-foreground">{item.weight?.toLocaleString()} kg</p>
                        {cargoWorkflow && (
                          <Badge variant="outline" className="mt-1 text-xs">
                            <Workflow className="h-3 w-3 mr-1" />
                            {cargoWorkflow.status}
                          </Badge>
                        )}
                      </div>
                      <Badge variant="outline">{item.type}</Badge>
                    </div>
                  )
                })}
              </div>
              <Button variant="outline" className="w-full mt-4" onClick={() => onNavigate("cargo")}>
                View All Cargo
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* PORT_MANAGER, PORT_EXEC: General Recent Activity */}
      {["PORT_MANAGER", "PORT_EXEC"].includes(user.role) && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Recent Vessels</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {vessels.slice(0, 3).map((vessel) => {
                  const vesselWorkflow = workflows.find((w) => w.entityId === vessel.id && w.type === "vessel_clearance")
                  return (
                    <div key={vessel.id} className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{vessel.name}</p>
                        <p className="text-sm text-muted-foreground">{vessel.type}</p>
                        {vesselWorkflow && (
                          <Badge variant="outline" className="mt-1 text-xs">
                            <Workflow className="h-3 w-3 mr-1" />
                            {vesselWorkflow.status}
                          </Badge>
                        )}
                      </div>
                      <Badge
                        variant={
                          vessel.status === "docked" ? "default" : vessel.status === "cleared" ? "secondary" : "outline"
                        }
                      >
                        {vessel.status}
                      </Badge>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Cargo</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {cargo.slice(0, 3).map((item) => {
                  const cargoWorkflow = workflows.find((w) => w.entityId === item.id && w.type === "cargo_inspection")
                  return (
                    <div key={item.id} className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{item.description}</p>
                        <p className="text-sm text-muted-foreground">{item.weight?.toLocaleString()} kg</p>
                        {cargoWorkflow && (
                          <Badge variant="outline" className="mt-1 text-xs">
                            <Workflow className="h-3 w-3 mr-1" />
                            {cargoWorkflow.status}
                          </Badge>
                        )}
                      </div>
                      <Badge variant={item.status === "cleared" ? "default" : "outline"}>{item.type}</Badge>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}

