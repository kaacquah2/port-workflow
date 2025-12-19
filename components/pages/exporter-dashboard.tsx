"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Upload, PackageCheck, TrendingUp, FileText, Ship, Workflow, Badge as BadgeIcon, CheckCircle2 } from "lucide-react"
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

interface ExporterDashboardProps {
  user: User
  onNavigate: (page: string) => void
}

export function ExporterDashboard({ user, onNavigate }: ExporterDashboardProps) {
  const [workflows, setWorkflows] = useState<any[]>([])
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    // Fetch workflows related to exports
    fetch('/api/workflows')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          const exportWorkflows = data.data.filter((w: any) => w.type === "customs_clearance")
          setWorkflows(exportWorkflows)
        }
      })
      .catch(err => console.error('Failed to fetch workflows:', err))
  }, [])

  const myExports = [
    {
      id: "E001",
      description: "Cocoa Beans - Premium Grade",
      destination: "Rotterdam, Netherlands",
      status: "ready_for_shipment",
      declarationDate: "2024-01-12",
      estimatedShipment: "2024-01-20",
    },
    {
      id: "E002",
      description: "Raw Cashew Nuts",
      destination: "Mumbai, India",
      status: "inspection_pending",
      declarationDate: "2024-01-14",
    },
  ]

  const [myExportsData, setMyExportsData] = useState<any[]>([])
  const [documents, setDocuments] = useState<any[]>([])

  useEffect(() => {
    // Fetch user's export cargo
    fetch('/api/cargo')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          // Filter for export cargo (in real app, filter by type and user.organizationId)
          const exportCargo = data.data.filter((c: any) => c.type === "export" || c.destination)
          setMyExportsData(exportCargo || [])
        }
      })
      .catch(err => console.error('Failed to fetch exports:', err))

    // Fetch documents
    fetch('/api/documents')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setDocuments(data.data || [])
        }
      })
      .catch(err => console.error('Failed to fetch documents:', err))
  }, [])

  const pendingExports = myExportsData.filter((e: any) => !["cleared", "shipped"].includes(e.status))
  const readyToShip = myExportsData.filter((e: any) => e.status === "ready_for_shipment" || e.status === "cleared")

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Exporter Dashboard</h1>
        <p className="text-muted-foreground mt-1">Manage export declarations, track shipments, and handle export documentation</p>
        <Badge variant="outline" className="mt-2">Export Agent - {user.name}</Badge>
      </div>

      <GhanaComplianceMapping dashboardType="exporter" />

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => onNavigate("cargo")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Export Readiness</CardTitle>
            <PackageCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingExports.length}</div>
            <p className="text-xs text-muted-foreground mt-1">ICUMS-driven progress</p>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => onNavigate("cargo")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Customs Approval</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{myExportsData.filter((e: any) => e.status === "pending_inspection" || e.status === "inspection_pending").length}</div>
            <p className="text-xs text-muted-foreground mt-1">ICUMS</p>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => onNavigate("cargo")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Shipping Booking</CardTitle>
            <Ship className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{readyToShip.length}</div>
            <p className="text-xs text-muted-foreground mt-1">Vessel assigned</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">This Month</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{myExportsData.length}</div>
            <p className="text-xs text-muted-foreground mt-1">Total exports</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Submit export declarations and manage shipments</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Dialog open={isExportDialogOpen} onOpenChange={setIsExportDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Upload className="h-4 w-4 mr-2" />
                ➕ New Export Declaration
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Submit Export Declaration</DialogTitle>
                <DialogDescription>Enter export cargo details for customs clearance</DialogDescription>
              </DialogHeader>
              <form
                onSubmit={async (e) => {
                  e.preventDefault()
                  const formData = new FormData(e.currentTarget)
                  try {
                    const response = await fetch("/api/cargo", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        vesselId: formData.get("vesselId") as string,
                        description: formData.get("description") as string,
                        type: "export",
                        weight: parseFloat(formData.get("weight") as string),
                        containerCount: formData.get("containerCount")
                          ? parseInt(formData.get("containerCount") as string)
                          : 0,
                        shipper: formData.get("shipper") as string,
                        consignee: formData.get("consignee") as string,
                        destination: formData.get("destination") as string,
                        status: "pending_inspection",
                      }),
                    })
                    const result = await response.json()
                    if (result.success) {
                      toast({
                        title: "Export Declaration Submitted",
                        description: "Your export declaration has been submitted successfully.",
                      })
                      setIsExportDialogOpen(false)
                      // Refresh page data
                      window.location.reload()
                    } else {
                      toast({
                        title: "Submission Failed",
                        description: result.error || "Failed to submit export declaration. Please try again.",
                        variant: "destructive",
                      })
                    }
                  } catch (error) {
                    toast({
                      title: "Error",
                      description: "An error occurred while submitting the declaration.",
                      variant: "destructive",
                    })
                  }
                }}
                className="space-y-4"
              >
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="export-vesselId">Vessel ID</Label>
                    <Input id="export-vesselId" name="vesselId" required placeholder="V001" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="export-destination">Destination Port</Label>
                    <Input
                      id="export-destination"
                      name="destination"
                      required
                      placeholder="Rotterdam, Netherlands"
                    />
                  </div>
                  <div className="space-y-2 col-span-2">
                    <Label htmlFor="export-description">Cargo Description</Label>
                    <Input
                      id="export-description"
                      name="description"
                      required
                      placeholder="e.g., Cocoa Beans - Premium Grade"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="export-weight">Weight (kg)</Label>
                    <Input id="export-weight" name="weight" type="number" required placeholder="10000" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="export-containerCount">Container Count (if applicable)</Label>
                    <Input
                      id="export-containerCount"
                      name="containerCount"
                      type="number"
                      placeholder="20"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="export-shipper">Shipper/Exporter</Label>
                    <Input id="export-shipper" name="shipper" required placeholder="Your Company Name" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="export-consignee">Consignee</Label>
                    <Input id="export-consignee" name="consignee" required placeholder="Buyer Company Name" />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsExportDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Submit Declaration</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
          <Button variant="outline" onClick={() => onNavigate("documents")}>
            <FileText className="h-4 w-4 mr-2" />
            📄 Upload Permit
          </Button>
          <Button variant="outline" onClick={() => onNavigate("vessels")}>
            <Ship className="h-4 w-4 mr-2" />
            🚢 Book Vessel
          </Button>
          <Button variant="outline" onClick={() => onNavigate("customs")}>
            <CheckCircle2 className="h-4 w-4 mr-2" />
            ✔️ Request Customs Approval
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Export Shipments</CardTitle>
          <CardDescription>Track your export declarations and shipment status - ICUMS Export Ref, Destination, Vessel, Customs Status, ETD</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {myExportsData.length > 0 ? (
              myExportsData.map((exp: any) => {
                const exportWorkflow = workflows.find((w) => w.entityId === exp.id)
                return (
                  <div
                    key={exp.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                    onClick={() => onNavigate("cargo")}
                  >
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium">ICUMS Export Ref: {exp.icums_ref || exp.id || "Pending"}</p>
                        <Badge variant={exp.status === "ready_for_shipment" || exp.status === "cleared" ? "default" : "secondary"}>
                          {exp.status?.replace(/_/g, " ") || "pending"}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{exp.description || "Export cargo"}</p>
                      <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                        <p>Destination: {exp.destination || "N/A"}</p>
                        <p>Vessel: {exp.vessel_name || "N/A"}</p>
                        <p>Customs Status: <span className="font-medium">{exp.customs_status || "Pending"} (ICUMS)</span></p>
                        <p>ETD: {exp.etd ? new Date(exp.etd).toLocaleDateString() : "N/A"}</p>
                      </div>
                      {exportWorkflow && (
                        <div className="flex items-center gap-1 mt-1">
                          <Workflow className="h-3 w-3 text-primary" />
                          <span className="text-xs text-muted-foreground">
                            Customs workflow: {exportWorkflow.status || "active"}
                          </span>
                        </div>
                      )}
                    </div>
                    <Button variant="ghost" size="sm" onClick={(e) => {
                      e.stopPropagation()
                      onNavigate("cargo")
                    }}>
                      View Details
                    </Button>
                  </div>
                )
              })
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <PackageCheck className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No export shipments yet</p>
                <p className="text-sm">Submit your first export declaration to get started</p>
              </div>
            )}
          </div>
          {myExportsData.length > 0 && (
            <Button variant="outline" className="w-full mt-4" onClick={() => onNavigate("cargo")}>
              View All Exports
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Workflow Status */}
      {workflows.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Workflow className="h-5 w-5" />
              Export Workflows
            </CardTitle>
            <CardDescription>Automated customs clearance processes</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {workflows.slice(0, 3).map((workflow) => (
                <div key={workflow.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium text-sm">Customs Clearance</p>
                    <p className="text-xs text-muted-foreground">Entity: {workflow.entityId}</p>
                  </div>
                  <Badge variant={workflow.status === "completed" ? "default" : "secondary"}>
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
    </div>
  )
}
