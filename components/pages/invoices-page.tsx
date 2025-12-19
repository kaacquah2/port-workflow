"use client"

import { useState, useEffect } from "react"
import type { User } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FileText, Download, Search, Filter, DollarSign, Calendar, Building2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface Invoice {
  id: string
  invoiceNumber: string
  referenceId: string
  referenceType: "vessel" | "cargo" | "berth" | "customs" | "service"
  issuedTo: string
  issuedToName: string
  issuedDate: string
  dueDate: string
  status: "draft" | "sent" | "paid" | "overdue" | "cancelled"
  items: Array<{
    description: string
    quantity: number
    unitPrice: number
    amount: number
    taxAmount?: number
  }>
  subtotal: number
  tax: number
  total: number
  currency: string
  paymentTerms: string
  notes?: string
}

interface InvoicesPageProps {
  user: User
}

export function InvoicesPage({ user }: InvoicesPageProps) {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [typeFilter, setTypeFilter] = useState<string>("all")
  const { toast } = useToast()

  useEffect(() => {
    fetchInvoices()
    // Set up polling for real-time updates every 60 seconds
    const interval = setInterval(() => {
      fetchInvoices()
    }, 60000)
    return () => clearInterval(interval)
  }, [])

  const fetchInvoices = async () => {
    try {
      const response = await fetch("/api/invoices")
      const result = await response.json()
      if (result.success) {
        setInvoices(result.data)
      }
      setLoading(false)
    } catch (error) {
      console.error("Failed to fetch invoices:", error)
      setLoading(false)
    }
  }

  const handleMarkAsPaid = async (invoiceId: string) => {
    try {
      const response = await fetch(`/api/invoices?id=${invoiceId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "paid",
          paidAt: new Date().toISOString(),
          paidBy: user.id,
        }),
      })
      const result = await response.json()
      if (result.success) {
        toast({
          title: "Invoice Updated",
          description: "Invoice has been marked as paid.",
        })
        fetchInvoices()
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update invoice.",
        variant: "destructive",
      })
    }
  }

  const handleExport = async (invoiceId: string) => {
    toast({
      title: "Export Invoice",
      description: "Invoice export functionality coming soon.",
    })
  }

  const filteredInvoices = invoices.filter((invoice) => {
    const matchesSearch =
      invoice.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      invoice.referenceId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      invoice.issuedToName.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === "all" || invoice.status === statusFilter
    const matchesType = typeFilter === "all" || invoice.referenceType === typeFilter
    return matchesSearch && matchesStatus && matchesType
  })

  const totalOutstanding = invoices
    .filter((inv) => inv.status !== "paid" && inv.status !== "cancelled")
    .reduce((sum, inv) => sum + inv.total, 0)

  const totalPaid = invoices
    .filter((inv) => inv.status === "paid")
    .reduce((sum, inv) => sum + inv.total, 0)

  if (loading) {
    return <div className="flex items-center justify-center h-64">Loading invoices...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold">Invoices & Billing</h2>
          <p className="text-muted-foreground mt-1">Automated billing and invoice management</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Outstanding</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">GH₵ {totalOutstanding.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {invoices.filter((inv) => inv.status !== "paid" && inv.status !== "cancelled").length} unpaid invoices
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Paid</CardTitle>
            <DollarSign className="h-4 w-4 text-chart-2" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">GH₵ {totalPaid.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {invoices.filter((inv) => inv.status === "paid").length} paid invoices
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Invoices</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{invoices.length}</div>
            <p className="text-xs text-muted-foreground mt-1">All invoices</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search invoices by number, reference, or organization..."
            className="pl-9"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="sent">Sent</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
            <SelectItem value="overdue">Overdue</SelectItem>
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="vessel">Vessel</SelectItem>
            <SelectItem value="cargo">Cargo</SelectItem>
            <SelectItem value="customs">Customs</SelectItem>
            <SelectItem value="berth">Berth</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Invoices List */}
      <div className="space-y-4">
        {filteredInvoices.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileText className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No invoices found</p>
            </CardContent>
          </Card>
        ) : (
          filteredInvoices.map((invoice) => (
            <Card key={invoice.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{invoice.invoiceNumber}</CardTitle>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-xs">
                        {invoice.referenceType}
                      </Badge>
                      <span className="text-sm text-muted-foreground">Ref: {invoice.referenceId}</span>
                    </div>
                  </div>
                  <Badge
                    variant={
                      invoice.status === "paid"
                        ? "default"
                        : invoice.status === "overdue"
                          ? "destructive"
                          : invoice.status === "sent"
                            ? "secondary"
                            : "outline"
                    }
                  >
                    {invoice.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <Building2 className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Issued To:</span>
                      <span className="font-medium">{invoice.issuedToName}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Issued:</span>
                      <span className="font-medium">{new Date(invoice.issuedDate).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Due:</span>
                      <span className="font-medium">{new Date(invoice.dueDate).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-semibold text-sm">Items</h4>
                    <div className="space-y-1 text-sm">
                      {invoice.items.map((item, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span className="text-muted-foreground">{item.description}</span>
                          <span className="font-medium">GH₵ {item.amount.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Subtotal:</span>
                      <span className="font-medium">GH₵ {invoice.subtotal.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Tax:</span>
                      <span className="font-medium">GH₵ {invoice.tax.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold pt-2 border-t">
                      <span>Total:</span>
                      <span>GH₵ {invoice.total.toLocaleString()}</span>
                    </div>
                    {invoice.status !== "paid" && invoice.status !== "cancelled" && (
                      <div className="flex gap-2 pt-2">
                        <Button 
                          size="sm" 
                          onClick={() => {
                            // Navigate to payments page with invoice pre-filled
                            const params = new URLSearchParams({
                              invoiceId: invoice.id,
                              amount: invoice.total.toString(),
                              referenceId: invoice.referenceId,
                              referenceType: invoice.referenceType,
                            })
                            window.location.href = `/?page=payments&${params.toString()}`
                          }}
                        >
                          <DollarSign className="h-3 w-3 mr-1" />
                          Pay Invoice
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleMarkAsPaid(invoice.id)}>
                          Mark as Paid
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleExport(invoice.id)}>
                          <Download className="h-3 w-3 mr-1" />
                          Export
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}

