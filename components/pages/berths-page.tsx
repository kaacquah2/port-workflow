"use client"

import { useState, useEffect } from "react"
import type React from "react"
import { type User } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Anchor, Plus, Search, MapPin, Ship, Clock, TrendingUp, Activity } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface Berth {
  id: string
  number: string
  name?: string
  type: "container" | "bulk" | "general" | "tanker" | "roro"
  length: number
  depth: number
  status: "available" | "occupied" | "maintenance" | "reserved"
  vesselId?: string
  assignedAt?: string
  releasedAt?: string
  capacity: number
}

interface BerthsPageProps {
  user: User
}

export function BerthsPage({ user }: BerthsPageProps) {
  const [berths, setBerths] = useState<Berth[]>([])
  const [vessels, setVessels] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false)
  const [selectedBerth, setSelectedBerth] = useState<Berth | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    fetchBerths()
    fetchVessels()
    // Set up polling for real-time updates every 30 seconds
    const interval = setInterval(() => {
      fetchBerths()
    }, 30000)
    return () => clearInterval(interval)
  }, [])

  const fetchBerths = async () => {
    try {
      const response = await fetch("/api/berths")
      const result = await response.json()
      if (result.success) {
        setBerths(result.data)
      }
      setLoading(false)
    } catch (error) {
      console.error("Failed to fetch berths:", error)
      setLoading(false)
    }
  }

  const fetchVessels = async () => {
    try {
      const response = await fetch("/api/vessels")
      const result = await response.json()
      if (result.success) {
        setVessels(result.data.filter((v: any) => v.status === "pending" || v.status === "docked"))
      }
    } catch (error) {
      console.error("Failed to fetch vessels:", error)
    }
  }

  const handleCreateBerth = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    try {
      const response = await fetch("/api/berths", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          number: formData.get("number") as string,
          name: formData.get("name") as string,
          type: formData.get("type") as string,
          length: parseFloat(formData.get("length") as string),
          depth: parseFloat(formData.get("depth") as string),
          capacity: parseFloat(formData.get("capacity") as string),
        }),
      })
      const result = await response.json()
      if (result.success) {
        toast({
          title: "Berth Created",
          description: `Berth ${formData.get("number")} has been created successfully.`,
        })
        setIsCreateDialogOpen(false)
        fetchBerths()
      } else {
        toast({
          title: "Creation Failed",
          description: result.error || "Failed to create berth. Please try again.",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An error occurred while creating the berth.",
        variant: "destructive",
      })
    }
  }

  const handleAssignBerth = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!selectedBerth) return
    const formData = new FormData(e.currentTarget)
    try {
      const response = await fetch(`/api/berths?id=${selectedBerth.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "assign",
          vesselId: formData.get("vesselId") as string,
        }),
      })
      const result = await response.json()
      if (result.success) {
        toast({
          title: "Berth Assigned",
          description: `Berth ${selectedBerth.number} has been assigned successfully.`,
        })
        setIsAssignDialogOpen(false)
        setSelectedBerth(null)
        fetchBerths()
        fetchVessels()
      } else {
        toast({
          title: "Assignment Failed",
          description: result.error || "Failed to assign berth. Please try again.",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An error occurred while assigning the berth.",
        variant: "destructive",
      })
    }
  }

  const handleReleaseBerth = async (berthId: string) => {
    try {
      const response = await fetch(`/api/berths?id=${berthId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "release" }),
      })
      const result = await response.json()
      if (result.success) {
        toast({
          title: "Berth Released",
          description: "Berth has been released successfully.",
        })
        fetchBerths()
        fetchVessels()
      } else {
        toast({
          title: "Release Failed",
          description: result.error || "Failed to release berth.",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An error occurred while releasing the berth.",
        variant: "destructive",
      })
    }
  }

  const getVesselName = (vesselId?: string) => {
    if (!vesselId) return "N/A"
    const vessel = vessels.find((v) => v.id === vesselId)
    return vessel ? vessel.name : vesselId
  }

  // Calculate utilization metrics
  const totalBerths = berths.length
  const occupiedBerths = berths.filter((b) => b.status === "occupied").length
  const availableBerths = berths.filter((b) => b.status === "available").length
  const maintenanceBerths = berths.filter((b) => b.status === "maintenance").length
  const utilizationRate = totalBerths > 0 ? ((occupiedBerths / totalBerths) * 100).toFixed(1) : "0"

  const filteredBerths = berths.filter((berth) => {
    const matchesSearch =
      berth.number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      berth.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      getVesselName(berth.vesselId).toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === "all" || berth.status === statusFilter
    return matchesSearch && matchesStatus
  })

  if (loading) {
    return <div className="flex items-center justify-center h-64">Loading berths...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold">Berth Management</h2>
          <p className="text-muted-foreground mt-1">Real-time berth utilization and vessel assignments</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Berth
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Berth</DialogTitle>
              <DialogDescription>Add a new berth to the port facility</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateBerth} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="berth-number">Berth Number</Label>
                  <Input id="berth-number" name="number" required placeholder="B01" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="berth-name">Berth Name (Optional)</Label>
                  <Input id="berth-name" name="name" placeholder="Container Terminal 1" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="berth-type">Berth Type</Label>
                  <Select name="type" required>
                    <SelectTrigger id="berth-type">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="container">Container</SelectItem>
                      <SelectItem value="bulk">Bulk</SelectItem>
                      <SelectItem value="general">General</SelectItem>
                      <SelectItem value="tanker">Tanker</SelectItem>
                      <SelectItem value="roro">RoRo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="berth-length">Length (meters)</Label>
                  <Input id="berth-length" name="length" type="number" required placeholder="300" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="berth-depth">Depth (meters)</Label>
                  <Input id="berth-depth" name="depth" type="number" required placeholder="12" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="berth-capacity">Capacity (TEU/DWT)</Label>
                  <Input id="berth-capacity" name="capacity" type="number" required placeholder="5000" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Create Berth</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Utilization Metrics */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Berths</CardTitle>
            <Anchor className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalBerths}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Occupied</CardTitle>
            <Ship className="h-4 w-4 text-chart-1" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{occupiedBerths}</div>
            <p className="text-xs text-muted-foreground mt-1">{utilizationRate}% utilization</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Available</CardTitle>
            <MapPin className="h-4 w-4 text-chart-2" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{availableBerths}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Under Maintenance</CardTitle>
            <Activity className="h-4 w-4 text-chart-3" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{maintenanceBerths}</div>
          </CardContent>
        </Card>
      </div>

      {/* Utilization Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Berth Utilization</CardTitle>
          <CardDescription>Real-time berth occupancy status</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-32 flex items-end justify-between gap-2">
            {berths.slice(0, 10).map((berth) => {
              const isOccupied = berth.status === "occupied"
              const height = isOccupied ? 100 : berth.status === "maintenance" ? 50 : 20
              return (
                <div key={berth.id} className="flex-1 flex flex-col items-center gap-2">
                  <div
                    className={`w-full rounded-t transition-all ${
                      isOccupied
                        ? "bg-chart-1"
                        : berth.status === "maintenance"
                          ? "bg-chart-3"
                          : "bg-chart-2"
                    }`}
                    style={{ height: `${height}%` }}
                    title={`${berth.number}: ${berth.status}`}
                  />
                  <span className="text-xs text-muted-foreground">{berth.number}</span>
                </div>
              )
            })}
          </div>
          <div className="flex justify-center gap-6 mt-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-chart-1 rounded" />
              <span className="text-sm">Occupied</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-chart-2 rounded" />
              <span className="text-sm">Available</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-chart-3 rounded" />
              <span className="text-sm">Maintenance</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search berths by number, name, or vessel..."
            className="pl-9"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="available">Available</SelectItem>
            <SelectItem value="occupied">Occupied</SelectItem>
            <SelectItem value="maintenance">Maintenance</SelectItem>
            <SelectItem value="reserved">Reserved</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Berths List */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredBerths.length === 0 ? (
          <div className="col-span-full">
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Anchor className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No berths found</p>
              </CardContent>
            </Card>
          </div>
        ) : (
          filteredBerths.map((berth) => (
            <Card key={berth.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{berth.number}</CardTitle>
                    {berth.name && <p className="text-sm text-muted-foreground">{berth.name}</p>}
                  </div>
                  <Badge
                    variant={
                      berth.status === "occupied"
                        ? "default"
                        : berth.status === "available"
                          ? "secondary"
                          : berth.status === "maintenance"
                            ? "destructive"
                            : "outline"
                    }
                  >
                    {berth.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-muted-foreground">Type:</span>
                    <p className="font-medium capitalize">{berth.type}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Length:</span>
                    <p className="font-medium">{berth.length}m</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Depth:</span>
                    <p className="font-medium">{berth.depth}m</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Capacity:</span>
                    <p className="font-medium">{berth.capacity.toLocaleString()}</p>
                  </div>
                </div>
                {berth.vesselId && (
                  <div className="pt-2 border-t">
                    <div className="flex items-center gap-2 text-sm">
                      <Ship className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Vessel:</span>
                      <span className="font-medium">{getVesselName(berth.vesselId)}</span>
                    </div>
                    {berth.assignedAt && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                        <Clock className="h-3 w-3" />
                        <span>Assigned: {new Date(berth.assignedAt).toLocaleString()}</span>
                      </div>
                    )}
                  </div>
                )}
                <div className="flex gap-2 pt-2">
                  {berth.status === "available" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => {
                        setSelectedBerth(berth)
                        setIsAssignDialogOpen(true)
                      }}
                    >
                      Assign Vessel
                    </Button>
                  )}
                  {berth.status === "occupied" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => handleReleaseBerth(berth.id)}
                    >
                      Release Berth
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Assign Vessel Dialog */}
      <Dialog open={isAssignDialogOpen} onOpenChange={setIsAssignDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Vessel to Berth {selectedBerth?.number}</DialogTitle>
            <DialogDescription>Select a vessel to assign to this berth</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAssignBerth} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="assign-vesselId">Vessel</Label>
              <Select name="vesselId" required>
                <SelectTrigger id="assign-vesselId">
                  <SelectValue placeholder="Select vessel" />
                </SelectTrigger>
                <SelectContent>
                  {vessels.map((vessel) => (
                    <SelectItem key={vessel.id} value={vessel.id}>
                      {vessel.name} ({vessel.imoNumber})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setIsAssignDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Assign Vessel</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

