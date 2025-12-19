"use client"

import type { User } from "@/lib/types"
import type React from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { FileCheck, AlertCircle, CheckCircle2, Clock, Plus } from "lucide-react"
import { useState, useEffect } from "react"
import { GhanaComplianceMapping } from "@/components/ghana-compliance-mapping"
import { rolePermissions } from "@/lib/role-config"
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

interface CustomsPageProps {
  user: User
}

export function CustomsPage({ user }: CustomsPageProps) {
  const [entries, setEntries] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [isSubmitDialogOpen, setIsSubmitDialogOpen] = useState(false)
  const permissions = rolePermissions[user.role]

  useEffect(() => {
    fetchCustomsEntries()
  }, [])

  const fetchCustomsEntries = async () => {
    const response = await fetch("/api/customs")
    const result = await response.json()
    if (result.success) {
      setEntries(result.data)
    }
    setLoading(false)
  }

  const handleSubmitDeclaration = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    
    // Use AI risk assessment if "auto" is selected or not provided
    const riskLevelInput = formData.get("riskLevel") as string
    let riskLevel = riskLevelInput
    let inspectionRequired = formData.get("inspectionRequired") === "true"
    
    // If auto or not provided, use AI assessment
    if (!riskLevelInput || riskLevelInput === "auto") {
      try {
        const riskResponse = await fetch("/api/risk-assessment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            totalValue: parseFloat(formData.get("totalValue") as string),
            currency: formData.get("currency") as string,
            hsCode: formData.get("hsCode") as string,
            declarationType: formData.get("declarationType") as string,
          }),
        })
        const riskResult = await riskResponse.json()
        if (riskResult.success) {
          riskLevel = riskResult.data.riskLevel
          inspectionRequired = riskResult.data.inspectionRequired
        }
      } catch (error) {
        console.error("Failed to assess risk:", error)
        // Fallback to manual selection
        riskLevel = riskLevelInput || "medium"
      }
    }
    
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
          riskLevel: riskLevel,
          inspectionRequired: inspectionRequired,
          customsOfficer: user.id,
          status: "under_review",
        }),
      })

      const result = await response.json()
      if (result.success) {
        setEntries([...entries, result.data])
        setIsSubmitDialogOpen(false)
        // Trigger workflow
        await fetch("/api/workflows", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "customs_clearance",
            entityId: result.data.id,
            triggeredBy: user.id,
            entityData: result.data,
          }),
        })
      }
    } catch (error) {
      console.error("Failed to submit customs declaration:", error)
      alert("Failed to submit declaration. Please try again.")
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "cleared":
        return <CheckCircle2 className="h-4 w-4 text-green-500" />
      case "approved":
        return <CheckCircle2 className="h-4 w-4 text-blue-500" />
      case "under_review":
        return <Clock className="h-4 w-4 text-yellow-500" />
      default:
        return <AlertCircle className="h-4 w-4 text-muted-foreground" />
    }
  }

  const getRiskBadge = (risk: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive"> = {
      low: "secondary",
      medium: "default",
      high: "destructive",
    }
    return <Badge variant={variants[risk]}>{risk.toUpperCase()}</Badge>
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64">Loading customs data...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold">Customs Clearance (ICUMS)</h2>
          <p className="text-muted-foreground mt-1">Integrated Customs Management System declarations</p>
        </div>
        <Dialog open={isSubmitDialogOpen} onOpenChange={setIsSubmitDialogOpen}>
          <DialogTrigger asChild>
            {permissions.canAccessCustoms && (
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Submit Declaration
              </Button>
            )}
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Submit Customs Declaration</DialogTitle>
              <DialogDescription>Enter customs declaration details for clearance processing</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmitDeclaration} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="declarationNumber">Declaration Number</Label>
                  <Input id="declarationNumber" name="declarationNumber" required placeholder="DEC-2024-001" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="declarationType">Declaration Type</Label>
                  <Select name="declarationType" required>
                    <SelectTrigger id="declarationType">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="import">Import</SelectItem>
                      <SelectItem value="export">Export</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hsCode">HS Code</Label>
                  <Input id="hsCode" name="hsCode" required placeholder="1234.56.78" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="currency">Currency</Label>
                  <Select name="currency" required>
                    <SelectTrigger id="currency">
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
                  <Label htmlFor="totalValue">Total Value</Label>
                  <Input id="totalValue" name="totalValue" type="number" step="0.01" required placeholder="0.00" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dutyAmount">Duty Amount (GHS)</Label>
                  <Input 
                    id="dutyAmount" 
                    name="dutyAmount" 
                    type="number" 
                    step="0.01" 
                    placeholder="Auto-calculated" 
                    readOnly
                    className="bg-muted"
                  />
                  <p className="text-xs text-muted-foreground">
                    💡 Duty will be auto-calculated based on HS code and value
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="taxAmount">Tax Amount (GHS)</Label>
                  <Input 
                    id="taxAmount" 
                    name="taxAmount" 
                    type="number" 
                    step="0.01" 
                    placeholder="Auto-calculated" 
                    readOnly
                    className="bg-muted"
                  />
                  <p className="text-xs text-muted-foreground">
                    💡 Tax (VAT + NHIL + GETFund) will be auto-calculated
                  </p>
                </div>
                <input type="hidden" name="autoCalculate" value="true" />
                <div className="space-y-2">
                  <Label htmlFor="riskLevel">Risk Level</Label>
                  <Select name="riskLevel" required defaultValue="auto">
                    <SelectTrigger id="riskLevel">
                      <SelectValue placeholder="Select risk level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="auto">🤖 AI Auto-Assess (Recommended)</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    AI will automatically assess risk based on value, HS code, and other factors
                  </p>
                </div>
                <div className="space-y-2 col-span-2">
                  <Label htmlFor="inspectionRequired">Inspection Required</Label>
                  <Select name="inspectionRequired" required>
                    <SelectTrigger id="inspectionRequired">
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
                <Button type="button" variant="outline" onClick={() => setIsSubmitDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Submit Declaration</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <GhanaComplianceMapping dashboardType="customs" />

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Declarations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{entries.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Under Review</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{entries.filter((e) => e.status === "under_review").length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Cleared</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{entries.filter((e) => e.status === "cleared").length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Duties</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              GH₵ {entries.reduce((sum, e) => sum + e.dutyAmount + e.taxAmount, 0).toLocaleString()}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Customs Entries */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileCheck className="h-5 w-5" />
            Customs Declarations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {entries.map((entry) => (
              <div key={entry.id} className="border rounded-lg p-4 hover:bg-muted/50 transition-colors">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-bold">{entry.declarationNumber}</span>
                      <Badge variant={entry.declarationType === "import" ? "default" : "secondary"}>
                        {entry.declarationType}
                      </Badge>
                      {getRiskBadge(entry.riskLevel)}
                    </div>
                    <p className="text-sm text-muted-foreground">HS Code: {entry.hsCode}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {getStatusIcon(entry.status)}
                    <span className="text-sm font-medium capitalize">{entry.status.replace("_", " ")}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Total Value</p>
                    <p className="font-medium">
                      {entry.currency} {entry.totalValue.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Duty Amount</p>
                    <p className="font-medium">GH₵ {entry.dutyAmount.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Tax Amount</p>
                    <p className="font-medium">GH₵ {entry.taxAmount.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Total Due</p>
                    <p className="font-bold text-primary">GH₵ {(entry.dutyAmount + entry.taxAmount).toLocaleString()}</p>
                  </div>
                </div>

                {/* Payment Action for Importers/Exporters */}
                {permissions.canSubmitCargo && 
                 entry.status === "approved" && (entry.dutyAmount > 0 || entry.taxAmount > 0) && (
                  <div className="mt-4 flex gap-2">
                    <Button
                      size="sm"
                      className="flex-1"
                      onClick={() => {
                        const totalAmount = entry.dutyAmount + entry.taxAmount
                        const params = new URLSearchParams({
                          declarationId: entry.declarationNumber,
                          amount: totalAmount.toString(),
                          referenceId: entry.declarationNumber,
                          referenceType: "customs",
                          paymentType: "customs_duty",
                        })
                        window.location.href = `/?page=payments&${params.toString()}`
                      }}
                    >
                      💰 Pay Duties & Taxes (GH₵ {(entry.dutyAmount + entry.taxAmount).toLocaleString()})
                    </Button>
                  </div>
                )}

                {/* Approval Actions for Customs Officers */}
                {permissions.canVerifyCompliance && entry.status === "under_review" && (
                  <div className="mt-4 flex gap-2">
                    <Button
                      size="sm"
                      className="flex-1"
                      onClick={async () => {
                        const response = await fetch(`/api/customs?id=${entry.id}`, {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ status: "approved" }),
                        })
                        if (response.ok) {
                          fetchCustomsEntries()
                        }
                      }}
                    >
                      Approve
                    </Button>
                    <Button size="sm" variant="outline" className="flex-1 bg-transparent">
                      Request Additional Info
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      className="flex-1"
                      onClick={async () => {
                        const response = await fetch(`/api/customs?id=${entry.id}`, {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ status: "rejected" }),
                        })
                        if (response.ok) {
                          fetchCustomsEntries()
                        }
                      }}
                    >
                      Reject
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        // Manual workflow trigger
                        await fetch("/api/workflows", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            type: "customs_clearance",
                            entityId: entry.id,
                            triggeredBy: user.id,
                            entityData: entry,
                          }),
                        })
                        alert("Workflow triggered manually")
                      }}
                    >
                      <FileCheck className="h-3 w-3 mr-1" />
                      Trigger Workflow
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
