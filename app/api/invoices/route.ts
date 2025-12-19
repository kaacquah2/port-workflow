import { type NextRequest, NextResponse } from "next/server"
import { getInvoices, getInvoice, createInvoice, updateInvoice } from "@/lib/db/queries"
import { InvoiceGenerator } from "@/lib/billing/invoice-generator"
import { createClient } from "@/lib/supabase/server"
import { parsePagination, paginateData } from "@/lib/pagination"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")
    const referenceId = searchParams.get("referenceId")
    const referenceType = searchParams.get("referenceType")
    const status = searchParams.get("status")
    const organizationId = searchParams.get("organizationId")

    if (id) {
      const invoice = await getInvoice(id)
      if (!invoice) {
        return NextResponse.json({ success: false, error: "Invoice not found" }, { status: 404 })
      }
      return NextResponse.json({ success: true, data: invoice })
    }

    const search = searchParams.get("search")
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")

    let invoices = await getInvoices({
      referenceId: referenceId || undefined,
      referenceType: referenceType || undefined,
      status: status || undefined,
      organizationId: organizationId || undefined,
    })

    // Apply additional filters
    if (search) {
      const searchLower = search.toLowerCase()
      invoices = invoices.filter(
        (i) =>
          i.invoiceNumber.toLowerCase().includes(searchLower) ||
          (i.referenceId && i.referenceId.toLowerCase().includes(searchLower))
      )
    }
    if (startDate && endDate) {
      const start = new Date(startDate)
      const end = new Date(endDate)
      end.setHours(23, 59, 59, 999)
      invoices = invoices.filter((i) => {
        const invoiceDate = new Date(i.issuedDate)
        return invoiceDate >= start && invoiceDate <= end
      })
    }

    // Sort by issued date (newest first)
    invoices.sort((a, b) => new Date(b.issuedDate).getTime() - new Date(a.issuedDate).getTime())

    // Apply pagination
    const paginationParams = parsePagination(request)
    const result = paginateData(invoices, paginationParams)

    return NextResponse.json({
      success: true,
      ...result,
    })
  } catch (error: any) {
    console.error("Error fetching invoices:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const body = await request.json()
  const { type, referenceId, ...params } = body

  let invoice

  try {
    switch (type) {
      case "vessel":
        invoice = InvoiceGenerator.generateVesselInvoice(
          referenceId,
          params.vesselName || "Unknown Vessel",
          params.organizationId || "",
          params.organizationName || "Unknown Organization",
          params.daysAtBerth || 1
        )
        break

      case "cargo":
        invoice = InvoiceGenerator.generateCargoInvoice(
          referenceId,
          params.cargoDescription || "Cargo",
          params.organizationId || "",
          params.organizationName || "Unknown Organization",
          params.weight || 0,
          params.containerCount
        )
        break

      case "customs":
        invoice = InvoiceGenerator.generateCustomsInvoice(
          referenceId,
          params.declarationNumber || "N/A",
          params.organizationId || "",
          params.organizationName || "Unknown Organization"
        )
        break

      default:
        return NextResponse.json(
          {
            success: false,
            error: "Invalid invoice type. Must be 'vessel', 'cargo', or 'customs'",
          },
          { status: 400 }
        )
    }

    // Save invoice to database
    const savedInvoice = await createInvoice(invoice)

    return NextResponse.json({
      success: true,
      message: "Invoice generated successfully",
      data: savedInvoice,
    })
  } catch (error) {
    console.error("Invoice generation error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to generate invoice",
      },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")
    const body = await request.json()

    if (!id) {
      return NextResponse.json({ success: false, error: "Invoice ID required" }, { status: 400 })
    }

    const invoice = await updateInvoice(id, body)

    if (!invoice) {
      return NextResponse.json({ success: false, error: "Invoice not found" }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      message: "Invoice updated successfully",
      data: invoice,
    })
  } catch (error: any) {
    console.error("Error updating invoice:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ success: false, error: "Invoice ID required" }, { status: 400 })
    }

    // Get invoice before deleting
    const invoice = await getInvoice(id)
    if (!invoice) {
      return NextResponse.json({ success: false, error: "Invoice not found" }, { status: 404 })
    }

    // Delete invoice items first (if they exist)
    const supabase = await createClient()
    await supabase.from('invoice_items').delete().eq('invoice_id', id)

    // Delete invoice
    const { error } = await supabase.from('invoices').delete().eq('id', id)

    if (error) throw error

    return NextResponse.json({
      success: true,
      message: "Invoice deleted successfully",
      data: invoice,
    })
  } catch (error: any) {
    console.error("Error deleting invoice:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

