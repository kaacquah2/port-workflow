import { type NextRequest, NextResponse } from "next/server"
import { AdvancedReportGenerator, type ReportExecution, type ReportTemplate } from "@/lib/reports/advanced-reporting"
import { getVessels, getCargo, getCustomsEntries, getPayments, getContainers, getInvoices } from "@/lib/db/queries"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { templateId, name, type, query, format, columns, parameters } = body

    if (!name || !type || !query || !format) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields: name, type, query, format",
        },
        { status: 400 }
      )
    }

    // Fetch data from Supabase
    const [vessels, cargo, customs, payments, containers, invoices] = await Promise.all([
      getVessels(),
      getCargo(),
      getCustomsEntries(),
      getPayments(),
      getContainers(),
      getInvoices(),
    ])

    const dataSource = {
      vessels,
      cargo,
      containers,
      customs,
      invoices,
      payments,
    }

    const execution = await AdvancedReportGenerator.generateReport(
      {
        templateId,
        name,
        type,
        query,
        format,
        columns,
        parameters,
      },
      dataSource
    )

    return NextResponse.json({
      success: true,
      data: execution,
    })
  } catch (error: any) {
    console.error("Report generation error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Report generation failed",
        details: error.message,
      },
      { status: 500 }
    )
  }
}

