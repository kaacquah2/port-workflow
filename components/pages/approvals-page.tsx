"use client"

import { useState } from "react"
import type React from "react"
import type { User } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { FileCheck, CheckCircle, XCircle, Clock, Download, Filter, Search, Plus } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { useEffect } from "react"

interface ApprovalsPageProps {
  user: User
}

export function ApprovalsPage({ user }: ApprovalsPageProps) {
  const [approvals, setApprovals] = useState<any[]>([])
  const [selectedApproval, setSelectedApproval] = useState<string | null>(null)
  const [comments, setComments] = useState("")
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState<string>("all")
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)

  useEffect(() => {
    fetch('/api/approvals')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setApprovals(data.data || [])
        }
      })
      .catch(err => console.error('Failed to fetch approvals:', err))
  }, [])

  const pendingApprovals = approvals.filter((a) => a.status === "pending" && a.nextApprover === user.role)

  const myApprovals = approvals.filter((a) => a.requestedBy === user.id || a.approvedBy === user.id)

  // Apply search and filter
  let filteredApprovals = approvals
  if (searchTerm) {
    const searchLower = searchTerm.toLowerCase()
    filteredApprovals = filteredApprovals.filter(
      (a) =>
        a.id.toLowerCase().includes(searchLower) ||
        a.referenceId.toLowerCase().includes(searchLower) ||
        a.type.toLowerCase().includes(searchLower)
    )
  }
  if (filterStatus !== "all") {
    filteredApprovals = filteredApprovals.filter((a) => a.status === filterStatus)
  }

  const handleApprove = async (approvalId: string) => {
    console.log("[v0] Approval granted:", approvalId)
    try {
      const response = await fetch(`/api/approvals?id=${approvalId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "approved",
          approvedBy: user.id,
          approvedAt: new Date().toISOString(),
          comments,
        }),
      })
      const result = await response.json()
      if (result.success) {
        // Refresh approvals
        fetch('/api/approvals')
          .then(res => res.json())
          .then(data => {
            if (data.success) {
              setApprovals(data.data || [])
            }
          })
        setSelectedApproval(null)
        setComments("")
      }
    } catch (error) {
      console.error("Failed to approve:", error)
    }
  }

  const handleReject = async (approvalId: string) => {
    console.log("[v0] Approval rejected:", approvalId)
    try {
      const response = await fetch(`/api/approvals?id=${approvalId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "rejected",
          approvedBy: user.id,
          approvedAt: new Date().toISOString(),
          comments,
        }),
      })
      const result = await response.json()
      if (result.success) {
        // Refresh approvals
        fetch('/api/approvals')
          .then(res => res.json())
          .then(data => {
            if (data.success) {
              setApprovals(data.data || [])
            }
          })
        setSelectedApproval(null)
        setComments("")
      }
    } catch (error) {
      console.error("Failed to reject:", error)
    }
  }

  const handleBulkApprove = async () => {
    if (selectedIds.size === 0) {
      alert("Please select at least one approval")
      return
    }

    try {
      const response = await fetch("/api/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          operation: "approve",
          entityType: "approvals",
          ids: Array.from(selectedIds),
          updates: {
            approvedBy: user.id,
          },
        }),
      })

      const result = await response.json()
      if (result.success) {
        // Refresh approvals
        fetch('/api/approvals')
          .then(res => res.json())
          .then(data => {
            if (data.success) {
              setApprovals(data.data || [])
            }
          })
        setSelectedIds(new Set())
        alert(`Successfully approved ${result.summary.succeeded} approval(s)`)
      } else {
        alert(`Failed: ${result.message}`)
      }
    } catch (error) {
      console.error("Bulk approve error:", error)
      alert("Failed to approve approvals")
    }
  }

  const handleBulkReject = async () => {
    if (selectedIds.size === 0) {
      alert("Please select at least one approval")
      return
    }

    try {
      const response = await fetch("/api/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          operation: "reject",
          entityType: "approvals",
          ids: Array.from(selectedIds),
          updates: {
            approvedBy: user.id,
          },
        }),
      })

      const result = await response.json()
      if (result.success) {
        // Refresh approvals
        fetch('/api/approvals')
          .then(res => res.json())
          .then(data => {
            if (data.success) {
              setApprovals(data.data || [])
            }
          })
        setSelectedIds(new Set())
        alert(`Successfully rejected ${result.summary.succeeded} approval(s)`)
      } else {
        alert(`Failed: ${result.message}`)
      }
    } catch (error) {
      console.error("Bulk reject error:", error)
      alert("Failed to reject approvals")
    }
  }

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(filteredApprovals.map((a) => a.id)))
    } else {
      setSelectedIds(new Set())
    }
  }

  const toggleSelection = (id: string) => {
    const newSelection = new Set(selectedIds)
    if (newSelection.has(id)) {
      newSelection.delete(id)
    } else {
      newSelection.add(id)
    }
    setSelectedIds(newSelection)
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold">Approval Workflow</h2>
        <p className="text-muted-foreground mt-1">Review and process pending approvals</p>
      </div>

      {pendingApprovals.length > 0 && (
        <Alert>
          <Clock className="h-4 w-4" />
          <AlertDescription>
            You have {pendingApprovals.length} approval{pendingApprovals.length !== 1 ? "s" : ""} pending your review
          </AlertDescription>
        </Alert>
      )}

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common approval workflow tasks</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create New Approval
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create New Approval Request</DialogTitle>
                <DialogDescription>Submit a new approval request for processing</DialogDescription>
              </DialogHeader>
              <form
                onSubmit={async (e: React.FormEvent<HTMLFormElement>) => {
                  e.preventDefault()
                  const formData = new FormData(e.currentTarget)
                  try {
                    const response = await fetch("/api/approvals", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        type: formData.get("type") as string,
                        referenceId: formData.get("referenceId") as string,
                        amount: formData.get("amount") ? parseFloat(formData.get("amount") as string) : undefined,
                        level: parseInt(formData.get("level") as string),
                        nextApprover: formData.get("nextApprover") as string,
                        requestedBy: user.id,
                        requestedAt: new Date().toISOString(),
                        status: "pending",
                      }),
                    })
                    const result = await response.json()
                    if (result.success) {
                      // Refresh approvals
                      fetch('/api/approvals')
                        .then(res => res.json())
                        .then(data => {
                          if (data.success) {
                            setApprovals(data.data || [])
                          }
                        })
                      setIsCreateDialogOpen(false)
                      // Trigger workflow
                      await fetch("/api/workflows", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          type: "approval_chain",
                          entityId: result.data.id,
                          triggeredBy: user.id,
                          entityData: result.data,
                        }),
                      })
                    }
                  } catch (error) {
                    console.error("Failed to create approval:", error)
                    alert("Failed to create approval. Please try again.")
                  }
                }}
                className="space-y-4"
              >
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="type">Approval Type</Label>
                    <Select name="type" required>
                      <SelectTrigger id="type">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="vessel">Vessel</SelectItem>
                        <SelectItem value="cargo">Cargo</SelectItem>
                        <SelectItem value="payment">Payment</SelectItem>
                        <SelectItem value="customs">Customs</SelectItem>
                        <SelectItem value="document">Document</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="referenceId">Reference ID</Label>
                    <Input id="referenceId" name="referenceId" required placeholder="V001, C001, etc." />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="level">Approval Level</Label>
                    <Input id="level" name="level" type="number" min="1" max="5" required defaultValue="1" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="nextApprover">Next Approver Role</Label>
                    <Select name="nextApprover" required>
                      <SelectTrigger id="nextApprover">
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="port_authority">Port Authority</SelectItem>
                        <SelectItem value="bank_agent">Bank Agent</SelectItem>
                        <SelectItem value="insurance_agent">Insurance Agent</SelectItem>
                        <SelectItem value="compliance_officer">Compliance Officer</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 col-span-2">
                    <Label htmlFor="amount">Amount (GHS) - Optional</Label>
                    <Input id="amount" name="amount" type="number" step="0.01" placeholder="0.00" />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Create Approval</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
          <Button variant="outline" onClick={handleBulkApprove} disabled={selectedIds.size === 0}>
            <CheckCircle className="h-4 w-4 mr-2" />
            Bulk Approve ({selectedIds.size})
          </Button>
          <Button variant="outline" onClick={handleBulkReject} disabled={selectedIds.size === 0}>
            <XCircle className="h-4 w-4 mr-2" />
            Bulk Reject ({selectedIds.size})
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              window.open(`/api/export?type=approvals&format=csv`, "_blank")
            }}
          >
            <Download className="h-4 w-4 mr-2" />
            Export Report
          </Button>
        </CardContent>
      </Card>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search approvals..."
            className="pl-9"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
            <SelectItem value="escalated">Escalated</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <h3 className="text-xl font-semibold">Pending Your Approval</h3>
          {pendingApprovals.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <FileCheck className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No pending approvals</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2 mb-4">
              <div className="flex items-center gap-2 p-2 border rounded">
                <Checkbox
                  checked={selectedIds.size === filteredApprovals.length && filteredApprovals.length > 0}
                  onCheckedChange={handleSelectAll}
                />
                <span className="text-sm font-medium">
                  Select All ({filteredApprovals.length} items)
                </span>
              </div>
            </div>
          )}
          {pendingApprovals.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <FileCheck className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No pending approvals</p>
              </CardContent>
            </Card>
          ) : (
            filteredApprovals
              .filter((a) => a.status === "pending" && a.nextApprover === user.role)
              .map((approval) => (
                <Card key={approval.id} className={selectedApproval === approval.id ? "ring-2 ring-primary" : ""}>
                  <CardHeader>
                    <div className="flex items-start gap-3">
                      <Checkbox
                        checked={selectedIds.has(approval.id)}
                        onCheckedChange={() => toggleSelection(approval.id)}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <div className="flex items-start justify-between">
                          <div>
                            <CardTitle className="text-lg capitalize">{approval.type} Approval</CardTitle>
                            <p className="text-sm text-muted-foreground mt-1">Reference: {approval.referenceId}</p>
                          </div>
                          <Badge className="mt-2">Level {approval.level}</Badge>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                <CardContent className="space-y-3">
                  <div className="text-sm space-y-1">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Requested:</span>
                      <span>{new Date(approval.requestedAt).toLocaleString()}</span>
                    </div>
                    {approval.amount && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Amount:</span>
                        <span className="font-semibold">GH₵ {approval.amount.toLocaleString()}</span>
                      </div>
                    )}
                  </div>
                  <Button
                    variant={selectedApproval === approval.id ? "secondary" : "outline"}
                    size="sm"
                    className="w-full"
                    onClick={() => setSelectedApproval(approval.id)}
                  >
                    {selectedApproval === approval.id ? "Selected" : "Review"}
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {selectedApproval && (
          <div className="space-y-4">
            <h3 className="text-xl font-semibold">Approval Action</h3>
            <Card>
              <CardHeader>
                <CardTitle>Review & Decide</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Comments (Optional)</label>
                  <Textarea
                    placeholder="Add your comments or notes..."
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    rows={4}
                  />
                </div>

                <div className="flex gap-2">
                  <Button onClick={() => handleApprove(selectedApproval)} className="flex-1" size="lg">
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Approve
                  </Button>
                  <Button
                    onClick={() => handleReject(selectedApproval)}
                    variant="destructive"
                    className="flex-1"
                    size="lg"
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Reject
                  </Button>
                </div>

                <Button
                  variant="outline"
                  className="w-full bg-transparent"
                  onClick={() => {
                    setSelectedApproval(null)
                    setComments("")
                  }}
                >
                  Cancel
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={async () => {
                    // Manual workflow trigger
                    const approval = approvals.find((a) => a.id === selectedApproval)
                    if (approval) {
                      await fetch("/api/workflows", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          type: "approval_chain",
                          entityId: approval.id,
                          triggeredBy: user.id,
                          entityData: approval,
                        }),
                      })
                      alert("Workflow triggered manually")
                    }
                  }}
                >
                  <FileCheck className="h-4 w-4 mr-2" />
                  Trigger Workflow Manually
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <h3 className="text-xl font-semibold">All Approvals</h3>
        <div className="space-y-3">
          {myApprovals.map((approval) => (
            <Card key={approval.id}>
              <CardContent className="py-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FileCheck className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium capitalize">
                        {approval.type} - {approval.referenceId}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(approval.requestedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant={
                      approval.status === "approved"
                        ? "default"
                        : approval.status === "rejected"
                          ? "destructive"
                          : "outline"
                    }
                  >
                    {approval.status}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
