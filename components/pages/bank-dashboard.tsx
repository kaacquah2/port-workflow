"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CheckCircle2, XCircle, Clock, DollarSign, FileCheck, CheckCircle, BarChart3, Download, Workflow, AlertTriangle } from "lucide-react"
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

interface BankDashboardProps {
  user: User
  onNavigate: (page: string) => void
}

export function BankDashboard({ user, onNavigate }: BankDashboardProps) {
  const [workflows, setWorkflows] = useState<any[]>([])
  const [isVerificationDialogOpen, setIsVerificationDialogOpen] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    // Fetch payment verification workflows
    fetch('/api/workflows')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          const paymentWorkflows = data.data.filter((w: any) => w.type === "payment_processing")
          setWorkflows(paymentWorkflows)
        }
      })
      .catch(err => console.error('Failed to fetch workflows:', err))
  }, [])

  const verificationRequests = [
    {
      id: "BV001",
      cargoId: "C001",
      importer: "West African Imports Ltd",
      amount: 450000,
      type: "Bank Guarantee",
      requestDate: "2024-01-10T09:00:00",
      status: "pending",
    },
    {
      id: "BV002",
      cargoId: "C003",
      importer: "Ghana Steel Works",
      amount: 680000,
      type: "Payment Confirmation",
      requestDate: "2024-01-12T11:00:00",
      status: "pending",
    },
  ]

  const [payments, setPayments] = useState<any[]>([])
  const [verifications, setVerifications] = useState<any[]>([])

  useEffect(() => {
    // Fetch all payment verification requests
    fetch('/api/payments')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setPayments(data.data || [])
          setVerifications(data.data.filter((p: any) => p.status === "pending_verification") || [])
        }
      })
      .catch(err => console.error('Failed to fetch payments:', err))
  }, [])

  const totalValue = payments.filter((p: any) => p.status === "verified").reduce((sum: number, p: any) => sum + (p.amount || 0), 0)
  const todayApproved = payments.filter((p: any) => {
    const today = new Date().toDateString()
    const verifiedDate = p.verified_at ? new Date(p.verified_at).toDateString() : null
    return p.status === "verified" && verifiedDate === today
  }).length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Bank Agent Dashboard</h1>
        <p className="text-muted-foreground mt-1">Verify bank guarantees, payment confirmations, and financial documents</p>
        <Badge variant="outline" className="mt-2">Bank Agent - {user.name}</Badge>
      </div>

      <GhanaComplianceMapping dashboardType="bank" />

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => onNavigate("payments")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Pending ICUMS Payments</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{verifications.length}</div>
            <p className="text-xs text-muted-foreground mt-1">Require review</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Confirmed Payments</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{todayApproved}</div>
            <p className="text-xs text-muted-foreground mt-1">Sent to ICUMS</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">LC Requests</CardTitle>
            <FileCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{payments.filter((p: any) => p.type === "letter_of_credit").length}</div>
            <p className="text-xs text-muted-foreground mt-1">Pending approval</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Flagged Transactions</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{payments.filter((p: any) => p.status === "rejected").length}</div>
            <p className="text-xs text-muted-foreground mt-1">Suspicious</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common tasks for bank verification</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Dialog open={isVerificationDialogOpen} onOpenChange={setIsVerificationDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <CheckCircle className="h-4 w-4 mr-2" />
                ✔️ Confirm Payment
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Verify Bank Guarantee or Payment</DialogTitle>
                <DialogDescription>Enter verification details for bank guarantee or payment confirmation</DialogDescription>
              </DialogHeader>
              <form
                onSubmit={async (e) => {
                  e.preventDefault()
                  const formData = new FormData(e.currentTarget)
                  try {
                    const response = await fetch("/api/payments", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        referenceId: formData.get("referenceId") as string,
                        referenceType: formData.get("referenceType") as string,
                        type: formData.get("verificationType") as string,
                        amount: parseFloat(formData.get("amount") as string),
                        currency: "GHS",
                        paidBy: formData.get("paidBy") as string,
                        paymentMethod: formData.get("paymentMethod") as string,
                        transactionId: formData.get("transactionId") as string,
                        bankReference: formData.get("bankReference") as string,
                        status: "pending_verification",
                      }),
                    })
                    const result = await response.json()
                    if (result.success) {
                      toast({
                        title: "Verification Recorded",
                        description: "Payment/guarantee verification has been recorded successfully.",
                      })
                      setIsVerificationDialogOpen(false)
                      window.location.reload()
                    } else {
                      toast({
                        title: "Verification Failed",
                        description: result.error || "Failed to record verification. Please try again.",
                        variant: "destructive",
                      })
                    }
                  } catch (error) {
                    toast({
                      title: "Error",
                      description: "An error occurred while recording verification.",
                      variant: "destructive",
                    })
                  }
                }}
                className="space-y-4"
              >
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="bank-referenceId">Reference ID (Cargo/Vessel)</Label>
                    <Input id="bank-referenceId" name="referenceId" required placeholder="C001, V001" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="bank-referenceType">Reference Type</Label>
                    <Select name="referenceType" required>
                      <SelectTrigger id="bank-referenceType">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cargo">Cargo</SelectItem>
                        <SelectItem value="vessel">Vessel</SelectItem>
                        <SelectItem value="customs">Customs</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="bank-verificationType">Verification Type</Label>
                    <Select name="verificationType" required>
                      <SelectTrigger id="bank-verificationType">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="bank_guarantee">Bank Guarantee</SelectItem>
                        <SelectItem value="payment_confirmation">Payment Confirmation</SelectItem>
                        <SelectItem value="letter_of_credit">Letter of Credit</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="bank-amount">Amount (GH₵)</Label>
                    <Input id="bank-amount" name="amount" type="number" step="0.01" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="bank-paidBy">Paid By (Company/Individual)</Label>
                    <Input id="bank-paidBy" name="paidBy" required placeholder="Company Name" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="bank-paymentMethod">Payment Method</Label>
                    <Select name="paymentMethod" required>
                      <SelectTrigger id="bank-paymentMethod">
                        <SelectValue placeholder="Select method" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                        <SelectItem value="mobile_money">Mobile Money</SelectItem>
                        <SelectItem value="cheque">Cheque</SelectItem>
                        <SelectItem value="letter_of_credit">Letter of Credit</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="bank-transactionId">Transaction ID</Label>
                    <Input id="bank-transactionId" name="transactionId" required placeholder="TXN-2024-001" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="bank-bankReference">Bank Reference Number</Label>
                    <Input id="bank-bankReference" name="bankReference" required placeholder="BANK-REF-001" />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsVerificationDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Record Verification</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
          <Button variant="outline" onClick={() => onNavigate("payments")}>
            <FileCheck className="h-4 w-4 mr-2" />
            📑 Approve LC
          </Button>
          <Button variant="outline" onClick={() => onNavigate("payments")}>
            <AlertTriangle className="h-4 w-4 mr-2" />
            🚫 Flag Transaction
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
          <CardTitle>Verification Queue</CardTitle>
          <CardDescription>Review and verify financial documents - ICUMS Ref, Importer, Amount (GHS/USD), Type (Duty / LC), Action</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {verifications.length > 0 ? (
              verifications.map((req: any) => (
                <div key={req.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium">ICUMS Ref: {req.icums_ref || req.id || "Pending"}</p>
                        <Badge variant="secondary">{req.type || "Payment"}</Badge>
                        <Badge variant="outline">{req.status?.replace(/_/g, " ") || "pending"}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Importer: {req.paid_by || req.paidBy || "N/A"} • Type: {req.type === "customs_duty" ? "Duty" : req.type === "letter_of_credit" ? "LC" : "Payment"}
                      </p>
                      <p className="text-sm font-semibold text-primary">
                        Amount: {req.currency === "USD" ? "USD" : "GH₵"} {req.amount?.toLocaleString() || "0"}
                      </p>
                    {req.transaction_id && (
                      <p className="text-xs text-muted-foreground">Transaction ID: {req.transaction_id}</p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => onNavigate("payments")}>
                      <CheckCircle2 className="h-4 w-4 mr-1" />
                      Review
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <FileCheck className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No pending verifications</p>
                <p className="text-sm">All payment verifications are up to date</p>
              </div>
            )}
          </div>
          {verifications.length > 0 && (
            <Button variant="outline" className="w-full mt-4" onClick={() => onNavigate("payments")}>
              View All Payments
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Payment Workflow Status */}
      {workflows.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Workflow className="h-5 w-5" />
              Payment Processing Workflows
            </CardTitle>
            <CardDescription>Automated payment verification processes</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {workflows.slice(0, 3).map((workflow) => (
                <div key={workflow.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium text-sm">Payment Verification</p>
                    <p className="text-xs text-muted-foreground">Reference: {workflow.entityId}</p>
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
