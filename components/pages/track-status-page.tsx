"use client"

import { useState, useEffect } from "react"
import type { User } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Search, Package, Ship, FileCheck, Clock, CheckCircle2, XCircle, AlertCircle, MapPin, TrendingUp } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface TrackStatusPageProps {
  user: User
}

interface TrackingResult {
  type: "cargo" | "container" | "customs" | "vessel"
  id: string
  referenceNumber: string
  description: string
  status: string
  currentLocation?: string
  vesselName?: string
  customsStatus?: string
  paymentStatus?: string
  workflowStatus?: string
  lastUpdated: string
  details?: any
}

export function TrackStatusPage({ user }: TrackStatusPageProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const [trackingResults, setTrackingResults] = useState<TrackingResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const { toast } = useToast()

  const handleSearch = async () => {
    if (!searchTerm.trim()) {
      toast({
        title: "Search Required",
        description: "Please enter a reference number, cargo ID, container number, or declaration number to track.",
        variant: "destructive",
      })
      return
    }

    setIsSearching(true)
    setHasSearched(true)
    setTrackingResults([])

    try {
      // Search across multiple entities
      const searchPromises = [
        // Search cargo
        fetch(`/api/cargo?search=${encodeURIComponent(searchTerm)}`)
          .then(res => res.json())
          .then(data => {
            if (data.success && data.data) {
              return data.data.map((item: any) => ({
                type: "cargo" as const,
                id: item.id,
                referenceNumber: item.id,
                description: item.description || "Cargo shipment",
                status: item.status || "pending",
                currentLocation: item.location || "Port",
                vesselName: item.vesselName || "N/A",
                customsStatus: item.customsStatus || "Pending",
                paymentStatus: item.paymentStatus || "Pending",
                workflowStatus: item.workflowStatus || "Pending",
                lastUpdated: item.updatedAt || item.createdAt || new Date().toISOString(),
                details: item,
              }))
            }
            return []
          })
          .catch(() => []),

        // Search containers
        fetch(`/api/containers?search=${encodeURIComponent(searchTerm)}`)
          .then(res => res.json())
          .then(data => {
            if (data.success && data.data) {
              return data.data.map((item: any) => ({
                type: "container" as const,
                id: item.id,
                referenceNumber: item.containerNumber,
                description: `Container ${item.containerNumber}`,
                status: item.status || "pending",
                currentLocation: item.location || "Yard",
                vesselName: item.vesselName || "N/A",
                lastUpdated: item.updatedAt || item.createdAt || new Date().toISOString(),
                details: item,
              }))
            }
            return []
          })
          .catch(() => []),

        // Search customs declarations
        fetch(`/api/customs?search=${encodeURIComponent(searchTerm)}`)
          .then(res => res.json())
          .then(data => {
            if (data.success && data.data) {
              return data.data.map((item: any) => ({
                type: "customs" as const,
                id: item.id,
                referenceNumber: item.declarationNumber || item.id,
                description: `Customs Declaration ${item.declarationNumber || item.id}`,
                status: item.status || "under_review",
                customsStatus: item.status || "Under Review",
                paymentStatus: item.paymentStatus || "Pending",
                lastUpdated: item.updatedAt || item.createdAt || new Date().toISOString(),
                details: item,
              }))
            }
            return []
          })
          .catch(() => []),

        // Search vessels (by IMO or name)
        fetch(`/api/vessels?search=${encodeURIComponent(searchTerm)}`)
          .then(res => res.json())
          .then(data => {
            if (data.success && data.data) {
              return data.data.map((item: any) => ({
                type: "vessel" as const,
                id: item.id,
                referenceNumber: item.imoNumber || item.name,
                description: `Vessel ${item.name}`,
                status: item.status || "expected",
                currentLocation: item.currentLocation || "At Sea",
                lastUpdated: item.updatedAt || item.createdAt || new Date().toISOString(),
                details: item,
              }))
            }
            return []
          })
          .catch(() => []),
      ]

      const results = await Promise.all(searchPromises)
      const allResults = results.flat()

      if (allResults.length === 0) {
        toast({
          title: "No Results Found",
          description: `No cargo, containers, customs declarations, or vessels found matching "${searchTerm}". Please check the reference number and try again.`,
          variant: "destructive",
        })
      } else {
        setTrackingResults(allResults)
        toast({
          title: "Search Complete",
          description: `Found ${allResults.length} result(s) matching your search.`,
        })
      }
    } catch (error) {
      console.error("Error searching:", error)
      toast({
        title: "Search Error",
        description: "An error occurred while searching. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSearching(false)
    }
  }

  const getStatusIcon = (status: string) => {
    const statusLower = status.toLowerCase()
    if (statusLower.includes("cleared") || statusLower.includes("approved") || statusLower.includes("completed")) {
      return <CheckCircle2 className="h-5 w-5 text-green-500" />
    } else if (statusLower.includes("pending") || statusLower.includes("under_review") || statusLower.includes("expected")) {
      return <Clock className="h-5 w-5 text-yellow-500" />
    } else if (statusLower.includes("rejected") || statusLower.includes("failed") || statusLower.includes("cancelled")) {
      return <XCircle className="h-5 w-5 text-red-500" />
    } else {
      return <AlertCircle className="h-5 w-5 text-muted-foreground" />
    }
  }

  const getStatusBadge = (status: string) => {
    const statusLower = status.toLowerCase()
    if (statusLower.includes("cleared") || statusLower.includes("approved") || statusLower.includes("completed")) {
      return <Badge variant="default" className="bg-green-500">Cleared</Badge>
    } else if (statusLower.includes("pending") || statusLower.includes("under_review")) {
      return <Badge variant="secondary">Pending</Badge>
    } else if (statusLower.includes("rejected") || statusLower.includes("failed")) {
      return <Badge variant="destructive">Rejected</Badge>
    } else {
      return <Badge variant="outline">{status.replace(/_/g, " ")}</Badge>
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "cargo":
        return <Package className="h-5 w-5 text-blue-500" />
      case "container":
        return <Package className="h-5 w-5 text-purple-500" />
      case "customs":
        return <FileCheck className="h-5 w-5 text-orange-500" />
      case "vessel":
        return <Ship className="h-5 w-5 text-green-500" />
      default:
        return <Package className="h-5 w-5 text-muted-foreground" />
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold">Track Status</h2>
        <p className="text-muted-foreground mt-1">Search and track your cargo, containers, customs declarations, and vessels</p>
      </div>

      {/* Search Section */}
      <Card>
        <CardHeader>
          <CardTitle>Search by Reference Number</CardTitle>
          <CardDescription>
            Enter a cargo ID, container number, customs declaration number, vessel IMO, or vessel name
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Enter reference number (e.g., C001, CONT-12345, DEC-2024-001, IMO1234567)"
                className="pl-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleSearch()
                  }
                }}
              />
            </div>
            <Button onClick={handleSearch} disabled={isSearching}>
              {isSearching ? "Searching..." : "Track"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Results Section */}
      {hasSearched && (
        <div className="space-y-4">
          {trackingResults.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Search className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No results found</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Try searching with a different reference number
                </p>
              </CardContent>
            </Card>
          ) : (
            trackingResults.map((result) => (
              <Card key={`${result.type}-${result.id}`}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      {getTypeIcon(result.type)}
                      <div>
                        <CardTitle className="text-lg">{result.description}</CardTitle>
                        <CardDescription className="mt-1">
                          Reference: {result.referenceNumber} • Type: {result.type.toUpperCase()}
                        </CardDescription>
                      </div>
                    </div>
                    {getStatusBadge(result.status)}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(result.status)}
                        <div>
                          <p className="text-sm font-medium">Status</p>
                          <p className="text-sm text-muted-foreground">{result.status.replace(/_/g, " ")}</p>
                        </div>
                      </div>
                      {result.currentLocation && (
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <p className="text-sm font-medium">Location</p>
                            <p className="text-sm text-muted-foreground">{result.currentLocation}</p>
                          </div>
                        </div>
                      )}
                      {result.vesselName && (
                        <div className="flex items-center gap-2">
                          <Ship className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <p className="text-sm font-medium">Vessel</p>
                            <p className="text-sm text-muted-foreground">{result.vesselName}</p>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="space-y-2">
                      {result.customsStatus && (
                        <div>
                          <p className="text-sm font-medium">Customs Status (ICUMS)</p>
                          <p className="text-sm text-muted-foreground">{result.customsStatus}</p>
                        </div>
                      )}
                      {result.paymentStatus && (
                        <div>
                          <p className="text-sm font-medium">Payment Status</p>
                          <p className="text-sm text-muted-foreground">{result.paymentStatus}</p>
                        </div>
                      )}
                      {result.workflowStatus && (
                        <div>
                          <p className="text-sm font-medium">Workflow Status</p>
                          <p className="text-sm text-muted-foreground">{result.workflowStatus}</p>
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-medium">Last Updated</p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(result.lastUpdated).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Additional Details */}
                  {result.details && (
                    <div className="mt-4 pt-4 border-t">
                      <details className="cursor-pointer">
                        <summary className="text-sm font-medium text-muted-foreground hover:text-foreground">
                          View Full Details
                        </summary>
                        <div className="mt-2 p-3 bg-muted rounded-md">
                          <pre className="text-xs overflow-auto">
                            {JSON.stringify(result.details, null, 2)}
                          </pre>
                        </div>
                      </details>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Help Section */}
      {!hasSearched && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              How to Track
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              <div>
                <p className="font-medium">Cargo Tracking</p>
                <p className="text-muted-foreground">Enter your cargo ID (e.g., C001, C002)</p>
              </div>
              <div>
                <p className="font-medium">Container Tracking</p>
                <p className="text-muted-foreground">Enter container number (e.g., CONT-12345, MSCU1234567)</p>
              </div>
              <div>
                <p className="font-medium">Customs Declaration Tracking</p>
                <p className="text-muted-foreground">Enter declaration number (e.g., DEC-2024-001, IMP-2024-001234)</p>
              </div>
              <div>
                <p className="font-medium">Vessel Tracking</p>
                <p className="text-muted-foreground">Enter vessel IMO number or vessel name</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

