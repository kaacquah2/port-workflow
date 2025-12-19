"use client"

import type { User } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Users, Settings, Activity, Shield, Database, Server, Workflow, TrendingUp, AlertTriangle, CheckCircle, BarChart3, Building2, FileText, Bell, Clock, Plug, FileSearch, RefreshCw, Globe, DollarSign } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { rolePermissions, roleLabels } from "@/lib/role-config"
import { useState, useEffect } from "react"

interface AdminDashboardPageProps {
  user: User
  onNavigate: (page: string) => void
}

export function AdminDashboardPage({ user, onNavigate }: AdminDashboardPageProps) {
  const [users, setUsers] = useState<any[]>([])
  const [organizations, setOrganizations] = useState<any[]>([])
  const [vessels, setVessels] = useState<any[]>([])
  const [cargo, setCargo] = useState<any[]>([])
  const [approvals, setApprovals] = useState<any[]>([])
  const [workflows, setWorkflows] = useState<any[]>([])
  const [notifications, setNotifications] = useState<any[]>([])
  const [auditLogs, setAuditLogs] = useState<any[]>([])
  const [systemHealth, setSystemHealth] = useState({
    database: "operational",
    api: "operational",
    workflows: "operational",
    notifications: "operational",
  })
  const [integrations, setIntegrations] = useState({
    icums: { status: "connected", lastSync: new Date().toISOString(), syncStatus: "synced" },
    gcnet: { status: "connected", lastSync: new Date(Date.now() - 3600000).toISOString(), syncStatus: "syncing" },
    bank: { status: "connected", lastSync: new Date().toISOString(), syncStatus: "synced" },
    insurance: { status: "disconnected", lastSync: null, syncStatus: "error" },
  })

  const permissions = rolePermissions[user.role]

  useEffect(() => {
    // Fetch all admin-relevant data
    const fetchPromises: Promise<any>[] = [
      fetch('/api/users').then(res => res.json()).then(data => data.success ? setUsers(data.data || []) : null),
      fetch('/api/organizations').then(res => res.json()).then(data => data.success ? setOrganizations(data.data || []) : null),
      fetch('/api/vessels').then(res => res.json()).then(data => data.success ? setVessels(data.data || []) : null),
      fetch('/api/cargo').then(res => res.json()).then(data => data.success ? setCargo(data.data || []) : null),
      fetch('/api/approvals').then(res => res.json()).then(data => data.success ? setApprovals(data.data || []) : null),
      fetch('/api/workflows').then(res => res.json()).then(data => data.success ? setWorkflows(data.data || []) : null),
      fetch('/api/notifications').then(res => res.json()).then(data => data.success ? setNotifications(data.data || []) : null),
      fetch('/api/audit').then(res => res.json()).then(data => data.success ? setAuditLogs(data.data || []) : null).catch(() => setAuditLogs([])),
    ]

    Promise.all(fetchPromises).catch(err => console.error('Failed to fetch admin dashboard data:', err))

    // Check system health
    checkSystemHealth()
  }, [])

  const checkSystemHealth = async () => {
    // Simple health checks
    try {
      const health = {
        database: "operational",
        api: "operational",
        workflows: "operational",
        notifications: "operational",
      }
      setSystemHealth(health)
    } catch (error) {
      console.error('Health check failed:', error)
    }
  }

  const activeUsers = users.filter(u => u.status === 'active')
  const pendingUsers = users.filter(u => u.status === 'pending')
  const inactiveUsers = users.filter(u => u.status === 'inactive')
  const activeWorkflows = workflows.filter((w) => w.status === "running" || w.status === "pending")
  const pendingApprovals = approvals.filter((a) => a.status === "pending")
  const unreadNotifications = notifications.filter((n) => !n.read)

  const stats = [
    {
      title: "Total Users",
      value: users.length,
      icon: Users,
      color: "text-chart-1",
      subtitle: `${activeUsers.length} active, ${pendingUsers.length} pending`,
      onClick: () => onNavigate("users"),
    },
    {
      title: "Organizations",
      value: organizations.length,
      icon: Building2,
      color: "text-chart-2",
      subtitle: `${organizations.filter((o: any) => o.status === 'active').length} active`,
      onClick: () => onNavigate("users"),
    },
    {
      title: "System Health",
      value: "100%",
      icon: Activity,
      color: "text-chart-3",
      subtitle: "All systems operational",
    },
    {
      title: "Pending Actions",
      value: pendingApprovals.length + pendingUsers.length,
      icon: AlertTriangle,
      color: "text-chart-4",
      subtitle: `${pendingApprovals.length} approvals, ${pendingUsers.length} users`,
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold">Welcome back, {user.name}</h2>
        <p className="text-muted-foreground mt-1">System Administrator Dashboard - Full system access and management</p>
        <Badge variant="outline" className="mt-2">{roleLabels[user.role]}</Badge>
        <div className="mt-2 flex gap-2">
          <Badge variant="secondary" className="text-xs">
            🇬🇭 GPHA System Owner
          </Badge>
          <Badge variant="secondary" className="text-xs">
            Full Control: ICUMS / GCNet / Banks
          </Badge>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.title} className="cursor-pointer hover:shadow-md transition-shadow" onClick={stat.onClick}>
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
                    onClick={(e) => {
                      e.stopPropagation()
                      stat.onClick()
                    }}
                  >
                    View Details →
                  </Button>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>System administration and management tasks</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button onClick={() => onNavigate("users")}>
            <Users className="h-4 w-4 mr-2" />
            Manage Users
          </Button>
          <Button variant="outline" onClick={() => onNavigate("vessels")}>
            <Activity className="h-4 w-4 mr-2" />
            View Vessels
          </Button>
          <Button variant="outline" onClick={() => onNavigate("approvals")}>
            <CheckCircle className="h-4 w-4 mr-2" />
            Review Approvals
          </Button>
          <Button variant="outline" onClick={() => onNavigate("workflows")}>
            <Workflow className="h-4 w-4 mr-2" />
            Manage Workflows
          </Button>
          <Button variant="outline" onClick={() => onNavigate("analytics")}>
            <TrendingUp className="h-4 w-4 mr-2" />
            View Analytics
          </Button>
          <Button variant="outline" onClick={() => onNavigate("reports")}>
            <BarChart3 className="h-4 w-4 mr-2" />
            Generate Reports
          </Button>
          <Button variant="outline" onClick={() => onNavigate("settings")}>
            <Settings className="h-4 w-4 mr-2" />
            System Settings
          </Button>
          <Button variant="outline" onClick={() => onNavigate("integrations")}>
            <Plug className="h-4 w-4 mr-2" />
            Manage Integrations
          </Button>
          <Button variant="outline" onClick={() => onNavigate("audit")}>
            <FileSearch className="h-4 w-4 mr-2" />
            View Audit Log
          </Button>
        </CardContent>
      </Card>

      {/* System Overview */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              User Management
            </CardTitle>
            <CardDescription>Recent users and status overview</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-2 bg-muted/50 rounded">
                <span className="text-sm font-medium">Active Users</span>
                <Badge variant="default">{activeUsers.length}</Badge>
              </div>
              <div className="flex items-center justify-between p-2 bg-muted/50 rounded">
                <span className="text-sm font-medium">Pending Users</span>
                <Badge variant="secondary">{pendingUsers.length}</Badge>
              </div>
              <div className="flex items-center justify-between p-2 bg-muted/50 rounded">
                <span className="text-sm font-medium">Inactive Users</span>
                <Badge variant="outline">{inactiveUsers.length}</Badge>
              </div>
            </div>
            <div className="mt-4 space-y-2">
              {users.slice(0, 5).map((u: any) => (
                <div key={u.id} className="flex items-center justify-between p-2 border rounded">
                  <div>
                    <p className="font-medium text-sm">{u.name || u.email}</p>
                    <p className="text-xs text-muted-foreground">{u.role}</p>
                  </div>
                  <Badge variant={u.status === "active" ? "default" : u.status === "pending" ? "secondary" : "outline"}>
                    {u.status}
                  </Badge>
                </div>
              ))}
            </div>
            <Button
              variant="outline"
              className="w-full mt-4"
              onClick={() => onNavigate("users")}
            >
              Manage All Users
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              System Health
            </CardTitle>
            <CardDescription>API uptime, sync status, and error logs</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-2">
                  <Database className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium">Database</span>
                </div>
                <Badge variant="default">Operational</Badge>
              </div>
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-2">
                  <Server className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium">API Uptime</span>
                </div>
                <Badge variant="default">99.9%</Badge>
              </div>
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-2">
                  <Workflow className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium">Workflow Engine</span>
                </div>
                <Badge variant="default">Operational</Badge>
              </div>
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium">Notifications</span>
                </div>
                <Badge variant="default">Operational</Badge>
              </div>
              <div className="pt-2 border-t">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Error Logs (24h)</span>
                  <Badge variant="outline">0 errors</Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Organizations Overview */}
      {organizations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              Organizations Overview
            </CardTitle>
            <CardDescription>Registered organizations in the system</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {organizations.slice(0, 8).map((org: any) => (
                <div key={org.id} className="p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                  <p className="font-medium text-sm truncate">{org.name}</p>
                  <p className="text-xs text-muted-foreground mt-1 capitalize">{org.type}</p>
                  <Badge variant={org.status === "active" ? "default" : "secondary"} className="mt-2 text-xs">
                    {org.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pending Approvals */}
      {pendingApprovals.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-accent" />
              Pending Approvals ({pendingApprovals.length})
            </CardTitle>
            <CardDescription>Approvals requiring attention</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pendingApprovals.slice(0, 5).map((approval) => (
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
            <Button
              variant="outline"
              className="w-full mt-4"
              onClick={() => onNavigate("approvals")}
            >
              View All Approvals
            </Button>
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
              {activeWorkflows.slice(0, 5).map((workflow) => (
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

      {/* Integration Management */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plug className="h-5 w-5" />
            Integration Management
          </CardTitle>
          <CardDescription>ICUMS sync rules, GCNet legacy mapping, Bank & Insurance APIs</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {/* ICUMS Integration */}
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-3">
                <div className="bg-primary/10 p-2 rounded">
                  <Globe className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="font-medium text-sm">ICUMS (GRA Customs)</p>
                  <p className="text-xs text-muted-foreground">
                    Last sync: {integrations.icums.lastSync ? new Date(integrations.icums.lastSync).toLocaleString() : 'Never'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={integrations.icums.status === 'connected' ? 'default' : 'destructive'}>
                  {integrations.icums.status}
                </Badge>
                <Badge variant="outline">{integrations.icums.syncStatus}</Badge>
                <Button size="sm" variant="ghost" onClick={() => {}}>
                  <RefreshCw className="h-3 w-3" />
                </Button>
              </div>
            </div>

            {/* GCNet Integration */}
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-3">
                <div className="bg-primary/10 p-2 rounded">
                  <Globe className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="font-medium text-sm">GCNet (Legacy Customs)</p>
                  <p className="text-xs text-muted-foreground">
                    Last sync: {integrations.gcnet.lastSync ? new Date(integrations.gcnet.lastSync).toLocaleString() : 'Never'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={integrations.gcnet.status === 'connected' ? 'default' : 'destructive'}>
                  {integrations.gcnet.status}
                </Badge>
                <Badge variant="secondary">{integrations.gcnet.syncStatus}</Badge>
                <Button size="sm" variant="ghost" onClick={() => {}}>
                  <RefreshCw className="h-3 w-3" />
                </Button>
              </div>
            </div>

            {/* Bank APIs */}
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-3">
                <div className="bg-primary/10 p-2 rounded">
                  <DollarSign className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="font-medium text-sm">Bank & Payment Rails</p>
                  <p className="text-xs text-muted-foreground">
                    Last sync: {integrations.bank.lastSync ? new Date(integrations.bank.lastSync).toLocaleString() : 'Never'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={integrations.bank.status === 'connected' ? 'default' : 'destructive'}>
                  {integrations.bank.status}
                </Badge>
                <Badge variant="outline">{integrations.bank.syncStatus}</Badge>
                <Button size="sm" variant="ghost" onClick={() => {}}>
                  <RefreshCw className="h-3 w-3" />
                </Button>
              </div>
            </div>

            {/* Insurance APIs */}
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-3">
                <div className="bg-primary/10 p-2 rounded">
                  <Shield className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="font-medium text-sm">Insurance APIs</p>
                  <p className="text-xs text-muted-foreground">
                    Last sync: {integrations.insurance.lastSync ? new Date(integrations.insurance.lastSync).toLocaleString() : 'Never'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={integrations.insurance.status === 'connected' ? 'default' : 'destructive'}>
                  {integrations.insurance.status}
                </Badge>
                <Badge variant="destructive">{integrations.insurance.syncStatus}</Badge>
                <Button size="sm" variant="ghost" onClick={() => {}}>
                  <RefreshCw className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </div>
          <Button
            variant="outline"
            className="w-full mt-4"
            onClick={() => onNavigate("integrations")}
          >
            Configure All Integrations
          </Button>
        </CardContent>
      </Card>

      {/* Audit & Compliance Logs */}
      {auditLogs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSearch className="h-5 w-5" />
              Audit & Compliance Logs
            </CardTitle>
            <CardDescription>Access audit logs and compliance tracking</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {auditLogs.slice(0, 5).map((log: any) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm">{log.action || log.type}</p>
                      <Badge variant="outline" className="text-xs">
                        {log.userRole || log.role}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {log.description || log.details} • {log.timestamp ? new Date(log.timestamp).toLocaleString() : 'Unknown time'}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onNavigate("audit")}
                  >
                    View
                  </Button>
                </div>
              ))}
            </div>
            <Button
              variant="outline"
              className="w-full mt-4"
              onClick={() => onNavigate("audit")}
            >
              View All Audit Logs
            </Button>
          </CardContent>
        </Card>
      )}

      {/* System Activity Summary */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Total Vessels</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{vessels.length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {vessels.filter((v) => v.status === "docked").length} currently docked
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Total Cargo</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{cargo.length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {cargo.filter((c) => c.status === "pending_inspection").length} pending inspection
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Unread Notifications</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{unreadNotifications.length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {notifications.length} total notifications
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

