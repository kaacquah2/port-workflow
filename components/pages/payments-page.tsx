"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useSearchParams } from "next/navigation"
import type { User } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DollarSign, CheckCircle, Clock, XCircle } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { GhanaComplianceMapping } from "@/components/ghana-compliance-mapping"
import { rolePermissions } from "@/lib/role-config"

interface PaymentsPageProps {
  user: User
}

export function PaymentsPage({ user }: PaymentsPageProps) {
  const searchParams = useSearchParams()
  const [payments, setPayments] = useState<any[]>([])
  const [recordDialogOpen, setRecordDialogOpen] = useState(false)
  const permissions = rolePermissions[user.role]
  const [paymentForm, setPaymentForm] = useState({
    referenceId: "",
    referenceType: "",
    type: "",
    amount: "",
    paymentMethod: "",
    transactionId: "",
  })

  // Pre-fill form from URL parameters (when coming from invoice or customs)
  useEffect(() => {
    const invoiceId = searchParams.get("invoiceId")
    const declarationId = searchParams.get("declarationId")
    const amount = searchParams.get("amount")
    const referenceId = searchParams.get("referenceId")
    const referenceType = searchParams.get("referenceType")
    const paymentType = searchParams.get("paymentType")

    if (invoiceId || declarationId || amount || referenceId || referenceType) {
      // Determine payment type based on reference type
      let type = paymentType || ""
      if (!type) {
        if (referenceType === "customs" || declarationId) {
          type = "customs_duty"
        } else if (referenceType === "vessel") {
          type = "port_charges"
        } else if (referenceType === "cargo") {
          type = "storage_fees"
        } else {
          type = "port_charges"
        }
      }

      setPaymentForm({
        referenceId: referenceId || invoiceId || declarationId || "",
        referenceType: referenceType || (declarationId ? "customs" : ""),
        type,
        amount: amount || "",
        paymentMethod: "",
        transactionId: "",
      })
      setRecordDialogOpen(true)
    }
  }, [searchParams])

  useEffect(() => {
    fetch('/api/payments')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setPayments(data.data || [])
        }
      })
      .catch(err => console.error('Failed to fetch payments:', err))
  }, [])

  const handleRecordPayment = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!paymentForm.referenceId || !paymentForm.referenceType || !paymentForm.type || !paymentForm.amount || !paymentForm.paymentMethod || !paymentForm.transactionId) {
      alert("Please fill in all required fields")
      return
    }

    try {
      const response = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          referenceId: paymentForm.referenceId,
          referenceType: paymentForm.referenceType,
          type: paymentForm.type,
          amount: Number.parseFloat(paymentForm.amount),
          currency: "GHS",
          paidBy: user.id,
          paymentMethod: paymentForm.paymentMethod,
          transactionId: paymentForm.transactionId,
        }),
      })

      const result = await response.json()

      if (response.ok && result.success) {
        // Refresh payments
        fetch('/api/payments')
          .then(res => res.json())
          .then(data => {
            if (data.success) {
              setPayments(data.data || [])
            }
          })
        // Reset form
        setPaymentForm({
          referenceId: "",
          referenceType: "",
          type: "",
          amount: "",
          paymentMethod: "",
          transactionId: "",
        })
        setRecordDialogOpen(false)
      } else {
        alert(result.error || "Failed to record payment")
      }
    } catch (error) {
      console.error("Error recording payment:", error)
      alert("Failed to record payment. Please try again.")
    }
  }

  const handleVerifyPayment = async (id: string) => {
    const response = await fetch(`/api/payments?id=${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "verified", verifiedBy: user.id }),
    })

    if (response.ok) {
      // Refresh payments
      fetch('/api/payments')
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setPayments(data.data || [])
          }
        })
    }
  }

  const totalRevenue = payments.filter((p) => p.status === "verified").reduce((sum, p) => sum + p.amount, 0)

  // Determine compliance mapping type based on user role
  const getComplianceType = (): "bank" | "importer" | "exporter" | "customs" => {
    if (user.role === "BANK_AGENT") return "bank"
    if (user.role === "IMPORT_AGENT") return "importer"
    if (user.role === "EXPORT_AGENT") return "exporter"
    if (user.role === "CUSTOMS_OFFICER") return "customs"
    return "bank" // Default to bank for payment flows
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold">Payment Management</h2>
          <p className="text-muted-foreground mt-1">Track and verify port operation payments</p>
        </div>
        <Dialog open={recordDialogOpen} onOpenChange={setRecordDialogOpen}>
          <DialogTrigger asChild>
            {permissions.canSubmitCargo && (
              <Button>
                <DollarSign className="h-4 w-4 mr-2" />
                Record Payment
              </Button>
            )}
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Record New Payment</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleRecordPayment} className="space-y-4">
              <div>
                <Label htmlFor="referenceId">Reference ID</Label>
                <Input 
                  id="referenceId" 
                  name="referenceId" 
                  placeholder="V001, C001, etc." 
                  value={paymentForm.referenceId}
                  onChange={(e) => setPaymentForm({ ...paymentForm, referenceId: e.target.value })}
                  required 
                />
              </div>
              <div>
                <Label htmlFor="referenceType">Reference Type</Label>
                <Select 
                  value={paymentForm.referenceType} 
                  onValueChange={(value) => setPaymentForm({ ...paymentForm, referenceType: value })}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="vessel">Vessel</SelectItem>
                    <SelectItem value="cargo">Cargo</SelectItem>
                    <SelectItem value="customs">Customs</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="type">Payment Type</Label>
                <Select 
                  value={paymentForm.type} 
                  onValueChange={(value) => setPaymentForm({ ...paymentForm, type: value })}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select payment type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="port_charges">Port Charges</SelectItem>
                    <SelectItem value="storage_fees">Storage Fees</SelectItem>
                    <SelectItem value="inspection_fees">Inspection Fees</SelectItem>
                    <SelectItem value="customs_duty">Customs Duty</SelectItem>
                    <SelectItem value="demurrage">Demurrage</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="amount">Amount (GH₵)</Label>
                <Input 
                  id="amount" 
                  name="amount" 
                  type="number" 
                  step="0.01" 
                  value={paymentForm.amount}
                  onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                  required 
                />
              </div>
              <div>
                <Label htmlFor="paymentMethod">Payment Method</Label>
                <Select 
                  value={paymentForm.paymentMethod} 
                  onValueChange={(value) => setPaymentForm({ ...paymentForm, paymentMethod: value })}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                    <SelectItem value="mobile_money">Mobile Money</SelectItem>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="cheque">Cheque</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="transactionId">Transaction ID</Label>
                <Input 
                  id="transactionId" 
                  name="transactionId" 
                  value={paymentForm.transactionId}
                  onChange={(e) => setPaymentForm({ ...paymentForm, transactionId: e.target.value })}
                  required 
                />
              </div>
              <Button type="submit" className="w-full">
                Record Payment
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <GhanaComplianceMapping dashboardType={getComplianceType()} />

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">GH₵ {totalRevenue.toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Pending Verification</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {payments.filter((p) => p.status === "pending_verification").length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Verified Payments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{payments.filter((p) => p.status === "verified").length}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Payments</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {payments.map((payment) => (
              <div
                key={payment.id}
                className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-medium capitalize">{payment.type.replace(/_/g, " ")}</p>
                    <Badge variant="outline" className="text-xs">
                      {payment.referenceId}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span>{payment.paymentMethod.replace(/_/g, " ")}</span>
                    <span>{payment.transactionId}</span>
                    <span>{new Date(payment.paidAt).toLocaleDateString()}</span>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="font-bold">
                      {payment.currency} {payment.amount.toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {payment.status === "verified" && (
                      <Badge variant="default" className="gap-1">
                        <CheckCircle className="h-3 w-3" />
                        Verified
                      </Badge>
                    )}
                    {payment.status === "pending_verification" && (
                      <>
                        <Badge variant="outline" className="gap-1">
                          <Clock className="h-3 w-3" />
                          Pending
                        </Badge>
                        {permissions.canVerifyFinance && (
                          <Button size="sm" onClick={() => handleVerifyPayment(payment.id)}>
                            Verify
                          </Button>
                        )}
                      </>
                    )}
                    {payment.status === "rejected" && (
                      <Badge variant="destructive" className="gap-1">
                        <XCircle className="h-3 w-3" />
                        Rejected
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
