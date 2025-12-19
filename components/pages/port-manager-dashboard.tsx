"use client"

import type { User } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { FileCheck, Ship, MapPin, AlertTriangle, TrendingUp, BarChart3, Clock, CheckCircle, XCircle, Activity, Users, Shield } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { roleLabels } from "@/lib/role-config"
import { useState, useEffect } from "react"

interface PortManagerDashboardProps {
  user: User
  onNavigate: (page: string) => void
}

export function PortManagerDashboard({ user, onNavigate }: PortManagerDashboardProps) {
  const [approvals, setApprovals] = useState<any[]>([])
  const [berths, setBerths] = useState<any[]>([])
  const [vessels, setVessels] = useState<any[]>([])
  const [containers, setContainers] = useState<any[]>([])
  const [incidents, setIncidents] = useState<any[]>([])
  const [workflows, setWorkflows] = useState<any[]>([])

  useEffect(() => {
    Promise.all([
      fetch('/api/approvals').then(res => res.json()).then(data => {
        if (data.success) {
          const pending = data.data?.filter((a: any) => 
            a.status === 'pending' && (a.nextApprover === user.role || a.type === 'port_release')
          ) || []
          setApprovals(pending)
        }
      }),
      fetch('/api/berths').then(res => res.json()).then(data => {
        if (data.success) {
          setBerths(data.data || [])
        }
      }),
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
      fetch('/api/workflows').then(res => res.json()).then(data => {
        if (data.success) {
          setWorkflows(data.data || [])
        }
      }),
    ]).catch(err => console.error('Failed to fetch dashboard data:', err))

    // Set up polling for real-time updates
    const interval = setInterval(() => {
      fetch('/api/berths').then(res => res.json()).then(data => {
        if (data.success) {
          setBerths(data.data || [])
        }
      })
    }, 30000)

    return () => clearInterval(interval)
  }, [user.role])

  // Calculate KPIs
  const totalBerths = berths.length
  const occupiedBerths = berths.filter((b: any) => b.status === 'occupied').length
  const berthOccupancy = totalBerths > 0 ? ((occupiedBerths / totalBerths) * 100).toFixed(1) : '0'

  // Calculate yard congestion (containers at yard vs capacity)
  const containersAtYard = containers.filter((c: any) => c.location === 'yard' || c.location === 'at_yard').length
  const yardCongestion = containersAtYard > 100 ? 'High' : containersAtYard > 50 ? 'Medium' : 'Low'

  // Calculate average dwell time (simplified - in production, calculate from actual timestamps)
  const averageDwellTime = '2.5 days' // Placeholder - would calculate from container timestamps

  // Calculate clearance delays
  const containersOnHold = containers.filter((c: any) => 
    c.status === 'on_hold' || c.status === 'customs_hold'
  ).length
  const clearanceDelays = containersOnHold

  // Build incidents list (customs holds, system delays, etc.)
  useEffect(() => {
    const incidentList: any[] = []

    // Customs holds
    containers.filter((c: any) => c.status === 'customs_hold').forEach((container: any) => {
      incidentList.push({
        id: `customs-hold-${container.id}`,
        type: 'customs_hold',
        title: `Customs Hold: ${container.containerNumber || container.container_number}`,
        severity: 'high',
        containerId: container.id,
      })
    })

    // System delays (workflows stuck)
    workflows.filter((w: any) => w.status === 'pending' && new Date(w.createdAt) < new Date(Date.now() - 24 * 60 * 60 * 1000)).forEach((workflow: any) => {
      incidentList.push({
        id: `delay-${workflow.id}`,
        type: 'system_delay',
        title: `Workflow Delay: ${workflow.type}`,
        severity: 'medium',
        workflowId: workflow.id,
      })
    })

    setIncidents(incidentList)
  }, [containers, workflows])

  const stats = [
    {
      title: "Berth Occupancy",
      value: `${berthOccupancy}%`,
      icon: MapPin,
      color: "text-chart-1",
      subtitle: `${occupiedBerths} of ${totalBerths} occupied`,
      onClick: () => onNavigate("berths"),
    },
    {
      title: "Yard Congestion",
      value: yardCongestion,
      icon: Activity,
      color: "text-chart-2",
      subtitle: `${containersAtYard} containers at yard`,
      onClick: () => onNavigate("containers"),
    },
    {
      title: "Average Dwell Time",
      value: averageDwellTime,
      icon: Clock,
      color: "text-chart-3",
      subtitle: "Container average",
    },
    {
      title: "Clearance Delays",
      value: clearanceDelays,
      icon: AlertTriangle,
      color: "text-chart-4",
      subtitle: `${clearanceDelays} containers on hold`,
      onClick: () => onNavigate("containers"),
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold">Welcome back, {user.name}</h2>
        <p className="text-muted-foreground mt-1">
          Port Manager Dashboard - Supervise operations, approve decisions, manage congestion
        </p>
        <Badge variant="outline" className="mt-2">{roleLabels[user.role]}</Badge>
        <div className="mt-2 flex gap-2">
          <Badge variant="secondary" className="text-xs">
            🇬🇭 GPHA Tactical Management
          </Badge>
          <Badge variant="secondary" className="text-xs">
            ICUMS: Clearance Dependency
          </Badge>
        </div>
      </div>

      {/* Port Performance KPIs */}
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
          <CardDescription>Manage approvals, workflows, and operations</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button onClick={() => onNavigate("approvals")}>
            <CheckCircle className="h-4 w-4 mr-2" />
            Approve Port Release
          </Button>
          <Button variant="outline" onClick={() => onNavigate("berths")}>
            <MapPin className="h-4 w-4 mr-2" />
            Reassign Berth
          </Button>
          <Button variant="outline" onClick={() => onNavigate("customs")}>
            <AlertTriangle className="h-4 w-4 mr-2" />
            Escalate to Customs
          </Button>
          <Button variant="outline" onClick={() => onNavigate("workflows")}>
            <Activity className="h-4 w-4 mr-2" />
            Manage Workflows
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Approval Queue */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileCheck className="h-5 w-5 text-primary" />
              Approval Queue
            </CardTitle>
            <CardDescription>Port release approvals and operational decisions</CardDescription>
          </CardHeader>
          <CardContent>
            {approvals.length > 0 ? (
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
                        <Badge variant="secondary" className="text-xs">
                          {approval.priority || 'normal'}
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
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">No pending approvals</p>
            )}
            <Button
              variant="outline"
              className="w-full mt-4"
              onClick={() => onNavigate("approvals")}
            >
              View All Approvals
            </Button>
          </CardContent>
        </Card>

        {/* Incident & Delay Panel */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Incident & Delay Panel
            </CardTitle>
            <CardDescription>Customs holds, system delays, and operational issues</CardDescription>
          </CardHeader>
          <CardContent>
            {incidents.length > 0 ? (
              <div className="space-y-3">
                {incidents.slice(0, 5).map((incident) => (
                  <div
                    key={incident.id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm">{incident.title}</p>
                        <Badge
                          variant={incident.severity === 'high' ? 'destructive' : 'secondary'}
                          className="text-xs"
                        >
                          {incident.severity}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 capitalize">
                        {incident.type?.replace('_', ' ')}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        if (incident.containerId) onNavigate("containers")
                        else if (incident.workflowId) onNavigate("workflows")
                        else onNavigate("approvals")
                      }}
                    >
                      Resolve
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">No active incidents</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Berth Management */}
      {berths.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Berth Status
            </CardTitle>
            <CardDescription>Current berth assignments and availability</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {berths.slice(0, 6).map((berth: any) => (
                <div
                  key={berth.id}
                  className="p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-medium text-sm">Berth {berth.number || berth.name}</p>
                    <Badge
                      variant={berth.status === 'occupied' ? 'default' : 'secondary'}
                    >
                      {berth.status}
                    </Badge>
                  </div>
                  {berth.vesselId && (
                    <p className="text-xs text-muted-foreground">
                      Vessel: {vessels.find((v: any) => v.id === berth.vesselId)?.name || 'Unknown'}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground mt-1">
                    Type: {berth.type} • Capacity: {berth.capacity || 1}
                  </p>
                </div>
              ))}
            </div>
            <Button
              variant="outline"
              className="w-full mt-4"
              onClick={() => onNavigate("berths")}
            >
              Manage All Berths
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

