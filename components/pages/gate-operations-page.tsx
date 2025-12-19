"use client"

import { useState, useEffect } from "react"
import type { User } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Shield, Plus, Search, Truck, CheckCircle, XCircle, Clock } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface GateTransaction {
  id: string
  gateNumber: string
  gateType: string
  direction: "entry" | "exit"
  timestamp: string
  vehicleNumber?: string
  vehicleType?: string
  driverName?: string
  company?: string
  containerNumbers?: string[]
  cargoReference?: string
  purpose: string
  authorized: boolean
  gateOfficer: string
}

interface GateOperationsPageProps {
  user: User
}

export function GateOperationsPage({ user }: GateOperationsPageProps) {
  const [transactions, setTransactions] = useState<GateTransaction[]>([])
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [isTransactionDialogOpen, setIsTransactionDialogOpen] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    fetchGateData()
    const interval = setInterval(() => {
      fetchGateData()
    }, 30000)
    return () => clearInterval(interval)
  }, [])

  const fetchGateData = async () => {
    try {
      const response = await fetch("/api/gate?timeRange=today")
      const result = await response.json()
      if (result.success) {
        setTransactions(result.data)
        setStats(result.stats)
      }
      setLoading(false)
    } catch (error) {
      console.error("Failed to fetch gate data:", error)
      setLoading(false)
    }
  }

  const handleProcessTransaction = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    try {
      const response = await fetch("/api/gate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gateNumber: formData.get("gateNumber") as string,
          gateType: formData.get("gateType") as string,
          direction: formData.get("direction") as string,
          vehicleNumber: formData.get("vehicleNumber") as string,
          vehicleType: formData.get("vehicleType") as string,
          driverName: formData.get("driverName") as string,
          driverId: formData.get("driverId") as string,
          company: formData.get("company") as string,
          containerNumbers: formData.get("containerNumbers")?.toString().split(",").map((s) => s.trim()),
          cargoReference: formData.get("cargoReference") as string,
          purpose: formData.get("purpose") as string,
          gateOfficer: user.id,
        }),
      })
      const result = await response.json()
      if (result.success) {
        toast({
          title: "Transaction Processed",
          description: `Gate ${result.data.direction} transaction recorded successfully.`,
        })
        setIsTransactionDialogOpen(false)
        fetchGateData()
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to process gate transaction.",
        variant: "destructive",
      })
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64">Loading gate operations...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold">Gate Operations</h2>
          <p className="text-muted-foreground mt-1">Manage port gate entry and exit transactions</p>
        </div>
        <Dialog open={isTransactionDialogOpen} onOpenChange={setIsTransactionDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Process Transaction
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Process Gate Transaction</DialogTitle>
              <DialogDescription>Record vehicle entry or exit at port gate</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleProcessTransaction} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="gate-gateNumber">Gate Number</Label>
                  <Input id="gate-gateNumber" name="gateNumber" required placeholder="GATE-01" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gate-gateType">Gate Type</Label>
                  <Select name="gateType" required>
                    <SelectTrigger id="gate-gateType">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="main">Main Gate</SelectItem>
                      <SelectItem value="cargo">Cargo Gate</SelectItem>
                      <SelectItem value="personnel">Personnel Gate</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gate-direction">Direction</Label>
                  <Select name="direction" required>
                    <SelectTrigger id="gate-direction">
                      <SelectValue placeholder="Select direction" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="entry">Entry</SelectItem>
                      <SelectItem value="exit">Exit</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gate-vehicleNumber">Vehicle Number</Label>
                  <Input id="gate-vehicleNumber" name="vehicleNumber" placeholder="GR-1234-20" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gate-vehicleType">Vehicle Type</Label>
                  <Select name="vehicleType">
                    <SelectTrigger id="gate-vehicleType">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="truck">Truck</SelectItem>
                      <SelectItem value="container_truck">Container Truck</SelectItem>
                      <SelectItem value="car">Car</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gate-driverName">Driver Name</Label>
                  <Input id="gate-driverName" name="driverName" placeholder="Driver Name" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gate-cargoReference">Cargo/Container Reference</Label>
                  <Input id="gate-cargoReference" name="cargoReference" placeholder="C001, CNT001" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gate-purpose">Purpose</Label>
                  <Select name="purpose" required>
                    <SelectTrigger id="gate-purpose">
                      <SelectValue placeholder="Select purpose" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="delivery">Delivery</SelectItem>
                      <SelectItem value="pickup">Pickup</SelectItem>
                      <SelectItem value="inspection">Inspection</SelectItem>
                      <SelectItem value="maintenance">Maintenance</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsTransactionDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Process Transaction</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Statistics */}
      {stats && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Transactions</CardTitle>
              <Shield className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Entries</CardTitle>
              <Truck className="h-4 w-4 text-chart-1" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.entries}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Exits</CardTitle>
              <Truck className="h-4 w-4 text-chart-2" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.exits}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Authorization Rate</CardTitle>
              <CheckCircle className="h-4 w-4 text-chart-3" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.authorizationRate.toFixed(1)}%</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Recent Transactions */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Gate Transactions</CardTitle>
          <CardDescription>Today's gate entry and exit transactions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {transactions.slice(0, 10).map((transaction) => (
              <div
                key={transaction.id}
                className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded ${transaction.authorized ? "bg-chart-2/10" : "bg-destructive/10"}`}>
                    {transaction.authorized ? (
                      <CheckCircle className="h-4 w-4 text-chart-2" />
                    ) : (
                      <XCircle className="h-4 w-4 text-destructive" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-medium capitalize">{transaction.direction}</p>
                      <Badge variant="outline" className="text-xs">
                        {transaction.gateNumber}
                      </Badge>
                      {transaction.vehicleNumber && (
                        <Badge variant="secondary" className="text-xs">
                          {transaction.vehicleNumber}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {transaction.company || transaction.driverName || "N/A"} • {transaction.purpose}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(transaction.timestamp).toLocaleString()}
                    </p>
                  </div>
                </div>
                <Badge variant={transaction.authorized ? "default" : "destructive"}>
                  {transaction.authorized ? "Authorized" : "Unauthorized"}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

