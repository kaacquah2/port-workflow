import { type NextRequest, NextResponse } from "next/server"
import { getBerths, getBerth, createBerth, updateBerth } from "@/lib/db/queries"
import { createClient } from "@/lib/supabase/server"
import { IntegrationManager } from "@/lib/integrations/integration-manager"
import { parsePagination, paginateData } from "@/lib/pagination"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")
    const status = searchParams.get("status")
    const type = searchParams.get("type")
    const available = searchParams.get("available")

    if (id) {
      const berth = await getBerth(id)
      if (!berth) {
        return NextResponse.json({ success: false, error: "Berth not found" }, { status: 404 })
      }
      return NextResponse.json({ success: true, data: berth })
    }

    const search = searchParams.get("search")

    let berths = await getBerths({
      status: available === "true" ? "available" : status || undefined,
    })

    // Apply filters
    if (type) {
      berths = berths.filter((b) => b.type === type)
    }
    if (search) {
      const searchLower = search.toLowerCase()
      berths = berths.filter(
        (b) =>
          b.number.toLowerCase().includes(searchLower) ||
          (b.name && b.name.toLowerCase().includes(searchLower))
      )
    }

    // Apply pagination
    const paginationParams = parsePagination(request)
    const result = paginateData(berths, paginationParams)

    return NextResponse.json({ success: true, ...result })
  } catch (error: any) {
    console.error("Error fetching berths:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { number, name, type, length, depth, capacity } = body

    if (!number || !type || !length || !depth) {
      return NextResponse.json({ success: false, error: "Missing required fields" }, { status: 400 })
    }

    const berth = await createBerth({
      number,
      name,
      type,
      length,
      depth,
      status: "available",
      capacity: capacity || 5000,
    })

    return NextResponse.json({
      success: true,
      message: "Berth created successfully",
      data: berth,
    })
  } catch (error: any) {
    console.error("Error creating berth:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")
    const body = await request.json()

    if (!id) {
      return NextResponse.json({ success: false, error: "Berth ID required" }, { status: 400 })
    }

    // Handle special actions
    if (body.action === "assign" && body.vesselId) {
      // Get port charges from GPHA Core if integration is enabled
      let portCharges = null
      if (IntegrationManager.isEnabled("gpha_core")) {
        try {
          const gphaService = IntegrationManager.getGPHACoreService()
          const charges = await gphaService.calculatePortCharges(
            body.vesselId,
            ["berth", "pilotage", "wharfage"],
            {}
          )
          const totalAmount = charges.reduce((sum, charge) => sum + charge.amount, 0)
          portCharges = { charges, totalAmount }
          console.log(`[GPHA Core] Calculated port charges for berth ${id}:`, totalAmount)
        } catch (error) {
          console.error("[GPHA Core] Failed to calculate port charges:", error)
          // Continue with berth assignment even if GPHA Core fails
        }
      }

      const berth = await updateBerth(id, {
        vesselId: body.vesselId,
        status: "occupied",
        assignedAt: new Date().toISOString(),
      })
      if (!berth) {
        return NextResponse.json({ success: false, error: "Berth not found" }, { status: 404 })
      }
      return NextResponse.json({
        success: true,
        message: "Berth assigned successfully",
        data: {
          ...berth,
          portCharges: portCharges || null,
        },
      })
    }

    if (body.action === "release") {
      const berth = await updateBerth(id, {
        vesselId: undefined,
        status: "available",
        releasedAt: new Date().toISOString(),
      })
      if (!berth) {
        return NextResponse.json({ success: false, error: "Berth not found" }, { status: 404 })
      }
      return NextResponse.json({ success: true, message: "Berth released successfully", data: berth })
    }

    // Regular update
    const berth = await updateBerth(id, body)

    if (!berth) {
      return NextResponse.json({ success: false, error: "Berth not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true, message: "Berth updated successfully", data: berth })
  } catch (error: any) {
    console.error("Error updating berth:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ success: false, error: "Berth ID required" }, { status: 400 })
    }

    // Get berth before deleting
    const berth = await getBerth(id)
    if (!berth) {
      return NextResponse.json({ success: false, error: "Berth not found" }, { status: 404 })
    }

    // Delete from database
    const supabase = await createClient()
    const { error } = await supabase.from('berths').delete().eq('id', id)

    if (error) throw error

    return NextResponse.json({ success: true, message: "Berth deleted successfully", data: berth })
  } catch (error: any) {
    console.error("Error deleting berth:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

