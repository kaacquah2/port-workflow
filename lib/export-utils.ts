/**
 * Export utilities for generating PDF and Excel files
 */

export interface ExportOptions {
  format: "pdf" | "excel" | "csv"
  filename?: string
  data: any[]
  columns?: Array<{
    key: string
    label: string
    width?: number
  }>
  title?: string
}

/**
 * Generate CSV content from data
 */
export function generateCSV(data: any[], columns?: ExportOptions["columns"]): string {
  if (!columns && data.length > 0) {
    columns = Object.keys(data[0]).map((key) => ({ key, label: key }))
  }

  if (!columns || columns.length === 0) {
    return ""
  }

  // Header row
  const header = columns.map((col) => `"${col.label}"`).join(",")

  // Data rows
  const rows = data.map((row) =>
    columns!
      .map((col) => {
        const value = row[col.key]
        // Escape quotes and wrap in quotes
        return `"${String(value || "").replace(/"/g, '""')}"`
      })
      .join(",")
  )

  return [header, ...rows].join("\n")
}

/**
 * Generate Excel-like JSON structure (for client-side Excel generation)
 */
export function generateExcelJSON(data: any[], columns?: ExportOptions["columns"]): any {
  if (!columns && data.length > 0) {
    columns = Object.keys(data[0]).map((key) => ({ key, label: key }))
  }

  return {
    sheets: [
      {
        name: "Sheet1",
        columns: columns || [],
        data: data,
      },
    ],
  }
}

/**
 * Create download response for CSV
 */
export function createCSVResponse(csvContent: string, filename: string = "export.csv"): Response {
  return new Response(csvContent, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  })
}

/**
 * Create download response for JSON (Excel alternative)
 */
export function createJSONResponse(data: any, filename: string = "export.json") {
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  })
}

/**
 * Format date for export
 */
export function formatDateForExport(date: string | Date): string {
  const d = typeof date === "string" ? new Date(date) : date
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
}

/**
 * Format currency for export
 */
export function formatCurrencyForExport(amount: number, currency: string = "GHS"): string {
  return `${currency} ${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

