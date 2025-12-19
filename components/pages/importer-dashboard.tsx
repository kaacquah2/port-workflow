"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Upload, Package, Clock, CheckCircle2, AlertCircle, FileText, Workflow, DollarSign, TrendingUp, Ship } from "lucide-react"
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
import { useToast } from "@/hooks/use-toast"

interface ImporterDashboardProps {
  user: User
  onNavigate: (page: string) => void
}

export function ImporterDashboard({ user, onNavigate }: ImporterDashboardProps) {
  const [workflows, setWorkflows] = useState<any[]>([])
  const { toast } = useToast()

  useEffect(() => {
    // Fetch workflows related to user's cargo
    fetch('/api/workflows')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          const allWorkflows = data.data || []
          const myCargoIds = ["C001", "C004"] // In real app, fetch user's cargo IDs
          const relevantWorkflows = allWorkflows.filter(
            (w: any) => w.type === "cargo_inspection" && myCargoIds.includes(w.entityId)
          )
          setWorkflows(relevantWorkflows)
        }
      })
      .catch(err => console.error('Failed to fetch workflows:', err))
  }, [])

  // Mock data for importer
  const myCargo = [
    {
      id: "C001",
      description: "Electronics & Machinery",
      status: "pending_bank_verification",
      submittedDate: "2024-01-10",
      estimatedClearance: "2024-01-18",
    },
    {
      id: "C004",
      description: "Textile Materials",
      status: "cleared",
      submittedDate: "2024-01-05",
      clearedDate: "2024-01-12",
    },
  ]

  const [myCargoData, setMyCargoData] = useState<any[]>([])
  const [documents, setDocuments] = useState<any[]>([])
  const [payments, setPayments] = useState<any[]>([])

  useEffect(() => {
    // Fetch user's cargo
    fetch('/api/cargo')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          // Filter cargo for this importer (in real app, filter by user.organizationId)
          setMyCargoData(data.data || [])
        }
      })
      .catch(err => console.error('Failed to fetch cargo:', err))

    // Fetch documents
    fetch('/api/documents')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setDocuments(data.data || [])
        }
      })
      .catch(err => console.error('Failed to fetch documents:', err))

    // Fetch payments
    fetch('/api/payments')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setPayments(data.data || [])
        }
      })
      .catch(err => console.error('Failed to fetch payments:', err))
  }, [])

  const pendingPayments = payments.filter((p: any) => p.status === "pending")
  const pendingDocuments = documents.filter((d: any) => d.status === "pending_verification")
  const activeShipments = myCargoData.filter((c: any) => !["cleared", "rejected"].includes(c.status))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Importer Dashboard</h1>
        <p className="text-muted-foreground mt-1">Manage your cargo imports, track clearance status, and handle documentation</p>
        <Badge variant="outline" className="mt-2">Import Agent - {user.name}</Badge>
      </div>

      <GhanaComplianceMapping dashboardType="importer" />

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => onNavigate("cargo")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Imports</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeShipments.length}</div>
            <p className="text-xs text-muted-foreground mt-1">ICUMS-linked</p>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => onNavigate("cargo")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Awaiting Customs</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{myCargoData.filter((c: any) => c.status === "pending_inspection" || c.status === "pending_bank_verification").length}</div>
            <p className="text-xs text-muted-foreground mt-1">ICUMS status = Pending</p>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => onNavigate("payments")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Awaiting Payment</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingPayments.length}</div>
            <p className="text-xs text-muted-foreground mt-1">Bank → ICUMS</p>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => onNavigate("cargo")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Ready for Pickup</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{myCargoData.filter((c: any) => c.status === "cleared" || c.status === "released").length}</div>
            <p className="text-xs text-muted-foreground mt-1">GPHA release granted</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common tasks for cargo import management</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Dialog>
            <DialogTrigger asChild>
              <Button>
                <Upload className="h-4 w-4 mr-2" />
                ➕ New Import (ICUMS Draft)
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Quick Cargo Submission</DialogTitle>
                <DialogDescription>Submit cargo directly from dashboard</DialogDescription>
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
                        type: formData.get("type") as string,
                        weight: parseFloat(formData.get("weight") as string),
                        shipper: formData.get("shipper") as string,
                        consignee: formData.get("consignee") as string,
                        status: "pending_inspection",
                      }),
                    })
                    const result = await response.json()
                    if (result.success) {
                      toast({
                        title: "Cargo Submitted",
                        description: "Your cargo has been submitted successfully and is pending inspection.",
                      })
                      window.location.reload()
                    } else {
                      toast({
                        title: "Submission Failed",
                        description: result.error || "Failed to submit cargo. Please try again.",
                        variant: "destructive",
                      })
                    }
                  } catch (error) {
                    toast({
                      title: "Error",
                      description: "An error occurred while submitting cargo.",
                      variant: "destructive",
                    })
                  }
                }}
                className="space-y-4"
              >
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="quick-vesselId">Vessel ID</Label>
                    <Input id="quick-vesselId" name="vesselId" required placeholder="V001" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="quick-type">Type</Label>
                    <Select name="type" required>
                      <SelectTrigger id="quick-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="container">Container</SelectItem>
                        <SelectItem value="bulk">Bulk</SelectItem>
                        <SelectItem value="general">General</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 col-span-2">
                    <Label htmlFor="quick-description">Description</Label>
                    <Input id="quick-description" name="description" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="quick-weight">Weight (kg)</Label>
                    <Input id="quick-weight" name="weight" type="number" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="quick-shipper">Shipper</Label>
                    <Input id="quick-shipper" name="shipper" required />
                  </div>
                  <div className="space-y-2 col-span-2">
                    <Label htmlFor="quick-consignee">Consignee</Label>
                    <Input id="quick-consignee" name="consignee" required />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="submit">Submit</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
          <Button variant="outline" onClick={() => onNavigate("documents")}>
            <FileText className="h-4 w-4 mr-2" />
            📤 Upload Missing ICUMS Document
          </Button>
          <Button variant="outline" onClick={() => onNavigate("payments")}>
            <DollarSign className="h-4 w-4 mr-2" />
            💰 Pay Duties
          </Button>
          <Button variant="outline" onClick={() => onNavigate("cargo")}>
            <Ship className="h-4 w-4 mr-2" />
            🚚 Request GPHA Release
          </Button>
        </CardContent>
      </Card>

      {/* Payment Status */}
      {pendingPayments.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-destructive" />
              Pending Payments
            </CardTitle>
            <CardDescription>Payments requiring your attention</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pendingPayments.slice(0, 3).map((payment: any) => (
                <div key={payment.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">Payment for {payment.referenceId}</p>
                    <p className="text-sm text-muted-foreground">
                      Amount: GH₵ {payment.amount?.toLocaleString()} • {payment.type}
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => onNavigate("payments")}>
                    Pay Now
                  </Button>
                </div>
              ))}
            </div>
            <Button variant="outline" className="w-full mt-4" onClick={() => onNavigate("payments")}>
              View All Payments
            </Button>
          </CardContent>
        </Card>
      )}

      {/* My Cargo Shipments */}
      <Card>
        <CardHeader>
          <CardTitle>Shipment List</CardTitle>
          <CardDescription>Track status of your import cargo and clearance progress (ICUMS-driven)</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {myCargoData.length > 0 ? (
              myCargoData.map((cargo: any) => {
                const cargoWorkflow = workflows.find((w) => w.entityId === cargo.id)
                return (
                  <div
                    key={cargo.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                    onClick={() => onNavigate("cargo")}
                  >
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium">Shipment ID: {cargo.id || cargo.vessel_id}</p>
                        <Badge variant="outline" className="text-xs">ICUMS Ref: {cargo.icums_ref || "Pending"}</Badge>
                        <Badge
                          variant={
                            cargo.status === "cleared"
                              ? "default"
                              : cargo.status === "pending_bank_verification" || cargo.status === "pending_inspection"
                                ? "secondary"
                                : "outline"
                          }
                        >
                          {cargo.status?.replace(/_/g, " ") || "pending"}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{cargo.description || "Cargo shipment"}</p>
                      <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                        <p>Vessel: {cargo.vessel_name || "N/A"} (GPHA)</p>
                        <p>ETA: {cargo.eta ? new Date(cargo.eta).toLocaleDateString() : "N/A"}</p>
                        <p>Customs Status: <span className="font-medium">{cargo.customs_status || "Pending"} (ICUMS)</span></p>
                        <p>Payment Status: <span className="font-medium">{cargo.payment_status || "Pending"} (Bank/ICUMS)</span></p>
                      </div>
                      {cargoWorkflow && (
                        <div className="flex items-center gap-1 mt-1">
                          <Workflow className="h-3 w-3 text-primary" />
                          <span className="text-xs text-muted-foreground">
                            Workflow: {cargoWorkflow.status || "pending"}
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
                <Package className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No cargo shipments yet</p>
                <p className="text-sm">Submit your first cargo shipment to get started</p>
              </div>
            )}
          </div>
          {myCargoData.length > 0 && (
            <Button variant="outline" className="w-full mt-4" onClick={() => onNavigate("cargo")}>
              View All Shipments
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Clearance Tracker (ICUMS-Driven Stepper) */}
      {myCargoData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Workflow className="h-5 w-5 text-primary" />
              Clearance Tracker (ICUMS-Driven)
            </CardTitle>
            <CardDescription>Track your import clearance progress through Ghana's customs system</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {myCargoData.slice(0, 2).map((cargo: any) => (
                <div key={cargo.id} className="border rounded-lg p-4">
                  <p className="font-medium mb-3">Shipment: {cargo.id}</p>
                  <div className="flex items-center gap-2 overflow-x-auto pb-2">
                    <div className={`flex flex-col items-center min-w-[120px] ${cargo.manifest_submitted ? 'text-primary' : 'text-muted-foreground'}`}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${cargo.manifest_submitted ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                        {cargo.manifest_submitted ? <CheckCircle2 className="h-4 w-4" /> : '1'}
                      </div>
                      <p className="text-xs mt-1 text-center">Manifest Submitted</p>
                      <p className="text-xs text-muted-foreground">Shipping Line</p>
                    </div>
                    <div className="flex-1 h-0.5 bg-muted min-w-[40px]" />
                    <div className={`flex flex-col items-center min-w-[120px] ${cargo.customs_declaration ? 'text-primary' : 'text-muted-foreground'}`}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${cargo.customs_declaration ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                        {cargo.customs_declaration ? <CheckCircle2 className="h-4 w-4" /> : '2'}
                      </div>
                      <p className="text-xs mt-1 text-center">Customs Declaration</p>
                      <p className="text-xs text-muted-foreground">ICUMS</p>
                    </div>
                    <div className="flex-1 h-0.5 bg-muted min-w-[40px]" />
                    <div className={`flex flex-col items-center min-w-[120px] ${cargo.payment_confirmed ? 'text-primary' : 'text-muted-foreground'}`}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${cargo.payment_confirmed ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                        {cargo.payment_confirmed ? <CheckCircle2 className="h-4 w-4" /> : '3'}
                      </div>
                      <p className="text-xs mt-1 text-center">Duty Payment</p>
                      <p className="text-xs text-muted-foreground">Bank → ICUMS</p>
                    </div>
                    <div className="flex-1 h-0.5 bg-muted min-w-[40px]" />
                    <div className={`flex flex-col items-center min-w-[120px] ${cargo.customs_inspection ? 'text-primary' : 'text-muted-foreground'}`}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${cargo.customs_inspection ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                        {cargo.customs_inspection ? <CheckCircle2 className="h-4 w-4" /> : '4'}
                      </div>
                      <p className="text-xs mt-1 text-center">Customs Inspection</p>
                      <p className="text-xs text-muted-foreground">GRA</p>
                    </div>
                    <div className="flex-1 h-0.5 bg-muted min-w-[40px]" />
                    <div className={`flex flex-col items-center min-w-[120px] ${cargo.port_release ? 'text-primary' : 'text-muted-foreground'}`}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${cargo.port_release ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                        {cargo.port_release ? <CheckCircle2 className="h-4 w-4" /> : '5'}
                      </div>
                      <p className="text-xs mt-1 text-center">Port Release</p>
                      <p className="text-xs text-muted-foreground">GPHA</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Document Center */}
      {pendingDocuments.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              Document Center
            </CardTitle>
            <CardDescription>Documents synced to ICUMS - Commercial Invoice, Bill of Lading, Packing List, Insurance Certificate</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pendingDocuments.slice(0, 5).map((doc: any) => (
                <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">{doc.name || doc.type}</p>
                    <p className="text-sm text-muted-foreground">
                      Status: {doc.status?.replace(/_/g, " ")} • Related to: {doc.reference_id}
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => onNavigate("documents")}>
                    Upload/View
                  </Button>
                </div>
              ))}
            </div>
            <Button variant="outline" className="w-full mt-4" onClick={() => onNavigate("documents")}>
              Manage All Documents
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Workflow Status */}
      {workflows.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Workflow className="h-5 w-5" />
              Active Workflows
            </CardTitle>
            <CardDescription>Automated processes for your cargo</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {workflows.map((workflow) => (
                <div key={workflow.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium text-sm">Cargo Inspection Workflow</p>
                    <p className="text-xs text-muted-foreground">Cargo ID: {workflow.entityId}</p>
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
