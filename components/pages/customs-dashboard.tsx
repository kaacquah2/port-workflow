"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { FileCheck, AlertTriangle, CheckCircle2, Clock, TrendingUp, CheckCircle, BarChart3, Download, Eye, Workflow } from "lucide-react"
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

interface CustomsDashboardProps {
  user: User
  onNavigate: (page: string) => void
}

export function CustomsDashboard({ user, onNavigate }: CustomsDashboardProps) {
  const [workflows, setWorkflows] = useState<any[]>([])
  const [isDeclarationDialogOpen, setIsDeclarationDialogOpen] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    // Fetch customs clearance workflows
    fetch('/api/workflows')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          const customsWorkflows = data.data.filter((w: any) => w.type === "customs_clearance")
          setWorkflows(customsWorkflows)
        }
      })
      .catch(err => console.error('Failed to fetch workflows:', err))
  }, [])

  const customsQueue = [
    {
      id: "CE001",
      cargoId: "C001",
      declarationNumber: "IMP-2024-001234",
      importer: "West African Imports Ltd",
      riskLevel: "medium",
      status: "under_review",
      hsCode: "8471.30",
      dutyAmount: 45000,
    },
    {
      id: "CE003",
      cargoId: "C003",
      declarationNumber: "IMP-2024-001456",
      importer: "Ghana Steel Works",
      riskLevel: "high",
      status: "inspection_required",
      hsCode: "2601.11",
      dutyAmount: 68000,
    },
  ]

  const [customsData, setCustomsData] = useState<any[]>([])
  const [cargo, setCargo] = useState<any[]>([])

  useEffect(() => {
    // Fetch customs declarations
    fetch('/api/customs')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setCustomsData(data.data || [])
        }
      })
      .catch(err => console.error('Failed to fetch customs data:', err))

    // Fetch cargo for inspection
    fetch('/api/cargo')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setCargo(data.data || [])
        }
      })
      .catch(err => console.error('Failed to fetch cargo:', err))
  }, [])

  const underReview = customsData.filter((c: any) => c.status === "under_review")
  const highRiskItems = customsData.filter((c: any) => c.risk_level === "high" || c.riskLevel === "high")
  const totalDuties = customsData.filter((c: any) => c.status === "cleared").reduce((sum: number, c: any) => sum + (c.duty_amount || c.dutyAmount || 0), 0)
  const clearedToday = customsData.filter((c: any) => {
    const today = new Date().toDateString()
    const clearedDate = c.cleared_at ? new Date(c.cleared_at).toDateString() : null
    return c.status === "cleared" && clearedDate === today
  }).length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Customs Officer Dashboard</h1>
        <p className="text-muted-foreground mt-1">Review customs declarations, assess risks, and authorize clearances</p>
        <Badge variant="outline" className="mt-2">Customs Officer - GRA – Customs Division - {user.name}</Badge>
      </div>

      <GhanaComplianceMapping dashboardType="customs" />

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => onNavigate("customs")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Inspection Queue</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{underReview.length}</div>
            <p className="text-xs text-muted-foreground mt-1">ICUMS Ref, Risk Score, Cargo Type, Declared Value</p>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => onNavigate("customs")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">High Risk Items</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{highRiskItems.length}</div>
            <p className="text-xs text-muted-foreground mt-1">Require inspection</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Cleared Today</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{clearedToday}</div>
            <p className="text-xs text-muted-foreground mt-1">Authorized today</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Duties Collected</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">GH₵ {(totalDuties / 1000).toFixed(0)}K</div>
            <p className="text-xs text-muted-foreground mt-1">Total collected</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common tasks for customs clearance</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Dialog open={isDeclarationDialogOpen} onOpenChange={setIsDeclarationDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <FileCheck className="h-4 w-4 mr-2" />
                📄 View Declaration
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Submit Customs Declaration</DialogTitle>
                <DialogDescription>Enter customs declaration details for clearance processing</DialogDescription>
              </DialogHeader>
              <form
                onSubmit={async (e) => {
                  e.preventDefault()
                  const formData = new FormData(e.currentTarget)
                  try {
                    const response = await fetch("/api/customs", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        declarationNumber: formData.get("declarationNumber") as string,
                        declarationType: formData.get("declarationType") as string,
                        hsCode: formData.get("hsCode") as string,
                        totalValue: parseFloat(formData.get("totalValue") as string),
                        currency: formData.get("currency") as string,
                        dutyAmount: parseFloat(formData.get("dutyAmount") as string),
                        taxAmount: parseFloat(formData.get("taxAmount") as string),
                        riskLevel: formData.get("riskLevel") as string,
                        inspectionRequired: formData.get("inspectionRequired") === "true",
                        cargoId: formData.get("cargoId") as string,
                        customsOfficer: user.id,
                        status: "under_review",
                      }),
                    })
                    const result = await response.json()
                    if (result.success) {
                      toast({
                        title: "Declaration Submitted",
                        description: `Customs declaration ${formData.get("declarationNumber")} has been submitted successfully.`,
                      })
                      setIsDeclarationDialogOpen(false)
                      window.location.reload()
                    } else {
                      toast({
                        title: "Submission Failed",
                        description: result.error || "Failed to submit declaration. Please try again.",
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
                    <Label htmlFor="customs-declarationNumber">Declaration Number</Label>
                    <Input id="customs-declarationNumber" name="declarationNumber" required placeholder="DEC-2024-001" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customs-declarationType">Declaration Type</Label>
                    <Select name="declarationType" required>
                      <SelectTrigger id="customs-declarationType">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="import">Import</SelectItem>
                        <SelectItem value="export">Export</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customs-cargoId">Cargo ID</Label>
                    <Input id="customs-cargoId" name="cargoId" required placeholder="C001" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customs-hsCode">HS Code</Label>
                    <Input id="customs-hsCode" name="hsCode" required placeholder="1234.56.78" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customs-totalValue">Total Value</Label>
                    <Input id="customs-totalValue" name="totalValue" type="number" step="0.01" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customs-currency">Currency</Label>
                    <Select name="currency" required>
                      <SelectTrigger id="customs-currency">
                        <SelectValue placeholder="Select currency" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="GHS">GHS (Ghana Cedis)</SelectItem>
                        <SelectItem value="USD">USD (US Dollars)</SelectItem>
                        <SelectItem value="EUR">EUR (Euros)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customs-dutyAmount">Duty Amount (GH₵)</Label>
                    <Input id="customs-dutyAmount" name="dutyAmount" type="number" step="0.01" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customs-taxAmount">Tax Amount (GH₵)</Label>
                    <Input id="customs-taxAmount" name="taxAmount" type="number" step="0.01" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customs-riskLevel">Risk Level</Label>
                    <Select name="riskLevel" required>
                      <SelectTrigger id="customs-riskLevel">
                        <SelectValue placeholder="Select risk level" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customs-inspectionRequired">Inspection Required</Label>
                    <Select name="inspectionRequired" required>
                      <SelectTrigger id="customs-inspectionRequired">
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="true">Yes</SelectItem>
                        <SelectItem value="false">No</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsDeclarationDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Submit Declaration</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
          <Button variant="outline" onClick={() => onNavigate("customs")}>
            <CheckCircle2 className="h-4 w-4 mr-2" />
            ✔️ Clear Shipment
          </Button>
          <Button variant="outline" onClick={() => onNavigate("customs")}>
            <AlertTriangle className="h-4 w-4 mr-2" />
            🚫 Place on Hold
          </Button>
          <Button variant="outline" onClick={() => onNavigate("customs")}>
            <Eye className="h-4 w-4 mr-2" />
            🔍 Request Inspection
          </Button>
          <Button variant="outline" onClick={() => onNavigate("reports")}>
            <BarChart3 className="h-4 w-4 mr-2" />
            Generate Report
          </Button>
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export Data
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Inspection Queue</CardTitle>
          <CardDescription>Review declarations, assess risks, and authorize clearances - ICUMS Ref, Risk Score, Cargo Type, Declared Value</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {customsData.length > 0 ? (
              customsData.map((entry: any) => {
                const riskLevel = entry.risk_level || entry.riskLevel || "medium"
                return (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                    onClick={() => onNavigate("customs")}
                  >
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium">ICUMS Ref: {entry.declaration_number || entry.declarationNumber || entry.id}</p>
                        <Badge variant={riskLevel === "high" ? "destructive" : riskLevel === "medium" ? "secondary" : "outline"}>
                          Risk: {riskLevel}
                        </Badge>
                        <Badge variant="outline">{entry.status?.replace(/_/g, " ") || "pending"}</Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                        <p>Cargo Type: {entry.cargo_type || "N/A"}</p>
                        <p>HS Code: {entry.hs_code || entry.hsCode || "N/A"}</p>
                        <p>Declared Value: GH₵ {(entry.total_value || entry.totalValue || 0).toLocaleString()}</p>
                        <p>Duty: GH₵ {(entry.duty_amount || entry.dutyAmount || 0).toLocaleString()}</p>
                      </div>
                      {entry.inspection_required && (
                        <p className="text-xs text-destructive">⚠ Physical inspection required</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={(e) => {
                        e.stopPropagation()
                        onNavigate("customs")
                      }}>
                        <FileCheck className="h-4 w-4 mr-1" />
                        Review
                      </Button>
                      {riskLevel === "high" && (
                        <Button size="sm" variant="outline" onClick={(e) => {
                          e.stopPropagation()
                          onNavigate("customs")
                        }}>
                          <AlertTriangle className="h-4 w-4 mr-1" />
                          Inspect
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <FileCheck className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No customs declarations in queue</p>
                <p className="text-sm">All declarations have been processed</p>
              </div>
            )}
          </div>
          {customsData.length > 0 && (
            <Button variant="outline" className="w-full mt-4" onClick={() => onNavigate("customs")}>
              View All Declarations
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Customs Workflow Status */}
      {workflows.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Workflow className="h-5 w-5" />
              Customs Clearance Workflows
            </CardTitle>
            <CardDescription>Automated clearance processing workflows</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {workflows.map((workflow) => {
                const entry = customsQueue.find((ce) => ce.id === workflow.entityId)
                return (
                  <div key={workflow.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <p className="font-medium text-sm">
                        {entry?.declarationNumber || `Entry ${workflow.entityId}`}
                      </p>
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
