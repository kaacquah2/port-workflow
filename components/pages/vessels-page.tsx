"use client"

import type React from "react"

import { useState } from "react"
import type { User, Vessel } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Ship, Plus, Search, FileCheck, MapPin, FileText, Download, Edit, Upload, History } from "lucide-react"
import { rolePermissions } from "@/lib/role-config"
import { useToast } from "@/hooks/use-toast"
import { useEffect } from "react"
import { VesselForm } from "@/components/forms/vessel-form"
import { BulkImportForm } from "@/components/forms/bulk-import-form"
import { FormHistory } from "@/components/forms/form-history"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { getTemplates } from "@/lib/form-templates"
import type { VesselFormData } from "@/lib/validations/form-schemas"

interface VesselsPageProps {
  user: User
}

export function VesselsPage({ user }: VesselsPageProps) {
  const [vessels, setVessels] = useState<Vessel[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false)
  const [isHistoryDialogOpen, setIsHistoryDialogOpen] = useState(false)
  const [editingVessel, setEditingVessel] = useState<Vessel | null>(null)
  const [selectedVesselForHistory, setSelectedVesselForHistory] = useState<string | null>(null)
  const [selectedTemplate, setSelectedTemplate] = useState<string>("none")
  const permissions = rolePermissions[user.role]
  const { toast } = useToast()
  const templates = getTemplates("vessel")

  const fetchVessels = () => {
    fetch('/api/vessels')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setVessels(data.data || [])
        }
      })
      .catch(err => console.error('Failed to fetch vessels:', err))
  }

  useEffect(() => {
    fetchVessels()
  }, [])

  const filteredVessels = vessels.filter(
    (v) => v.name.toLowerCase().includes(searchTerm.toLowerCase()) || v.imoNumber.includes(searchTerm),
  )

  const handleSubmitVessel = async (data: VesselFormData) => {
    try {
      const response = await fetch("/api/vessels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })

      const result = await response.json()
      if (result.success) {
        toast({
          title: "Vessel Registered",
          description: `Vessel ${data.name} has been registered successfully.`,
        })
        fetchVessels()
        setIsDialogOpen(false)
      } else {
        throw new Error(result.error || "Failed to register vessel")
      }
    } catch (error: any) {
      toast({
        title: "Registration Failed",
        description: error.message || "Failed to register vessel. Please try again.",
        variant: "destructive",
      })
      throw error
    }
  }

  const handleUpdateVessel = async (data: VesselFormData) => {
    if (!editingVessel) return

    try {
      const response = await fetch(`/api/vessels?id=${editingVessel.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })

      const result = await response.json()
      if (result.success) {
        toast({
          title: "Vessel Updated",
          description: `Vessel ${data.name} has been updated successfully.`,
        })
        fetchVessels()
        setIsEditDialogOpen(false)
        setEditingVessel(null)
      } else {
        throw new Error(result.error || "Failed to update vessel")
      }
    } catch (error: any) {
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update vessel. Please try again.",
        variant: "destructive",
      })
      throw error
    }
  }

  const handleBulkImport = async (data: any[]) => {
    try {
      const results = await Promise.all(
        data.map((item) =>
          fetch("/api/vessels", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(item),
          }).then((res) => res.json())
        )
      )

      const successCount = results.filter((r) => r.success).length
      toast({
        title: "Bulk Import Complete",
        description: `Successfully imported ${successCount} of ${data.length} vessels.`,
      })
      fetchVessels()
      setIsImportDialogOpen(false)
    } catch (error: any) {
      toast({
        title: "Import Failed",
        description: error.message || "Failed to import vessels.",
        variant: "destructive",
      })
    }
  }

  const handleEdit = (vessel: Vessel) => {
    setEditingVessel(vessel)
    setIsEditDialogOpen(true)
  }

  const handleViewHistory = (vesselId: string) => {
    setSelectedVesselForHistory(vesselId)
    setIsHistoryDialogOpen(true)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold">Vessel Management</h2>
          <p className="text-muted-foreground mt-1">Track and manage vessel arrivals</p>
        </div>
        <div className="flex gap-2">
          {permissions.canCreateVessel && (
            <>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Register Vessel
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Register New Vessel</DialogTitle>
                    <DialogDescription>Enter vessel details for port arrival registration</DialogDescription>
                  </DialogHeader>
                  {templates.length > 0 && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Use Template (Optional)</label>
                      <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a template..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">None - Manual Entry</SelectItem>
                          {templates.map((template) => (
                            <SelectItem key={template.id} value={template.id}>
                              {template.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  <VesselForm
                    onSubmit={handleSubmitVessel}
                    onCancel={() => setIsDialogOpen(false)}
                    enableDraft={true}
                  />
                </DialogContent>
              </Dialog>
              <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline">
                    <Upload className="h-4 w-4 mr-2" />
                    Bulk Import
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                  <BulkImportForm
                    entityType="vessel"
                    onImport={handleBulkImport}
                    onCancel={() => setIsImportDialogOpen(false)}
                  />
                </DialogContent>
              </Dialog>
            </>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common vessel management tasks</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {permissions.canCreateVessel && (
            <Button onClick={() => setIsDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Register Vessel
            </Button>
          )}
          {permissions.canApproveVessel && (
            <Button variant="outline">
              <FileCheck className="h-4 w-4 mr-2" />
              Approve Vessel
            </Button>
          )}
          {(permissions.canCreateVessel || permissions.canApproveVessel) && (
            <Button variant="outline">
              <MapPin className="h-4 w-4 mr-2" />
              Assign Berth
            </Button>
          )}
          {permissions.canUploadManifest && (
            <Button variant="outline">
              <FileText className="h-4 w-4 mr-2" />
              Generate Manifest
            </Button>
          )}
          {(permissions.canExportAnalytics || permissions.canViewReports) && (
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Export List
            </Button>
          )}
        </CardContent>
      </Card>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search vessels by name or IMO number..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-9"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredVessels.length === 0 ? (
          <div className="col-span-full">
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Ship className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No vessels found</p>
              </CardContent>
            </Card>
          </div>
        ) : (
          filteredVessels.map((vessel) => (
          <Card key={vessel.id} className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <div className="bg-primary/10 p-2 rounded">
                    <Ship className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">{vessel.name}</CardTitle>
                    <p className="text-sm text-muted-foreground">IMO: {vessel.imoNumber}</p>
                  </div>
                </div>
                <Badge
                  variant={
                    vessel.status === "docked" ? "default" : vessel.status === "cleared" ? "secondary" : "outline"
                  }
                >
                  {vessel.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-muted-foreground">Type:</span>
                  <p className="font-medium">{vessel.type}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Flag:</span>
                  <p className="font-medium">{vessel.flag}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Arrival:</span>
                  <p className="font-medium">{new Date(vessel.arrivalDate).toLocaleDateString()}</p>
                </div>
                {vessel.berthNumber && (
                  <div>
                    <span className="text-muted-foreground">Berth:</span>
                    <p className="font-medium">{vessel.berthNumber}</p>
                  </div>
                )}
              </div>
              <div className="flex gap-2 mt-4">
                {permissions.canCreateVessel && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEdit(vessel)}
                    className="flex-1"
                  >
                    <Edit className="h-3 w-3 mr-1" />
                    Edit
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleViewHistory(vessel.id)}
                >
                  <History className="h-3 w-3 mr-1" />
                  History
                </Button>
                {permissions.canManageWorkflows && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      await fetch("/api/workflows", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          type: "vessel_clearance",
                          entityId: vessel.id,
                          triggeredBy: user.id,
                          entityData: vessel,
                        }),
                      })
                      toast({
                        title: "Workflow Triggered",
                        description: "Vessel clearance workflow has been triggered manually.",
                      })
                    }}
                  >
                    <FileText className="h-3 w-3 mr-1" />
                    Trigger
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
          ))
        )}
      </div>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Vessel</DialogTitle>
            <DialogDescription>Update vessel details</DialogDescription>
          </DialogHeader>
          {editingVessel && (
            <VesselForm
              initialData={{
                name: editingVessel.name,
                imoNumber: editingVessel.imoNumber,
                flag: editingVessel.flag,
                type: editingVessel.type as any,
                arrivalDate: editingVessel.arrivalDate,
                eta: editingVessel.eta || "",
              }}
              onSubmit={handleUpdateVessel}
              onCancel={() => {
                setIsEditDialogOpen(false)
                setEditingVessel(null)
              }}
              isEditing={true}
              enableDraft={false}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* History Dialog */}
      <Dialog open={isHistoryDialogOpen} onOpenChange={setIsHistoryDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Vessel History</DialogTitle>
            <DialogDescription>View change history for this vessel</DialogDescription>
          </DialogHeader>
          {selectedVesselForHistory && (
            <FormHistory entityId={selectedVesselForHistory} formType="vessel" />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
