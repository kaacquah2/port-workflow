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
import { Package, Plus, Search, MapPin, Ship, Clock, TrendingUp, Filter } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface Container {
  id: string
  containerNumber: string
  type: "20ft" | "40ft" | "45ft" | "reefer" | "tank" | "flat_rack"
  status: string
  location: string
  currentLocation?: string
  vesselId?: string
  cargoId?: string
  weight?: number
  sealNumber?: string
  shipper?: string
  consignee?: string
  destination?: string
  movementHistory: Array<{
    id: string
    timestamp: string
    from: string
    to: string
    status: string
  }>
}

interface ContainersPageProps {
  user: User
}

export function ContainersPage({ user }: ContainersPageProps) {
  const [containers, setContainers] = useState<Container[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    fetchContainers()
    // Set up polling for real-time updates every 30 seconds
    const interval = setInterval(() => {
      fetchContainers()
    }, 30000)
    return () => clearInterval(interval)
  }, [])

  const fetchContainers = async () => {
    try {
      const response = await fetch("/api/containers")
      const result = await response.json()
      if (result.success) {
        setContainers(result.data)
      }
      setLoading(false)
    } catch (error) {
      console.error("Failed to fetch containers:", error)
      setLoading(false)
    }
  }

  const handleCreateContainer = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    try {
      const response = await fetch("/api/containers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          containerNumber: formData.get("containerNumber") as string,
          type: formData.get("type") as string,
          vesselId: formData.get("vesselId") as string,
          cargoId: formData.get("cargoId") as string,
          weight: formData.get("weight") ? parseFloat(formData.get("weight") as string) : undefined,
          sealNumber: formData.get("sealNumber") as string,
          shipper: formData.get("shipper") as string,
          consignee: formData.get("consignee") as string,
          destination: formData.get("destination") as string,
        }),
      })
      const result = await response.json()
      if (result.success) {
        toast({
          title: "Container Created",
          description: `Container ${formData.get("containerNumber")} has been registered successfully.`,
        })
        setIsCreateDialogOpen(false)
        fetchContainers()
      } else {
        toast({
          title: "Creation Failed",
          description: result.error || "Failed to create container.",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An error occurred while creating the container.",
        variant: "destructive",
      })
    }
  }

  const filteredContainers = containers.filter((container) => {
    const matchesSearch =
      container.containerNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      container.sealNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      container.shipper?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === "all" || container.status === statusFilter
    return matchesSearch && matchesStatus
  })

  if (loading) {
    return <div className="flex items-center justify-center h-64">Loading containers...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold">Container Tracking</h2>
          <p className="text-muted-foreground mt-1">Track container status and location in real-time</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Register Container
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Register New Container</DialogTitle>
              <DialogDescription>Enter container details for tracking</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateContainer} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="container-number">Container Number (ISO 6346)</Label>
                  <Input id="container-number" name="containerNumber" required placeholder="ABCD1234567" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="container-type">Container Type</Label>
                  <Select name="type" required>
                    <SelectTrigger id="container-type">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="20ft">20ft Standard</SelectItem>
                      <SelectItem value="40ft">40ft Standard</SelectItem>
                      <SelectItem value="45ft">45ft High Cube</SelectItem>
                      <SelectItem value="reefer">Reefer</SelectItem>
                      <SelectItem value="tank">Tank</SelectItem>
                      <SelectItem value="flat_rack">Flat Rack</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="container-vesselId">Vessel ID (Optional)</Label>
                  <Input id="container-vesselId" name="vesselId" placeholder="V001" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="container-cargoId">Cargo ID (Optional)</Label>
                  <Input id="container-cargoId" name="cargoId" placeholder="C001" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="container-weight">Weight (kg)</Label>
                  <Input id="container-weight" name="weight" type="number" placeholder="20000" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="container-sealNumber">Seal Number</Label>
                  <Input id="container-sealNumber" name="sealNumber" placeholder="SEAL-001" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="container-shipper">Shipper</Label>
                  <Input id="container-shipper" name="shipper" placeholder="Shipper Name" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="container-consignee">Consignee</Label>
                  <Input id="container-consignee" name="consignee" placeholder="Consignee Name" />
                </div>
                <div className="space-y-2 col-span-2">
                  <Label htmlFor="container-destination">Destination</Label>
                  <Input id="container-destination" name="destination" placeholder="Destination Port/City" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Register Container</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Containers</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{containers.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">At Yard</CardTitle>
            <MapPin className="h-4 w-4 text-chart-1" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {containers.filter((c) => c.location === "yard").length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">In Transit</CardTitle>
            <Ship className="h-4 w-4 text-chart-2" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {containers.filter((c) => c.status === "in_transit").length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Cleared</CardTitle>
            <TrendingUp className="h-4 w-4 text-chart-3" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {containers.filter((c) => c.status === "cleared").length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search containers by number, seal, or shipper..."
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
            <SelectItem value="in_transit">In Transit</SelectItem>
            <SelectItem value="at_port">At Port</SelectItem>
            <SelectItem value="at_yard">At Yard</SelectItem>
            <SelectItem value="cleared">Cleared</SelectItem>
            <SelectItem value="delivered">Delivered</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Containers List */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredContainers.length === 0 ? (
          <div className="col-span-full">
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Package className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No containers found</p>
              </CardContent>
            </Card>
          </div>
        ) : (
          filteredContainers.map((container) => (
            <Card key={container.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{container.containerNumber}</CardTitle>
                    <p className="text-sm text-muted-foreground capitalize">{container.type}</p>
                  </div>
                  <Badge
                    variant={
                      container.status === "cleared"
                        ? "default"
                        : container.status === "in_transit"
                          ? "secondary"
                          : "outline"
                    }
                  >
                    {container.status.replace("_", " ")}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-muted-foreground">Location:</span>
                    <p className="font-medium capitalize">{container.location.replace("_", " ")}</p>
                  </div>
                  {container.currentLocation && (
                    <div>
                      <span className="text-muted-foreground">Slot:</span>
                      <p className="font-medium">{container.currentLocation}</p>
                    </div>
                  )}
                  {container.weight && (
                    <div>
                      <span className="text-muted-foreground">Weight:</span>
                      <p className="font-medium">{container.weight.toLocaleString()} kg</p>
                    </div>
                  )}
                  {container.sealNumber && (
                    <div>
                      <span className="text-muted-foreground">Seal:</span>
                      <p className="font-medium">{container.sealNumber}</p>
                    </div>
                  )}
                </div>
                {container.movementHistory && container.movementHistory.length > 0 && (
                  <div className="pt-2 border-t">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      <span>
                        Last move: {new Date(container.movementHistory[container.movementHistory.length - 1].timestamp).toLocaleString()}
                      </span>
                    </div>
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

