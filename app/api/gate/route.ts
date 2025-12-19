import { type NextRequest, NextResponse } from "next/server"
import { getGateTransactions, createGateTransaction, getGateTransaction, updateGateTransaction } from "@/lib/db/queries"
import { GateOperations } from "@/lib/gate/gate-operations"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const timeRange = (searchParams.get("timeRange") || "today") as "today" | "week" | "month"
    const gateNumber = searchParams.get("gateNumber")

    const transactions = await getGateTransactions({
      gateNumber: gateNumber || undefined,
      timeRange,
    })

    const stats = GateOperations.getGateStats(transactions, timeRange)

    return NextResponse.json({
      success: true,
      data: transactions,
      stats,
    })
  } catch (error: any) {
    console.error("Error fetching gate transactions:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const processed = GateOperations.processTransaction({
      gateNumber: body.gateNumber || "GATE-01",
      gateType: body.gateType || "main",
      direction: body.direction || "entry",
      vehicleNumber: body.vehicleNumber,
      vehicleType: body.vehicleType,
      driverName: body.driverName,
      driverId: body.driverId,
      company: body.company,
      containerNumbers: body.containerNumbers,
      cargoReference: body.cargoReference,
      purpose: body.purpose || "delivery",
      gateOfficer: body.gateOfficer || "system",
      notes: body.notes,
    })

    const transaction = await createGateTransaction(processed)

    return NextResponse.json({
      success: true,
      message: "Gate transaction recorded",
      data: transaction,
    })
  } catch (error: any) {
    console.error("Error creating gate transaction:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")
    const body = await request.json()

    if (!id) {
      return NextResponse.json({ success: false, error: "Transaction ID required" }, { status: 400 })
    }

    const transaction = await getGateTransaction(id)
    if (!transaction) {
      return NextResponse.json({ success: false, error: "Transaction not found" }, { status: 404 })
    }

    const updated = await updateGateTransaction(id, body)
    if (!updated) {
      return NextResponse.json({ success: false, error: "Failed to update transaction" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: "Gate transaction updated successfully",
      data: updated,
    })
  } catch (error: any) {
    console.error("Error updating gate transaction:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ success: false, error: "Transaction ID required" }, { status: 400 })
    }

    // Get transaction before deleting
    const transaction = await getGateTransaction(id)
    if (!transaction) {
      return NextResponse.json({ success: false, error: "Transaction not found" }, { status: 404 })
    }

    // Delete from database
    const supabase = await createClient()
    const { error } = await supabase.from('gate_transactions').delete().eq('id', id)

    if (error) throw error

    return NextResponse.json({
      success: true,
      message: "Gate transaction deleted successfully",
      data: transaction,
    })
  } catch (error: any) {
    console.error("Error deleting gate transaction:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

