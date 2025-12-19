import { type NextRequest, NextResponse } from "next/server"
import {
  getVessels,
  getCargo,
  getApprovals,
  getPayments,
  getCustomsEntries,
} from "@/lib/db/queries"
import { generateCSV, createCSVResponse, formatDateForExport, formatCurrencyForExport } from "@/lib/export-utils"
import { withRateLimit, strictRateLimit } from "@/lib/rate-limit"

async function exportHandler(request: NextRequest): Promise<NextResponse> {
  const { searchParams } = new URL(request.url)
  const type = searchParams.get("type") // vessels, cargo, approvals, payments, etc.
  const format = searchParams.get("format") || "csv" // csv, json
  const startDate = searchParams.get("startDate")
  const endDate = searchParams.get("endDate")

  let data: any[] = []
  let filename = "export"

  switch (type) {
    case "vessels": {
      const vessels = await getVessels()
      data = vessels.map((v) => ({
        ID: v.id,
        Name: v.name,
        "IMO Number": v.imoNumber,
        Flag: v.flag,
        Type: v.type,
        "Arrival Date": formatDateForExport(v.arrivalDate),
        Status: v.status,
        Berth: v.berthNumber || "N/A",
      }))
      filename = "vessels"
      break
    }

    case "cargo": {
      const cargo = await getCargo()
      data = cargo.map((c) => ({
        ID: c.id,
        Description: c.description,
        Type: c.type,
        Weight: `${c.weight.toLocaleString()} kg`,
        Containers: c.containerCount || "Bulk",
        Shipper: c.shipper,
        Consignee: c.consignee,
        Status: c.status.replace("_", " "),
        "Insurance Verified": c.insuranceVerified ? "Yes" : "No",
        "Bank Guarantee Verified": c.bankGuaranteeVerified ? "Yes" : "No",
        "Customs Cleared": c.customsCleared ? "Yes" : "No",
      }))
      filename = "cargo"
      break
    }

    case "approvals": {
      const approvals = await getApprovals()
      data = approvals.map((a) => ({
        ID: a.id,
        Type: a.type,
        "Reference ID": a.referenceId,
        "Requested At": formatDateForExport(a.requestedAt),
        Status: a.status,
        Level: a.level,
        "Next Approver": a.nextApprover || "N/A",
        Amount: a.amount ? formatCurrencyForExport(a.amount) : "N/A",
      }))
      filename = "approvals"
      break
    }

    case "payments": {
      const payments = await getPayments()
      data = payments.map((p) => ({
        ID: p.id,
        "Reference ID": p.referenceId,
        Type: p.type.replace("_", " "),
        Amount: formatCurrencyForExport(p.amount, p.currency),
        "Payment Method": p.paymentMethod.replace("_", " "),
        "Transaction ID": p.transactionId,
        Status: p.status.replace("_", " "),
        "Paid At": formatDateForExport(p.paidAt),
      }))
      filename = "payments"
      break
    }

    case "customs": {
      const customs = await getCustomsEntries()
      data = customs.map((ce) => ({
        ID: ce.id,
        "Declaration Number": ce.declarationNumber,
        Type: ce.declarationType,
        "HS Code": ce.hsCode,
        "Total Value": formatCurrencyForExport(ce.totalValue, ce.currency),
        "Duty Amount": formatCurrencyForExport(ce.dutyAmount, ce.currency),
        "Tax Amount": formatCurrencyForExport(ce.taxAmount, ce.currency),
        Status: ce.status.replace("_", " "),
        "Risk Level": ce.riskLevel,
        "Declaration Date": formatDateForExport(ce.declarationDate),
      }))
      filename = "customs"
      break
    }

    default:
      return NextResponse.json({ success: false, error: "Invalid export type" }, { status: 400 })
  }

  // Apply date filters if provided
  if (startDate && endDate) {
    // Filter logic would go here based on date fields
  }

  if (format === "csv") {
    const csvContent = generateCSV(data)
    const filenameWithExt = `${filename}_${Date.now()}.csv`
    return new NextResponse(csvContent, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="${filenameWithExt}"`,
      },
    })
  }

  // JSON format
  return NextResponse.json(
    {
      success: true,
      data,
      metadata: {
        type,
        count: data.length,
        exportedAt: new Date().toISOString(),
      },
    },
    {
      headers: {
        "Content-Disposition": `attachment; filename="${filename}_${Date.now()}.json"`,
      },
    }
  )
}

export const GET = withRateLimit(exportHandler, strictRateLimit)

