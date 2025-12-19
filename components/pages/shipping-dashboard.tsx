"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Ship, Upload, Anchor, MapPin, Calendar, Workflow, FileText } from "lucide-react"
import type { User } from "@/lib/types"
import { GhanaComplianceMapping } from "@/components/ghana-compliance-mapping"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"

interface ShippingDashboardProps {
  user: User
  onNavigate: (page: string) => void
}

export function ShippingDashboard({ user, onNavigate }: ShippingDashboardProps) {
  const [workflows, setWorkflows] = useState<any[]>([])
  const [isVesselDialogOpen, setIsVesselDialogOpen] = useState(false)
  const [isManifestDialogOpen, setIsManifestDialogOpen] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    // Fetch workflows for user's vessels
    fetch('/api/workflows')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          const vesselWorkflows = data.data.filter((w: any) => w.type === "vessel_clearance")
          setWorkflows(vesselWorkflows)
        }
      })
      .catch(err => console.error('Failed to fetch workflows:', err))
  }, [])

  const myVessels = [
    {
      id: "V001",
      name: "MV Atlantic Glory",
      status: "docked",
      berth: "B12",
      eta: "2024-01-10T08:00:00",
      manifestStatus: "submitted",
    },
    {
      id: "V005",
      name: "MV Tema Voyager",
      status: "approaching",
      eta: "2024-01-17T06:00:00",
      manifestStatus: "pending",
    },
  ]

  const [vesselsData, setVesselsData] = useState<any[]>([])
  const [manifests, setManifests] = useState<any[]>([])

  useEffect(() => {
    // Fetch user's vessels
    fetch('/api/vessels')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          // In real app, filter by user.organizationId
          setVesselsData(data.data || [])
        }
      })
      .catch(err => console.error('Failed to fetch vessels:', err))

    // Fetch manifests
    fetch('/api/documents')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          const manifestDocs = data.data.filter((d: any) => d.type === "manifest" || d.name?.toLowerCase().includes("manifest"))
          setManifests(manifestDocs)
        }
      })
      .catch(err => console.error('Failed to fetch manifests:', err))
  }, [])

  const dockedVessels = vesselsData.filter((v: any) => v.status === "docked")
  const approachingVessels = vesselsData.filter((v: any) => v.status === "approaching" || v.status === "in_transit")

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Shipping Agent Dashboard</h1>
        <p className="text-muted-foreground mt-1">Manage vessel arrivals, upload cargo manifests, and track shipping operations</p>
        <Badge variant="outline" className="mt-2">Shipping Agent - {user.name}</Badge>
      </div>

      <GhanaComplianceMapping dashboardType="shipping" />

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => onNavigate("vessels")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Vessels</CardTitle>
            <Ship className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{vesselsData.length}</div>
            <p className="text-xs text-muted-foreground mt-1">Total vessels</p>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => onNavigate("vessels")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Docked</CardTitle>
            <Anchor className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dockedVessels.length}</div>
            <p className="text-xs text-muted-foreground mt-1">At port</p>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => onNavigate("vessels")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Approaching</CardTitle>
            <MapPin className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{approachingVessels.length}</div>
            <p className="text-xs text-muted-foreground mt-1">En route</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Manifests</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{manifests.length}</div>
            <p className="text-xs text-muted-foreground mt-1">Submitted to GPHA</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Manage vessel arrivals and cargo manifests</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Dialog open={isVesselDialogOpen} onOpenChange={setIsVesselDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Ship className="h-4 w-4 mr-2" />
                ➕ Submit Manifest
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Submit Vessel Arrival</DialogTitle>
                <DialogDescription>Register vessel arrival at port</DialogDescription>
              </DialogHeader>
              <form
                onSubmit={async (e) => {
                  e.preventDefault()
                  const formData = new FormData(e.currentTarget)
                  try {
                    const response = await fetch("/api/vessels", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        name: formData.get("name") as string,
                        imoNumber: formData.get("imoNumber") as string,
                        flag: formData.get("flag") as string,
                        type: formData.get("type") as string,
                        arrivalDate: formData.get("arrivalDate") as string,
                        eta: formData.get("eta") as string,
                      }),
                    })
                    const result = await response.json()
                    if (result.success) {
                      toast({
                        title: "Vessel Arrival Submitted",
                        description: `Vessel ${formData.get("name")} has been registered successfully.`,
                      })
                      setIsVesselDialogOpen(false)
                      window.location.reload()
                    } else {
                      toast({
                        title: "Submission Failed",
                        description: result.error || "Failed to submit vessel arrival. Please try again.",
                        variant: "destructive",
                      })
                    }
                  } catch (error) {
                    toast({
                      title: "Error",
                      description: "An error occurred while submitting vessel arrival.",
                      variant: "destructive",
                    })
                  }
                }}
                className="space-y-4"
              >
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="shipping-vesselName">Vessel Name</Label>
                    <Input id="shipping-vesselName" name="name" required placeholder="MV Ocean Voyager" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="shipping-imoNumber">IMO Number</Label>
                    <Input id="shipping-imoNumber" name="imoNumber" required placeholder="9234567" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="shipping-flag">Flag</Label>
                    <Input id="shipping-flag" name="flag" required placeholder="Liberia" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="shipping-type">Vessel Type</Label>
                    <Select name="type" required>
                      <SelectTrigger id="shipping-type">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Container">Container</SelectItem>
                        <SelectItem value="Bulk Carrier">Bulk Carrier</SelectItem>
                        <SelectItem value="Tanker">Tanker</SelectItem>
                        <SelectItem value="General Cargo">General Cargo</SelectItem>
                        <SelectItem value="RoRo">RoRo</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="shipping-arrivalDate">Arrival Date</Label>
                    <Input id="shipping-arrivalDate" name="arrivalDate" type="date" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="shipping-eta">ETA</Label>
                    <Input id="shipping-eta" name="eta" type="datetime-local" required />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsVesselDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Submit Arrival</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
          <Dialog open={isManifestDialogOpen} onOpenChange={setIsManifestDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Upload className="h-4 w-4 mr-2" />
                ➕ Submit Manifest
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Upload Cargo Manifest</DialogTitle>
                <DialogDescription>Submit cargo manifest for vessel (GPHA)</DialogDescription>
              </DialogHeader>
              <form
                onSubmit={async (e) => {
                  e.preventDefault()
                  const formData = new FormData(e.currentTarget)
                  try {
                    // In a real app, this would upload the file and process the manifest
                    toast({
                      title: "Manifest Submitted",
                      description: `Cargo manifest for vessel ${formData.get("vesselId")} has been submitted successfully to GPHA.`,
                    })
                    setIsManifestDialogOpen(false)
                    window.location.reload()
                  } catch (error) {
                    toast({
                      title: "Upload Failed",
                      description: "An error occurred while uploading the manifest.",
                      variant: "destructive",
                    })
                  }
                }}
                className="space-y-4"
              >
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="manifest-vesselId">Vessel ID</Label>
                    <Input id="manifest-vesselId" name="vesselId" required placeholder="V001" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="manifest-manifestNumber">Manifest Number</Label>
                    <Input id="manifest-manifestNumber" name="manifestNumber" required placeholder="MAN-2024-001" />
                  </div>
                  <div className="space-y-2 col-span-2">
                    <Label htmlFor="manifest-file">Manifest File (CSV/Excel)</Label>
                    <Input id="manifest-file" name="file" type="file" accept=".csv,.xlsx,.xls" required />
                  </div>
                  <div className="space-y-2 col-span-2">
                    <Label htmlFor="manifest-notes">Notes (Optional)</Label>
                    <Textarea
                      id="manifest-notes"
                      name="notes"
                      placeholder="Additional notes about the manifest..."
                      rows={3}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsManifestDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Upload Manifest</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
          <Button variant="outline" onClick={() => onNavigate("vessels")}>
            <Ship className="h-4 w-4 mr-2" />
            🚢 Update ETA
          </Button>
          <Button variant="outline" onClick={() => onNavigate("cargo")}>
            <FileText className="h-4 w-4 mr-2" />
            📦 Assign Container
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Vessel Schedule</CardTitle>
          <CardDescription>Track your vessels at Ghana ports - ETA / ETD, Assigned Berth, Status</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {vesselsData.length > 0 ? (
              vesselsData.map((vessel: any) => {
                const vesselWorkflow = workflows.find((w) => w.entityId === vessel.id)
                const vesselManifest = manifests.find((m: any) => m.reference_id === vessel.id)
                return (
                  <div
                    key={vessel.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                    onClick={() => onNavigate("vessels")}
                  >
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{vessel.name || vessel.id}</p>
                        <Badge variant={vessel.status === "docked" ? "default" : vessel.status === "cleared" ? "secondary" : "outline"}>
                          {vessel.status?.replace(/_/g, " ") || "pending"}
                        </Badge>
                        {vessel.berth && <Badge variant="outline">Berth {vessel.berth}</Badge>}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {vessel.type || "Vessel"} • IMO: {vessel.imo_number || vessel.imoNumber || "N/A"}
                      </p>
                      {vessel.eta && (
                        <p className="text-xs text-muted-foreground">
                          {vessel.status === "docked" ? "Arrived" : "ETA"}: {new Date(vessel.eta).toLocaleString()}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        Manifest: {vesselManifest ? "✓ Submitted" : "⚠ Pending upload"}
                      </p>
                      {vesselWorkflow && (
                        <div className="flex items-center gap-1 mt-1">
                          <Workflow className="h-3 w-3 text-primary" />
                          <span className="text-xs text-muted-foreground">
                            Clearance: {vesselWorkflow.status || "pending"}
                          </span>
                        </div>
                      )}
                    </div>
                    <Button variant="ghost" size="sm" onClick={(e) => {
                      e.stopPropagation()
                      onNavigate("vessels")
                    }}>
                      Manage
                    </Button>
                  </div>
                )
              })
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Ship className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No vessels registered yet</p>
                <p className="text-sm">Submit your first vessel arrival to get started</p>
              </div>
            )}
          </div>
          {vesselsData.length > 0 && (
            <Button variant="outline" className="w-full mt-4" onClick={() => onNavigate("vessels")}>
              View All Vessels
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Vessel Workflow Status */}
      {workflows.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Workflow className="h-5 w-5" />
              Vessel Clearance Workflows
            </CardTitle>
            <CardDescription>Automated clearance processes for your vessels</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {workflows.map((workflow) => {
                const vessel = myVessels.find((v) => v.id === workflow.entityId)
                return (
                  <div key={workflow.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <p className="font-medium text-sm">{vessel?.name || `Vessel ${workflow.entityId}`}</p>
                      <p className="text-xs text-muted-foreground">Clearance workflow</p>
                    </div>
                    <Badge variant={workflow.status === "completed" ? "default" : "secondary"}>
                      {workflow.status}
                    </Badge>
                  </div>
                )
              })}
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
    </div>
  )
}
