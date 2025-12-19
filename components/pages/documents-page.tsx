"use client"

import type React from "react"

import { useState, useEffect } from "react"
import type { User } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FileText, Upload, CheckCircle, XCircle, Eye } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

interface DocumentsPageProps {
  user: User
}

export function DocumentsPage({ user }: DocumentsPageProps) {
  const [documents, setDocuments] = useState<any[]>([])
  const [filterType, setFilterType] = useState<string>("all")
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false)

  useEffect(() => {
    fetch('/api/documents')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setDocuments(data.data || [])
        }
      })
      .catch(err => console.error('Failed to fetch documents:', err))
  }, [])

  const filteredDocuments = filterType === "all" ? documents : documents.filter((d) => d.referenceType === filterType)

  const handleUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    const fileInput = formData.get("file") as File

    if (!fileInput || fileInput.size === 0) {
      alert("Please select a file to upload")
      return
    }

    // Create FormData for file upload
    const uploadFormData = new FormData()
    uploadFormData.append("file", fileInput)
    uploadFormData.append("referenceId", formData.get("referenceId") as string)
    uploadFormData.append("referenceType", formData.get("referenceType") as string)
    uploadFormData.append("uploadedBy", user.id)
    uploadFormData.append("documentType", formData.get("type") as string)

    try {
      const response = await fetch("/api/documents/upload", {
        method: "POST",
        body: uploadFormData,
      })

      const result = await response.json()

      if (response.ok && result.success) {
        // Refresh documents
        fetch('/api/documents')
          .then(res => res.json())
          .then(data => {
            if (data.success) {
              setDocuments(data.data || [])
            }
          })
        setUploadDialogOpen(false)
        alert("Document uploaded successfully")
      } else {
        alert(result.error || "Failed to upload document")
      }
    } catch (error) {
      console.error("Upload error:", error)
      alert("Failed to upload document. Please try again.")
    }
  }

  const handleVerify = async (id: string) => {
    const response = await fetch(`/api/documents?id=${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ verified: true }),
    })

    if (response.ok) {
      // Refresh documents
      fetch('/api/documents')
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setDocuments(data.data || [])
          }
        })
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold">Document Management</h2>
          <p className="text-muted-foreground mt-1">Upload and manage port operation documents</p>
        </div>
        <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Upload className="h-4 w-4 mr-2" />
              Upload Document
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Upload New Document</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <Label htmlFor="file">Select File</Label>
                <Input id="file" name="file" type="file" required accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png" />
                <p className="text-xs text-muted-foreground mt-1">Max file size: 10MB</p>
              </div>
              <div>
                <Label htmlFor="type">Document Type</Label>
                <Select name="type" required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bill_of_lading">Bill of Lading</SelectItem>
                    <SelectItem value="cargo_manifest">Cargo Manifest</SelectItem>
                    <SelectItem value="commercial_invoice">Commercial Invoice</SelectItem>
                    <SelectItem value="packing_list">Packing List</SelectItem>
                    <SelectItem value="insurance_policy">Insurance Policy</SelectItem>
                    <SelectItem value="bank_guarantee">Bank Guarantee</SelectItem>
                    <SelectItem value="customs_declaration">Customs Declaration</SelectItem>
                    <SelectItem value="inspection_report">Inspection Report</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="referenceType">Reference Type</Label>
                <Select name="referenceType" required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select reference" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="vessel">Vessel</SelectItem>
                    <SelectItem value="cargo">Cargo</SelectItem>
                    <SelectItem value="approval">Approval</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="referenceId">Reference ID</Label>
                <Input id="referenceId" name="referenceId" placeholder="V001, C001, etc." required />
              </div>
              <Button type="submit" className="w-full">
                Upload
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-2">
        <Label>Filter by type:</Label>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Documents</SelectItem>
            <SelectItem value="vessel">Vessel Documents</SelectItem>
            <SelectItem value="cargo">Cargo Documents</SelectItem>
            <SelectItem value="approval">Approval Documents</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredDocuments.map((doc) => (
          <Card key={doc.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-chart-1" />
                  <CardTitle className="text-base">{doc.name}</CardTitle>
                </div>
                {doc.verified ? (
                  <CheckCircle className="h-5 w-5 text-green-600" />
                ) : (
                  <XCircle className="h-5 w-5 text-muted-foreground" />
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1 text-sm">
                <p className="text-muted-foreground">Type: {doc.type}</p>
                <p className="text-muted-foreground">
                  Reference: {doc.referenceType} - {doc.referenceId}
                </p>
                <p className="text-muted-foreground">Uploaded: {new Date(doc.uploadedAt).toLocaleDateString()}</p>
              </div>
              <Badge variant={doc.verified ? "default" : "outline"}>
                {doc.verified ? "Verified" : "Pending Verification"}
              </Badge>
              <div className="flex gap-2 pt-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1 bg-transparent"
                  onClick={() => window.open(doc.url, "_blank")}
                >
                  <Eye className="h-3 w-3 mr-1" />
                  View
                </Button>
                {!doc.verified && (
                  <Button size="sm" onClick={() => handleVerify(doc.id)} className="flex-1">
                    Verify
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredDocuments.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No documents found</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
