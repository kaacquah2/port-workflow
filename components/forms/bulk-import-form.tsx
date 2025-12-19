"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Upload, FileText, Download, Loader2, CheckCircle, XCircle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface BulkImportFormProps {
  entityType: "vessel" | "cargo" | "approval" | "customs"
  onImport: (data: any[]) => Promise<void>
  onCancel?: () => void
  templateUrl?: string
}

export function BulkImportForm({ entityType, onImport, onCancel, templateUrl }: BulkImportFormProps) {
  const [file, setFile] = useState<File | null>(null)
  const [importing, setImporting] = useState(false)
  const [preview, setPreview] = useState<any[]>([])
  const [errors, setErrors] = useState<string[]>([])
  const { toast } = useToast()

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (!selectedFile) return

    setFile(selectedFile)
    setErrors([])
    setPreview([])

    try {
      const text = await selectedFile.text()
      let data: any[] = []

      if (selectedFile.name.endsWith(".json")) {
        data = JSON.parse(text)
      } else if (selectedFile.name.endsWith(".csv")) {
        data = parseCSV(text)
      } else {
        throw new Error("Unsupported file format. Please use CSV or JSON.")
      }

      // Validate data structure
      const validationErrors = validateData(data, entityType)
      if (validationErrors.length > 0) {
        setErrors(validationErrors)
        toast({
          title: "Validation Errors",
          description: `Found ${validationErrors.length} errors in the file.`,
          variant: "destructive",
        })
      } else {
        setPreview(data.slice(0, 5)) // Show first 5 rows
        toast({
          title: "File Loaded",
          description: `Loaded ${data.length} records. Ready to import.`,
        })
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to parse file.",
        variant: "destructive",
      })
      setFile(null)
    }
  }

  const parseCSV = (text: string): any[] => {
    const lines = text.split("\n").filter((line) => line.trim())
    if (lines.length === 0) return []

    const headers = lines[0].split(",").map((h) => h.trim())
    const rows: any[] = []

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(",").map((v) => v.trim())
      const row: any = {}
      headers.forEach((header, index) => {
        row[header] = values[index] || ""
      })
      rows.push(row)
    }

    return rows
  }

  const validateData = (data: any[], type: string): string[] => {
    const errors: string[] = []
    
    if (!Array.isArray(data) || data.length === 0) {
      errors.push("File must contain an array of records")
      return errors
    }

    // Type-specific validation
    data.forEach((record, index) => {
      if (type === "vessel") {
        if (!record.name) errors.push(`Row ${index + 1}: Missing vessel name`)
        if (!record.imoNumber) errors.push(`Row ${index + 1}: Missing IMO number`)
      } else if (type === "cargo") {
        if (!record.description) errors.push(`Row ${index + 1}: Missing description`)
        if (!record.vesselId) errors.push(`Row ${index + 1}: Missing vessel ID`)
      }
    })

    return errors
  }

  const handleImport = async () => {
    if (!file || errors.length > 0) return

    setImporting(true)
    try {
      const text = await file.text()
      let data: any[] = []

      if (file.name.endsWith(".json")) {
        data = JSON.parse(text)
      } else {
        data = parseCSV(text)
      }

      await onImport(data)
      toast({
        title: "Import Successful",
        description: `Successfully imported ${data.length} records.`,
      })
      setFile(null)
      setPreview([])
    } catch (error: any) {
      toast({
        title: "Import Failed",
        description: error.message || "Failed to import data.",
        variant: "destructive",
      })
    } finally {
      setImporting(false)
    }
  }

  const downloadTemplate = () => {
    // Generate template based on entity type
    const templates: Record<string, any[]> = {
      vessel: [
        { name: "MV Example", imoNumber: "1234567", flag: "Liberia", type: "Container", arrivalDate: "2024-01-01", eta: "2024-01-01T10:00:00" },
      ],
      cargo: [
        { vesselId: "vessel-id", description: "Example Cargo", type: "container", weight: 1000, containerCount: 1, shipper: "Shipper Co", consignee: "Consignee Co" },
      ],
    }

    const template = templates[entityType] || []
    const blob = new Blob([JSON.stringify(template, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${entityType}_template.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Bulk Import {entityType.charAt(0).toUpperCase() + entityType.slice(1)}</CardTitle>
        <CardDescription>Import multiple records from a CSV or JSON file</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="file">Select File (CSV or JSON)</Label>
          <Input
            id="file"
            type="file"
            accept=".csv,.json"
            onChange={handleFileSelect}
            disabled={importing}
          />
        </div>

        <div className="flex gap-2">
          <Button variant="outline" onClick={downloadTemplate} type="button">
            <Download className="mr-2 h-4 w-4" />
            Download Template
          </Button>
        </div>

        {errors.length > 0 && (
          <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-md p-3">
            <div className="flex items-center gap-2 mb-2">
              <XCircle className="h-4 w-4 text-red-600" />
              <span className="font-semibold text-red-800 dark:text-red-200">Validation Errors</span>
            </div>
            <ul className="list-disc list-inside text-sm text-red-700 dark:text-red-300 space-y-1">
              {errors.slice(0, 10).map((error, i) => (
                <li key={i}>{error}</li>
              ))}
              {errors.length > 10 && <li>... and {errors.length - 10} more errors</li>}
            </ul>
          </div>
        )}

        {preview.length > 0 && (
          <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-md p-3">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span className="font-semibold text-green-800 dark:text-green-200">Preview (First 5 records)</span>
            </div>
            <pre className="text-xs overflow-auto max-h-40">
              {JSON.stringify(preview, null, 2)}
            </pre>
          </div>
        )}

        <div className="flex justify-end gap-2">
          {onCancel && (
            <Button variant="outline" onClick={onCancel} disabled={importing}>
              Cancel
            </Button>
          )}
          <Button
            onClick={handleImport}
            disabled={!file || importing || errors.length > 0}
          >
            {importing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Importing...
              </>
            ) : (
              <>
                <Upload className="mr-2 h-4 w-4" />
                Import {file ? `${preview.length > 0 ? "All" : ""} Records` : ""}
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

