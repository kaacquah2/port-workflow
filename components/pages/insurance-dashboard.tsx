"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CheckCircle2, XCircle, Clock, Shield, AlertTriangle, CheckCircle, BarChart3, Download, FileCheck, Workflow, Upload } from "lucide-react"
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
import { rolePermissions } from "@/lib/role-config"

interface InsuranceDashboardProps {
  user: User
  onNavigate: (page: string) => void
}

export function InsuranceDashboard({ user, onNavigate }: InsuranceDashboardProps) {
  const [workflows, setWorkflows] = useState<any[]>([])
  const [isVerificationDialogOpen, setIsVerificationDialogOpen] = useState(false)
  const { toast } = useToast()
  const permissions = rolePermissions[user.role]

  useEffect(() => {
    // Fetch insurance verification workflows
    fetch('/api/workflows')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          const insuranceWorkflows = data.data.filter((w: any) => w.type === "cargo_inspection")
          setWorkflows(insuranceWorkflows)
        }
      })
      .catch(err => console.error('Failed to fetch workflows:', err))
  }, [])

  const verificationRequests = [
    {
      id: "IV001",
      cargoId: "C003",
      policyNumber: "EIC-2024-7890",
      importer: "Ghana Steel Works",
      cargoValue: 680000,
      coverageAmount: 750000,
      riskLevel: "high",
      requestDate: "2024-01-12T14:00:00",
      status: "pending",
    },
    {
      id: "IV002",
      cargoId: "C001",
      policyNumber: "EIC-2024-6543",
      importer: "West African Imports Ltd",
      cargoValue: 450000,
      coverageAmount: 500000,
      riskLevel: "medium",
      requestDate: "2024-01-10T10:00:00",
      status: "pending",
    },
  ]

  const [cargo, setCargo] = useState<any[]>([])
  const [insuranceRequests, setInsuranceRequests] = useState<any[]>([])

  useEffect(() => {
    // Fetch cargo that needs insurance verification
    fetch('/api/cargo')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setCargo(data.data || [])
          // Filter cargo that might need insurance verification
          setInsuranceRequests(data.data.filter((c: any) => 
            c.status === "pending_inspection" || c.status === "pending_bank_verification"
          ) || [])
        }
      })
      .catch(err => console.error('Failed to fetch cargo:', err))
  }, [])

  const highRiskItems = insuranceRequests.filter((r: any) => r.risk_level === "high" || r.riskLevel === "high")
  const totalCoverage = insuranceRequests.reduce((sum: number, r: any) => sum + (r.coverage_amount || r.coverageAmount || 0), 0)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Insurance Agent Dashboard</h1>
        <p className="text-muted-foreground mt-1">Verify insurance coverage, assess risks, and manage cargo insurance policies</p>
        <Badge variant="outline" className="mt-2">Insurance Agent - {user.name}</Badge>
      </div>

      <GhanaComplianceMapping dashboardType="insurance" />

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="cursor-pointer hover:bg-muted/50 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Insurance Requests</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{insuranceRequests.length}</div>
            <p className="text-xs text-muted-foreground mt-1">ICUMS Ref, Route, Cargo Type, Risk Level</p>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:bg-muted/50 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">High Risk</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{highRiskItems.length}</div>
            <p className="text-xs text-muted-foreground mt-1">Need attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Verified Today</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{cargo.filter((c: any) => c.insurance_verified).length}</div>
            <p className="text-xs text-muted-foreground mt-1">Coverage verified</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Coverage</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">GH₵ {(totalCoverage / 1000000).toFixed(2)}M</div>
            <p className="text-xs text-muted-foreground mt-1">Active policies</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common tasks for insurance verification</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Dialog open={isVerificationDialogOpen} onOpenChange={setIsVerificationDialogOpen}>
            <DialogTrigger asChild>
              {permissions.canVerifyInsurance && (
                <Button>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  ✔️ Approve Cover
                </Button>
              )}
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Verify Insurance Coverage</DialogTitle>
                <DialogDescription>Enter insurance policy details for cargo coverage verification</DialogDescription>
              </DialogHeader>
              <form
                onSubmit={async (e) => {
                  e.preventDefault()
                  const formData = new FormData(e.currentTarget)
                  
                  if (!permissions.canVerifyInsurance) {
                    toast({
                      title: "Permission Denied",
                      description: "You do not have permission to verify insurance coverage.",
                      variant: "destructive",
                    })
                    return
                  }

                  try {
                    const response = await fetch("/api/insurance/verify", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        cargoId: formData.get("cargoId"),
                        policyNumber: formData.get("policyNumber"),
                        cargoValue: parseFloat(formData.get("cargoValue") as string),
                        coverageAmount: parseFloat(formData.get("coverageAmount") as string),
                        riskLevel: formData.get("riskLevel"),
                        insurer: formData.get("insurer"),
                        notes: formData.get("notes"),
                      }),
                    })

                    const result = await response.json()

                    if (response.ok && result.success) {
                      toast({
                        title: "Coverage Verified",
                        description: result.message || `Insurance policy ${formData.get("policyNumber")} has been verified for cargo ${formData.get("cargoId")}.`,
                      })
                      setIsVerificationDialogOpen(false)
                      // Refresh cargo list
                      fetch('/api/cargo')
                        .then(res => res.json())
                        .then(data => {
                          if (data.success) {
                            setCargo(data.data || [])
                            setInsuranceRequests(data.data.filter((c: any) => 
                              c.status === "pending_inspection" || c.status === "pending_bank_verification"
                            ) || [])
                          }
                        })
                        .catch(err => console.error('Failed to fetch cargo:', err))
                    } else {
                      toast({
                        title: "Verification Failed",
                        description: result.error || "An error occurred while verifying coverage.",
                        variant: "destructive",
                      })
                    }
                  } catch (error: any) {
                    console.error("Insurance verification error:", error)
                    toast({
                      title: "Verification Failed",
                      description: error.message || "An error occurred while verifying coverage.",
                      variant: "destructive",
                    })
                  }
                }}
                className="space-y-4"
              >
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="insurance-cargoId">Cargo ID</Label>
                    <Input id="insurance-cargoId" name="cargoId" required placeholder="C001" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="insurance-policyNumber">Policy Number</Label>
                    <Input id="insurance-policyNumber" name="policyNumber" required placeholder="EIC-2024-7890" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="insurance-cargoValue">Cargo Value (GH₵)</Label>
                    <Input id="insurance-cargoValue" name="cargoValue" type="number" step="0.01" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="insurance-coverageAmount">Coverage Amount (GH₵)</Label>
                    <Input id="insurance-coverageAmount" name="coverageAmount" type="number" step="0.01" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="insurance-riskLevel">Risk Level</Label>
                    <Select name="riskLevel" required>
                      <SelectTrigger id="insurance-riskLevel">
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
                    <Label htmlFor="insurance-insurer">Insurance Company</Label>
                    <Input id="insurance-insurer" name="insurer" required placeholder="Enterprise Insurance" />
                  </div>
                  <div className="space-y-2 col-span-2">
                    <Label htmlFor="insurance-notes">Verification Notes (Optional)</Label>
                    <Textarea
                      id="insurance-notes"
                      name="notes"
                      placeholder="Additional notes about the coverage verification..."
                      rows={3}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsVerificationDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Verify Coverage</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
          <Button variant="outline" onClick={() => onNavigate("documents")}>
            <Upload className="h-4 w-4 mr-2" />
            📄 Upload Policy
          </Button>
          <Button variant="outline">
            <AlertTriangle className="h-4 w-4 mr-2" />
            ⚠️ Flag High Risk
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
          <CardTitle>Insurance Requests</CardTitle>
          <CardDescription>Review and verify cargo insurance coverage - ICUMS Ref, Route, Cargo Type, Risk Level</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {insuranceRequests.length > 0 ? (
              insuranceRequests.map((req: any) => {
                const riskLevel = req.risk_level || req.riskLevel || "medium"
                return (
                  <div key={req.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{req.id || req.cargo_id}</p>
                        <Badge variant={riskLevel === "high" ? "destructive" : riskLevel === "medium" ? "secondary" : "outline"}>
                          {riskLevel} risk
                        </Badge>
                        <Badge variant="outline">{req.status?.replace(/_/g, " ") || "pending"}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Cargo: {req.description || req.id} • Type: {req.type || "General"}
                      </p>
                      <p className="text-sm">
                        <span className="text-muted-foreground">Cargo Value:</span> GH₵ {(req.cargo_value || req.cargoValue || req.weight * 100 || 0).toLocaleString()}{" "}
                        <span className="text-muted-foreground ml-3">Coverage:</span> GH₵{" "}
                        {(req.coverage_amount || req.coverageAmount || 0).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => onNavigate("cargo")}>
                        <CheckCircle2 className="h-4 w-4 mr-1" />
                        Review
                      </Button>
                    </div>
                  </div>
                )
              })
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Shield className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No pending insurance verifications</p>
                <p className="text-sm">All insurance coverage is up to date</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Insurance Workflow Status */}
      {workflows.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Workflow className="h-5 w-5" />
              Insurance Verification Workflows
            </CardTitle>
            <CardDescription>Automated coverage verification processes</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {workflows.slice(0, 3).map((workflow) => (
                <div key={workflow.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium text-sm">Coverage Verification</p>
                    <p className="text-xs text-muted-foreground">Cargo: {workflow.entityId}</p>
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
