import { type NextRequest, NextResponse } from "next/server"
import { getVessels, getCargo, getApprovals, getPayments, getCustomsEntries } from "@/lib/db/queries"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get("type") || "daily"
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")

    const vessels = await getVessels()
    const cargo = await getCargo()
    const approvals = await getApprovals()
    const payments = await getPayments()
    const customsEntries = await getCustomsEntries()

  let filteredVessels = vessels
  let filteredCargo = cargo
  let filteredApprovals = approvals
  let filteredPayments = payments
  let filteredCustoms = customsEntries

  // Apply date filters if provided
  if (startDate && endDate) {
    const start = new Date(startDate)
    const end = new Date(endDate)
    end.setHours(23, 59, 59, 999)

    filteredVessels = vessels.filter((v) => {
      const arrivalDate = new Date(v.arrivalDate)
      return arrivalDate >= start && arrivalDate <= end
    })

    filteredApprovals = approvals.filter((a) => {
      const requestedAt = new Date(a.requestedAt)
      return requestedAt >= start && requestedAt <= end
    })

    filteredPayments = payments.filter((p) => {
      const paidAt = new Date(p.paidAt)
      return paidAt >= start && paidAt <= end
    })

    filteredCustoms = customsEntries.filter((ce) => {
      const declarationDate = new Date(ce.declarationDate)
      return declarationDate >= start && declarationDate <= end
    })
  }

  const report = {
    type,
    generatedAt: new Date().toISOString(),
    dateRange: startDate && endDate ? { start: startDate, end: endDate } : null,
    summary: {
      vessels: {
        total: filteredVessels.length,
        docked: filteredVessels.filter((v) => v.status === "docked").length,
        cleared: filteredVessels.filter((v) => v.status === "cleared").length,
        pending: filteredVessels.filter((v) => v.status === "pending").length,
      },
      cargo: {
        total: filteredCargo.length,
        cleared: filteredCargo.filter((c) => c.status === "cleared").length,
        pending: filteredCargo.filter((c) => c.status === "pending_inspection").length,
      },
      approvals: {
        total: filteredApprovals.length,
        approved: filteredApprovals.filter((a) => a.status === "approved").length,
        pending: filteredApprovals.filter((a) => a.status === "pending").length,
        rejected: filteredApprovals.filter((a) => a.status === "rejected").length,
      },
      payments: {
        total: filteredPayments.length,
        verified: filteredPayments.filter((p) => p.status === "verified").length,
        pending: filteredPayments.filter((p) => p.status === "pending_verification").length,
        totalAmount: filteredPayments
          .filter((p) => p.status === "verified")
          .reduce((sum, p) => sum + p.amount, 0),
      },
      customs: {
        total: filteredCustoms.length,
        cleared: filteredCustoms.filter((ce) => ce.status === "cleared").length,
        underReview: filteredCustoms.filter((ce) => ce.status === "under_review").length,
        totalDuties: filteredCustoms.reduce((sum, ce) => sum + ce.dutyAmount + ce.taxAmount, 0),
      },
    },
    details: {
      vessels: filteredVessels,
      cargo: filteredCargo,
      approvals: filteredApprovals,
      payments: filteredPayments,
      customsEntries: filteredCustoms,
    },
  }

  return NextResponse.json({ success: true, data: report })
  } catch (error: any) {
    console.error("Error generating report:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
  const body = await request.json()
  const { format = "json", type = "daily", startDate, endDate } = body

  // Generate report
  const reportResponse = await fetch(
    `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/reports?type=${type}&startDate=${startDate || ""}&endDate=${endDate || ""}`,
  )
  const reportData = await reportResponse.json()

  if (format === "pdf" || format === "excel" || format === "csv") {
    try {
      const { ReportExporter } = await import("@/lib/export/report-exporter")
      const exportResult = await ReportExporter.export({
        format: format as "pdf" | "excel" | "csv",
        reportData: reportData.data,
        filename: `report_${type}_${Date.now()}`,
      })

      // Return base64 encoded content for download
      return NextResponse.json({
        success: true,
        message: `Report exported to ${format.toUpperCase()}`,
        format,
        filename: exportResult.filename,
        content: exportResult.content,
        mimeType: exportResult.mimeType,
        downloadUrl: `/api/reports/download?file=${encodeURIComponent(exportResult.filename)}&content=${encodeURIComponent(exportResult.content)}&mimeType=${encodeURIComponent(exportResult.mimeType)}`,
      })
    } catch (error: any) {
      console.error("Export error:", error)
      return NextResponse.json({
        success: false,
        error: `Failed to export report: ${error.message}`,
      }, { status: 500 })
    }
  }

  return NextResponse.json({
    success: true,
    format,
    data: reportData.data,
  })
  } catch (error: any) {
    console.error("Error generating report export:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

