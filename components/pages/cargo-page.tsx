"use client"

import { useState } from "react"
import type React from "react"
import type { User } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Package, CheckCircle, XCircle, AlertCircle, Search, Upload, FileText, Download, Filter } from "lucide-react"
import { rolePermissions } from "@/lib/role-config"
import { CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { useEffect } from "react"
import { GhanaComplianceMapping } from "@/components/ghana-compliance-mapping"

interface CargoPageProps {
  user: User
}

export function CargoPage({ user }: CargoPageProps) {
  const [cargo, setCargo] = useState<any[]>([])
  const [vessels, setVessels] = useState<any[]>([])
  const permissions = rolePermissions[user.role]
  const [isSubmitDialogOpen, setIsSubmitDialogOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const { toast } = useToast()

  useEffect(() => {
    Promise.all([
      fetch('/api/cargo').then(res => res.json()).then(data => data.success ? setCargo(data.data || []) : null),
      fetch('/api/vessels').then(res => res.json()).then(data => data.success ? setVessels(data.data || []) : null),
    ]).catch(err => console.error('Failed to fetch data:', err))
  }, [])

  const getVesselName = (vesselId: string) => {
    return vessels.find((v) => v.id === vesselId)?.name || "Unknown"
  }

  const handleInspect = async (cargoId: string) => {
    console.log("[v0] Cargo inspection initiated:", cargoId)
    try {
      const response = await fetch(`/api/cargo?id=${cargoId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "inspected" }),
      })
      const result = await response.json()
      if (result.success) {
        // Refresh cargo list
        fetch('/api/cargo')
          .then(res => res.json())
          .then(data => {
            if (data.success) {
              setCargo(data.data || [])
            }
          })
        // Trigger workflow
        await fetch("/api/workflows", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "cargo_inspection",
            entityId: cargoId,
            triggeredBy: user.id,
            entityData: result.data,
          }),
        })
      }
    } catch (error) {
      console.error("Failed to inspect cargo:", error)
    }
  }

  const handleSubmitCargo = async (e: React.FormEvent<HTMLFormElement>) => {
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
          containerCount: formData.get("containerCount") ? parseInt(formData.get("containerCount") as string) : undefined,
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
        // Refresh cargo list
        fetch('/api/cargo')
          .then(res => res.json())
          .then(data => {
            if (data.success) {
              setCargo(data.data || [])
            }
          })
        setIsSubmitDialogOpen(false)
        // Trigger workflow
        await fetch("/api/workflows", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "cargo_inspection",
            entityId: result.data.id,
            triggeredBy: user.id,
            entityData: result.data,
          }),
        })
      } else {
        toast({
          title: "Submission Failed",
          description: result.error || "Failed to submit cargo. Please try again.",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Failed to submit cargo:", error)
      toast({
        title: "Error",
        description: "An error occurred while submitting cargo.",
        variant: "destructive",
      })
    }
  }

  const filteredCargo = cargo.filter((item) => {
    const searchLower = searchTerm.toLowerCase()
    return (
      item.description.toLowerCase().includes(searchLower) ||
      item.id.toLowerCase().includes(searchLower) ||
      item.shipper.toLowerCase().includes(searchLower) ||
      item.consignee.toLowerCase().includes(searchLower)
    )
  })

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold">Cargo Management</h2>
        <p className="text-muted-foreground mt-1">Monitor and process cargo clearance</p>
      </div>

      <GhanaComplianceMapping dashboardType={user.role === "EXPORT_AGENT" ? "exporter" : "importer"} />

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common cargo management tasks</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {permissions.canSubmitCargo && (
            <Dialog open={isSubmitDialogOpen} onOpenChange={setIsSubmitDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Upload className="h-4 w-4 mr-2" />
                  Submit Cargo
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Submit New Cargo</DialogTitle>
                  <DialogDescription>Enter cargo details for clearance processing</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmitCargo} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="vesselId">Vessel</Label>
                      <Select name="vesselId" required>
                        <SelectTrigger id="vesselId">
                          <SelectValue placeholder="Select vessel" />
                        </SelectTrigger>
                        <SelectContent>
                          {vessels.map((v) => (
                            <SelectItem key={v.id} value={v.id}>
                              {v.name} ({v.id})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="type">Cargo Type</Label>
                      <Select name="type" required>
                        <SelectTrigger id="type">
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="container">Container</SelectItem>
                          <SelectItem value="bulk">Bulk</SelectItem>
                          <SelectItem value="break_bulk">Break Bulk</SelectItem>
                          <SelectItem value="liquid">Liquid</SelectItem>
                          <SelectItem value="general">General Cargo</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2 col-span-2">
                      <Label htmlFor="description">Description</Label>
                      <Input id="description" name="description" required placeholder="e.g., Electronics, Machinery" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="weight">Weight (kg)</Label>
                      <Input id="weight" name="weight" type="number" required placeholder="10000" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="containerCount">Container Count (if applicable)</Label>
                      <Input id="containerCount" name="containerCount" type="number" placeholder="20" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="shipper">Shipper</Label>
                      <Input id="shipper" name="shipper" required placeholder="Shipper Company Name" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="consignee">Consignee</Label>
                      <Input id="consignee" name="consignee" required placeholder="Consignee Company Name" />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-4">
                    <Button type="button" variant="outline" onClick={() => setIsSubmitDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit">Submit Cargo</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          )}
          {permissions.canInspectCargo && (
            <Button variant="outline">
              <CheckCircle className="h-4 w-4 mr-2" />
              Inspect Cargo
            </Button>
          )}
          <Button variant="outline">
            <FileText className="h-4 w-4 mr-2" />
            Upload Documents
          </Button>
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export List
          </Button>
        </CardContent>
      </Card>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search cargo..."
            className="pl-9"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Button variant="outline">
          <Filter className="h-4 w-4 mr-2" />
          Filter
        </Button>
      </div>

      <div className="grid gap-4">
        {filteredCargo.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Package className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No cargo found</p>
            </CardContent>
          </Card>
        ) : (
          filteredCargo.map((item) => (
          <Card key={item.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-primary/10 p-2 rounded">
                    <Package className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">{item.description}</CardTitle>
                    <p className="text-sm text-muted-foreground">
                      Vessel: {getVesselName(item.vesselId)} • {item.id}
                    </p>
                  </div>
                </div>
                <Badge
                  variant={
                    item.status === "cleared" ? "default" : item.status === "inspected" ? "secondary" : "outline"
                  }
                >
                  {item.status.replace("_", " ")}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-4">
                <div className="space-y-3">
                  <h4 className="font-semibold text-sm">Cargo Details</h4>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Type:</span>
                      <span className="font-medium capitalize">{item.type}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Weight:</span>
                      <span className="font-medium">{item.weight.toLocaleString()} kg</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Containers:</span>
                      <span className="font-medium">{item.containerCount || "Bulk"}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="font-semibold text-sm">Parties</h4>
                  <div className="space-y-1 text-sm">
                    <div>
                      <span className="text-muted-foreground">Shipper:</span>
                      <p className="font-medium">{item.shipper}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Consignee:</span>
                      <p className="font-medium">{item.consignee}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="font-semibold text-sm">Verification Status</h4>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      {item.insuranceVerified ? (
                        <CheckCircle className="h-4 w-4 text-chart-4" />
                      ) : (
                        <XCircle className="h-4 w-4 text-muted-foreground" />
                      )}
                      <span>Insurance Verified</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      {item.bankGuaranteeVerified ? (
                        <CheckCircle className="h-4 w-4 text-chart-4" />
                      ) : (
                        <XCircle className="h-4 w-4 text-muted-foreground" />
                      )}
                      <span>Bank Guarantee</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      {item.customsCleared ? (
                        <CheckCircle className="h-4 w-4 text-chart-4" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-accent" />
                      )}
                      <span>Customs Cleared</span>
                    </div>
                  </div>
                </div>
              </div>

              {permissions.canInspectCargo && item.status === "pending_inspection" && (
                <div className="mt-4 pt-4 border-t flex gap-2">
                  <Button onClick={() => handleInspect(item.id)} size="sm">
                    Complete Inspection
                  </Button>
                  <Button variant="outline" size="sm">
                    Request Documents
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      // Manual workflow trigger
                      await fetch("/api/workflows", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          type: "cargo_inspection",
                          entityId: item.id,
                          triggeredBy: user.id,
                          entityData: item,
                        }),
                      })
                      alert("Workflow triggered manually")
                    }}
                  >
                    <FileText className="h-3 w-3 mr-1" />
                    Trigger Workflow
                  </Button>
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
