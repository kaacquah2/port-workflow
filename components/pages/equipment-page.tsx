"use client"

import { useState, useEffect } from "react"
import type { User } from "@/lib/types"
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
import { Wrench, Plus, Search, Activity, TrendingUp, AlertTriangle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface Equipment {
  id: string
  equipmentNumber: string
  name: string
  type: string
  status: string
  location?: string
  operator?: string
  currentTask?: string
  utilization: number
}

interface EquipmentPageProps {
  user: User
}

export function EquipmentPage({ user }: EquipmentPageProps) {
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    fetchEquipment()
    const interval = setInterval(() => {
      fetchEquipment()
    }, 30000)
    return () => clearInterval(interval)
  }, [])

  const fetchEquipment = async () => {
    try {
      const response = await fetch("/api/equipment")
      const result = await response.json()
      if (result.success) {
        setEquipment(result.data)
        setStats(result.stats)
      }
      setLoading(false)
    } catch (error) {
      console.error("Failed to fetch equipment:", error)
      setLoading(false)
    }
  }

  const handleCreateEquipment = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    try {
      const response = await fetch("/api/equipment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          equipmentNumber: formData.get("equipmentNumber") as string,
          name: formData.get("name") as string,
          type: formData.get("type") as string,
          location: formData.get("location") as string,
        }),
      })
      const result = await response.json()
      if (result.success) {
        toast({
          title: "Equipment Created",
          description: `Equipment ${formData.get("equipmentNumber")} has been registered successfully.`,
        })
        setIsCreateDialogOpen(false)
        fetchEquipment()
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create equipment.",
        variant: "destructive",
      })
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64">Loading equipment...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold">Equipment Management</h2>
          <p className="text-muted-foreground mt-1">Track and manage port equipment</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Register Equipment
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Register New Equipment</DialogTitle>
              <DialogDescription>Add equipment to the port inventory</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateEquipment} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="equipment-number">Equipment Number</Label>
                  <Input id="equipment-number" name="equipmentNumber" required placeholder="EQ-001" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="equipment-name">Equipment Name</Label>
                  <Input id="equipment-name" name="name" required placeholder="Gantry Crane 1" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="equipment-type">Equipment Type</Label>
                  <Select name="type" required>
                    <SelectTrigger id="equipment-type">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gantry_crane">Gantry Crane</SelectItem>
                      <SelectItem value="rubber_tired_gantry">RTG</SelectItem>
                      <SelectItem value="reach_stacker">Reach Stacker</SelectItem>
                      <SelectItem value="forklift">Forklift</SelectItem>
                      <SelectItem value="truck">Truck</SelectItem>
                      <SelectItem value="tractor">Tractor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="equipment-location">Location</Label>
                  <Input id="equipment-location" name="location" placeholder="Terminal A" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Register Equipment</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Statistics */}
      {stats && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Equipment</CardTitle>
              <Wrench className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Available</CardTitle>
              <Activity className="h-4 w-4 text-chart-1" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.available}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">In Use</CardTitle>
              <TrendingUp className="h-4 w-4 text-chart-2" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.inUse}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Avg Utilization</CardTitle>
              <AlertTriangle className="h-4 w-4 text-chart-3" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.avgUtilization}%</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Equipment List */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {equipment.length === 0 ? (
          <div className="col-span-full">
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Wrench className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No equipment found</p>
              </CardContent>
            </Card>
          </div>
        ) : (
          equipment.map((item) => (
            <Card key={item.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{item.name}</CardTitle>
                    <p className="text-sm text-muted-foreground">{item.equipmentNumber}</p>
                  </div>
                  <Badge
                    variant={
                      item.status === "available"
                        ? "default"
                        : item.status === "in_use"
                          ? "secondary"
                          : item.status === "maintenance"
                            ? "destructive"
                            : "outline"
                    }
                  >
                    {item.status.replace("_", " ")}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-muted-foreground">Type:</span>
                    <p className="font-medium capitalize">{item.type.replace("_", " ")}</p>
                  </div>
                  {item.location && (
                    <div>
                      <span className="text-muted-foreground">Location:</span>
                      <p className="font-medium">{item.location}</p>
                    </div>
                  )}
                  {item.operator && (
                    <div>
                      <span className="text-muted-foreground">Operator:</span>
                      <p className="font-medium">{item.operator}</p>
                    </div>
                  )}
                  <div>
                    <span className="text-muted-foreground">Utilization:</span>
                    <p className="font-medium">{item.utilization}%</p>
                  </div>
                </div>
                {item.currentTask && (
                  <div className="pt-2 border-t">
                    <p className="text-sm text-muted-foreground">Current Task:</p>
                    <p className="text-sm font-medium">{item.currentTask}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}

