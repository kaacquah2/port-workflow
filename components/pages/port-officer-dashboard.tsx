"use client"

import type { User } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Ship, Package, Clock, CheckCircle, AlertTriangle, Plus, FileCheck, MapPin, Activity, Truck, FileText, Shield } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { roleLabels } from "@/lib/role-config"
import { useState, useEffect } from "react"

interface PortOfficerDashboardProps {
  user: User
  onNavigate: (page: string) => void
}

export function PortOfficerDashboard({ user, onNavigate }: PortOfficerDashboardProps) {
  const [vessels, setVessels] = useState<any[]>([])
  const [containers, setContainers] = useState<any[]>([])
  const [gateActivity, setGateActivity] = useState<any[]>([])
  const [tasks, setTasks] = useState<any[]>([])
  const [containersOnHold, setContainersOnHold] = useState<any[]>([])

  useEffect(() => {
    // Fetch today's data
    const today = new Date().toISOString().split('T')[0]
    
    Promise.all([
      fetch('/api/vessels').then(res => res.json()).then(data => {
        if (data.success) {
          const todayVessels = data.data?.filter((v: any) => {
            const arrivalDate = v.expectedArrival ? new Date(v.expectedArrival).toISOString().split('T')[0] : null
            return arrivalDate === today || v.status === 'docked'
          }) || []
          setVessels(todayVessels)
        }
      }),
      fetch('/api/containers').then(res => res.json()).then(data => {
        if (data.success) {
          const allContainers = data.data || []
          setContainers(allContainers)
          // Containers on hold (customs or operational holds)
          const onHold = allContainers.filter((c: any) => 
            c.status === 'on_hold' || c.status === 'customs_hold' || c.status === 'pending_inspection'
          )
          setContainersOnHold(onHold)
        }
      }),
      fetch('/api/gate?timeRange=today').then(res => res.json()).then(data => {
        if (data.success) {
          setGateActivity(data.data || [])
        }
      }),
    ]).catch(err => console.error('Failed to fetch dashboard data:', err))

    // Set up polling for real-time updates every 30 seconds
    const interval = setInterval(() => {
      fetch('/api/gate?timeRange=today').then(res => res.json()).then(data => {
        if (data.success) {
          setGateActivity(data.data || [])
        }
      })
    }, 30000)

    return () => clearInterval(interval)
  }, [])

  // Calculate today's stats
  const vesselsToday = vessels.length
  const containersDischargedToday = containers.filter((c: any) => {
    const today = new Date().toISOString().split('T')[0]
    const dischargedDate = c.updatedAt ? new Date(c.updatedAt).toISOString().split('T')[0] : null
    return dischargedDate === today && (c.status === 'unloaded' || c.status === 'at_yard')
  }).length

  const gateIn = gateActivity.filter((g: any) => g.direction === 'entry').length
  const gateOut = gateActivity.filter((g: any) => g.direction === 'exit').length

  // Build tasks queue
  useEffect(() => {
    const taskList: any[] = []
    
    // Vessel handling tasks
    vessels.forEach((vessel: any) => {
      if (vessel.status === 'docked' || vessel.status === 'arrived') {
        taskList.push({
          id: `vessel-${vessel.id}`,
          type: 'vessel_handling',
          title: `Handle vessel: ${vessel.name}`,
          description: `Vessel ${vessel.name} requires operational handling`,
          priority: 'high',
          vesselId: vessel.id,
        })
      }
    })

    // Yard movement tasks
    containers.filter((c: any) => c.status === 'unloaded' && c.location !== 'yard').forEach((container: any) => {
      taskList.push({
        id: `move-${container.id}`,
        type: 'yard_movement',
        title: `Move container ${container.containerNumber || container.container_number}`,
        description: `Container needs to be moved to yard`,
        priority: 'medium',
        containerId: container.id,
      })
    })

    // Inspection coordination tasks
    containers.filter((c: any) => c.status === 'pending_inspection').forEach((container: any) => {
      taskList.push({
        id: `inspect-${container.id}`,
        type: 'inspection',
        title: `Coordinate inspection: ${container.containerNumber || container.container_number}`,
        description: `Container requires inspection coordination`,
        priority: 'high',
        containerId: container.id,
      })
    })

    setTasks(taskList)
  }, [vessels, containers])

  const stats = [
    {
      title: "Vessels Expected Today",
      value: vesselsToday,
      icon: Ship,
      color: "text-chart-1",
      onClick: () => onNavigate("vessels"),
    },
    {
      title: "Containers Discharged Today",
      value: containersDischargedToday,
      icon: Package,
      color: "text-chart-2",
      onClick: () => onNavigate("containers"),
    },
    {
      title: "Containers on Hold",
      value: containersOnHold.length,
      icon: AlertTriangle,
      color: "text-chart-3",
      onClick: () => onNavigate("containers"),
    },
    {
      title: "Gate Activity (In/Out)",
      value: `${gateIn}/${gateOut}`,
      icon: Truck,
      color: "text-chart-4",
      subtitle: `${gateIn} entries, ${gateOut} exits`,
      onClick: () => onNavigate("gate-operations"),
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold">Welcome back, {user.name}</h2>
        <p className="text-muted-foreground mt-1">
          Port Operations Officer Dashboard - Execute day-to-day port operations
        </p>
        <Badge variant="outline" className="mt-2">{roleLabels[user.role]}</Badge>
        <div className="mt-2 flex gap-2">
          <Badge variant="secondary" className="text-xs">
            🇬🇭 GPHA Operational Level
          </Badge>
          <Badge variant="secondary" className="text-xs">
            ICUMS: Read-only
          </Badge>
        </div>
      </div>

      {/* Daily Operations Overview */}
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
          <CardDescription>Common tasks for port operations</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button onClick={() => onNavigate("vessels")}>
            <CheckCircle className="h-4 w-4 mr-2" />
            Confirm Discharge
          </Button>
          <Button variant="outline" onClick={() => onNavigate("gate-operations")}>
            <Truck className="h-4 w-4 mr-2" />
            Confirm Gate-Out
          </Button>
          <Button variant="outline" onClick={() => onNavigate("containers")}>
            <FileText className="h-4 w-4 mr-2" />
            Log Incident
          </Button>
          <Button variant="outline" onClick={() => onNavigate("vessels")}>
            <Ship className="h-4 w-4 mr-2" />
            View Vessel Schedules
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Assigned Tasks Queue */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Assigned Tasks Queue
            </CardTitle>
            <CardDescription>Your operational tasks</CardDescription>
          </CardHeader>
          <CardContent>
            {tasks.length > 0 ? (
              <div className="space-y-3">
                {tasks.slice(0, 5).map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm">{task.title}</p>
                        <Badge
                          variant={task.priority === 'high' ? 'destructive' : 'secondary'}
                          className="text-xs"
                        >
                          {task.priority}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{task.description}</p>
                      <Badge variant="outline" className="mt-1 text-xs">
                        {task.type.replace('_', ' ')}
                      </Badge>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        if (task.vesselId) onNavigate("vessels")
                        else if (task.containerId) onNavigate("containers")
                        else onNavigate("vessels")
                      }}
                    >
                      View
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">No tasks assigned</p>
            )}
          </CardContent>
        </Card>

        {/* Container Status Viewer */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Container Status Viewer
            </CardTitle>
            <CardDescription>ICUMS sync status and port release</CardDescription>
          </CardHeader>
          <CardContent>
            {containers.length > 0 ? (
              <div className="space-y-3">
                {containers.slice(0, 5).map((container: any) => {
                  const containerNumber = container.containerNumber || container.container_number
                  const customsStatus = container.customsStatus || container.customs_status || 'unknown'
                  const portReleaseStatus = container.portReleaseStatus || container.port_release_status || container.status

                  return (
                    <div
                      key={container.id}
                      className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex-1">
                        <p className="font-medium text-sm">{containerNumber}</p>
                        <div className="flex gap-2 mt-1">
                          <Badge variant="outline" className="text-xs">
                            Customs: {customsStatus}
                          </Badge>
                          <Badge
                            variant={
                              portReleaseStatus === 'cleared' ? 'default' :
                              portReleaseStatus === 'on_hold' ? 'destructive' :
                              'secondary'
                            }
                            className="text-xs"
                          >
                            Port: {portReleaseStatus}
                          </Badge>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onNavigate("containers")}
                      >
                        View
                      </Button>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">No containers found</p>
            )}
            <Button
              variant="outline"
              className="w-full mt-4"
              onClick={() => onNavigate("containers")}
            >
              View All Containers
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Gate Activity */}
      {gateActivity.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Truck className="h-5 w-5" />
              Today's Gate Activity
            </CardTitle>
            <CardDescription>Entry and exit transactions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {gateActivity.slice(0, 5).map((activity: any) => (
                <div
                  key={activity.id}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded ${
                      activity.direction === 'entry' ? 'bg-green-100 dark:bg-green-900' : 'bg-blue-100 dark:bg-blue-900'
                    }`}>
                      <Truck className={`h-4 w-4 ${
                        activity.direction === 'entry' ? 'text-green-600 dark:text-green-400' : 'text-blue-600 dark:text-blue-400'
                      }`} />
                    </div>
                    <div>
                      <p className="font-medium text-sm">
                        {activity.direction === 'entry' ? 'Entry' : 'Exit'} - Gate {activity.gateNumber || activity.gate_number}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {activity.vehicleNumber || activity.vehicle_number || 'N/A'} • {new Date(activity.timestamp).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                  <Badge variant={activity.authorized ? 'default' : 'destructive'}>
                    {activity.authorized ? 'Authorized' : 'Pending'}
                  </Badge>
                </div>
              ))}
            </div>
            <Button
              variant="outline"
              className="w-full mt-4"
              onClick={() => onNavigate("gate-operations")}
            >
              View All Gate Activity
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Vessels Expected Today */}
      {vessels.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Ship className="h-5 w-5" />
              Vessels Expected Today
            </CardTitle>
            <CardDescription>Vessels scheduled for arrival or currently docked</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {vessels.slice(0, 5).map((vessel: any) => (
                <div
                  key={vessel.id}
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div>
                    <p className="font-medium">{vessel.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {vessel.type} • {vessel.expectedArrival ? new Date(vessel.expectedArrival).toLocaleString() : 'Arrival time TBD'}
                    </p>
                  </div>
                  <Badge
                    variant={
                      vessel.status === 'docked' ? 'default' :
                      vessel.status === 'arrived' ? 'secondary' :
                      'outline'
                    }
                  >
                    {vessel.status}
                  </Badge>
                </div>
              ))}
            </div>
            <Button
              variant="outline"
              className="w-full mt-4"
              onClick={() => onNavigate("vessels")}
            >
              View All Vessels
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

