import { type NextRequest, NextResponse } from "next/server"
import { getVessels, getCargo, getApprovals, getPayments, getCustomsEntries, getWorkflows } from "@/lib/db/queries"

function calculateTimeframeDays(timeframe: string): number {
  switch (timeframe) {
    case "1day": return 1
    case "7days": return 7
    case "30days": return 30
    case "90days": return 90
    case "1year": return 365
    default: return 7
  }
}

function getDateRange(timeframe: string): { start: Date; end: Date } {
  const days = calculateTimeframeDays(timeframe)
  const end = new Date()
  const start = new Date()
  start.setDate(start.getDate() - days)
  return { start, end }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const timeframe = searchParams.get("timeframe") || "7days"
    const type = searchParams.get("type")

    const { start, end } = getDateRange(timeframe)

    // Fetch all data
    const [vessels, cargo, approvals, payments, customsEntries, workflows] = await Promise.all([
      getVessels(),
      getCargo(),
      getApprovals(),
      getPayments(),
      getCustomsEntries(),
      getWorkflows(),
    ])

    // Filter by date range
    const filteredVessels = vessels.filter(v => {
      const date = new Date(v.arrivalDate)
      return date >= start && date <= end
    })

    const filteredCargo = cargo.filter(c => {
      if (!c.createdAt) return false
      const date = new Date(c.createdAt)
      return date >= start && date <= end
    })

    const filteredApprovals = approvals.filter(a => {
      const date = new Date(a.requestedAt)
      return date >= start && date <= end
    })

    const filteredPayments = payments.filter(p => {
      const date = new Date(p.paidAt)
      return date >= start && date <= end
    })

    const filteredCustoms = customsEntries.filter(c => {
      const date = new Date(c.declarationDate)
      return date >= start && date <= end
    })

    const filteredWorkflows = workflows.filter(w => {
      const date = new Date(w.createdAt)
      return date >= start && date <= end
    })

    // Calculate analytics
    const analytics = {
      vessels: {
        total: filteredVessels.length,
        byStatus: {
          pending: filteredVessels.filter(v => v.status === "pending").length,
          docked: filteredVessels.filter(v => v.status === "docked").length,
          cleared: filteredVessels.filter(v => v.status === "cleared").length,
          departed: filteredVessels.filter(v => v.status === "departed").length,
        },
      },
      cargo: {
        total: filteredCargo.length,
        byStatus: {
          pending_inspection: filteredCargo.filter(c => c.status === "pending_inspection").length,
          inspected: filteredCargo.filter(c => c.status === "inspected").length,
          cleared: filteredCargo.filter(c => c.status === "cleared").length,
          released: filteredCargo.filter(c => c.status === "released").length,
        },
        totalWeight: filteredCargo.reduce((sum, c) => sum + c.weight, 0),
        totalContainers: filteredCargo.reduce((sum, c) => sum + c.containerCount, 0),
      },
      approvals: {
        total: filteredApprovals.length,
        byStatus: {
          pending: filteredApprovals.filter(a => a.status === "pending").length,
          approved: filteredApprovals.filter(a => a.status === "approved").length,
          rejected: filteredApprovals.filter(a => a.status === "rejected").length,
          escalated: filteredApprovals.filter(a => a.status === "escalated").length,
        },
        averageProcessingTime: 0, // Would need to calculate from timestamps
      },
      payments: {
        total: filteredPayments.length,
        totalAmount: filteredPayments.reduce((sum, p) => sum + p.amount, 0),
        byStatus: {
          pending_verification: filteredPayments.filter(p => p.status === "pending_verification").length,
          verified: filteredPayments.filter(p => p.status === "verified").length,
          rejected: filteredPayments.filter(p => p.status === "rejected").length,
        },
        byMethod: {
          bank_transfer: filteredPayments.filter(p => p.paymentMethod === "bank_transfer").length,
          mobile_money: filteredPayments.filter(p => p.paymentMethod === "mobile_money").length,
          cash: filteredPayments.filter(p => p.paymentMethod === "cash").length,
          cheque: filteredPayments.filter(p => p.paymentMethod === "cheque").length,
        },
      },
      customs: {
        total: filteredCustoms.length,
        totalDuties: filteredCustoms.reduce((sum, c) => sum + c.dutyAmount + c.taxAmount, 0),
        byStatus: {
          submitted: filteredCustoms.filter(c => c.status === "submitted").length,
          under_review: filteredCustoms.filter(c => c.status === "under_review").length,
          approved: filteredCustoms.filter(c => c.status === "approved").length,
          rejected: filteredCustoms.filter(c => c.status === "rejected").length,
          cleared: filteredCustoms.filter(c => c.status === "cleared").length,
        },
        byRiskLevel: {
          low: filteredCustoms.filter(c => c.riskLevel === "low").length,
          medium: filteredCustoms.filter(c => c.riskLevel === "medium").length,
          high: filteredCustoms.filter(c => c.riskLevel === "high").length,
        },
      },
      workflows: {
        total: filteredWorkflows.length,
        byStatus: {
          pending: filteredWorkflows.filter(w => w.status === "pending").length,
          running: filteredWorkflows.filter(w => w.status === "running").length,
          completed: filteredWorkflows.filter(w => w.status === "completed").length,
          failed: filteredWorkflows.filter(w => w.status === "failed").length,
        },
      },
    }

    return NextResponse.json({
      success: true,
      data: analytics,
      metadata: {
        generatedAt: new Date().toISOString(),
        timeframe,
        type,
        dateRange: { start: start.toISOString(), end: end.toISOString() },
      },
    })
  } catch (error: any) {
    console.error("Error fetching analytics:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    // Export data for Power BI or external analytics
    const body = await request.json()
    const { exportFormat = "json", dateRange } = body

    // Fetch all data
    const [vessels, cargo, approvals, payments, customsEntries, workflows] = await Promise.all([
      getVessels(),
      getCargo(),
      getApprovals(),
      getPayments(),
      getCustomsEntries(),
      getWorkflows(),
    ])

    // Filter by date range if provided
    let filteredData = { vessels, cargo, approvals, payments, customsEntries, workflows }
    if (dateRange?.start && dateRange?.end) {
      const start = new Date(dateRange.start)
      const end = new Date(dateRange.end)
      filteredData = {
        vessels: vessels.filter(v => {
          const date = new Date(v.arrivalDate)
          return date >= start && date <= end
        }),
        cargo: cargo.filter(c => {
          if (!c.createdAt) return false
          const date = new Date(c.createdAt)
          return date >= start && date <= end
        }),
        approvals: approvals.filter(a => {
          const date = new Date(a.requestedAt)
          return date >= start && date <= end
        }),
        payments: payments.filter(p => {
          const date = new Date(p.paidAt)
          return date >= start && date <= end
        }),
        customsEntries: customsEntries.filter(c => {
          const date = new Date(c.declarationDate)
          return date >= start && date <= end
        }),
        workflows: workflows.filter(w => {
          const date = new Date(w.createdAt)
          return date >= start && date <= end
        }),
      }
    }

    const exportData = {
      metadata: {
        exportedAt: new Date().toISOString(),
        dateRange: dateRange || null,
        format: exportFormat,
      },
      analytics: {
        vessels: filteredData.vessels.length,
        cargo: filteredData.cargo.length,
        approvals: filteredData.approvals.length,
        payments: filteredData.payments.length,
        customsEntries: filteredData.customsEntries.length,
        workflows: filteredData.workflows.length,
      },
      data: filteredData,
    }

    return NextResponse.json({
      success: true,
      format: exportFormat,
      data: exportData,
      downloadUrl: `/exports/analytics_${Date.now()}.${exportFormat}`,
    })
  } catch (error: any) {
    console.error("Error exporting analytics:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
