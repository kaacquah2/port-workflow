import { type NextRequest, NextResponse } from "next/server"
import { getEquipment, getEquipmentItem, createEquipment, updateEquipment } from "@/lib/db/queries"
import { EquipmentTracker } from "@/lib/equipment/equipment-tracker"
import { parsePagination, paginateData } from "@/lib/pagination"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")
    const type = searchParams.get("type")
    const status = searchParams.get("status")

    if (id) {
      const item = await getEquipmentItem(id)
      if (!item) {
        return NextResponse.json({ success: false, error: "Equipment not found" }, { status: 404 })
      }
      return NextResponse.json({ success: true, data: item })
    }

    const search = searchParams.get("search")
    const location = searchParams.get("location")

    let equipment = await getEquipment({
      type: type || undefined,
      status: status || undefined,
    })

    // Apply additional filters
    if (location) {
      equipment = equipment.filter((e) => e.location === location)
    }
    if (search) {
      const searchLower = search.toLowerCase()
      equipment = equipment.filter(
        (e) =>
          e.equipmentNumber.toLowerCase().includes(searchLower) ||
          (e.name && e.name.toLowerCase().includes(searchLower))
      )
    }

    const stats = EquipmentTracker.getEquipmentStats(equipment)

    // Apply pagination
    const paginationParams = parsePagination(request)
    const result = paginateData(equipment, paginationParams)

    return NextResponse.json({
      success: true,
      ...result,
      stats,
    })
  } catch (error: any) {
    console.error("Error fetching equipment:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { equipmentNumber, name, type, location } = body

    if (!equipmentNumber || !name || !type) {
      return NextResponse.json({ success: false, error: "Missing required fields" }, { status: 400 })
    }

    const equipment = await createEquipment({
      equipmentNumber,
      name,
      type,
      status: "available",
      location,
      utilization: 0,
      totalHours: 0,
    })

    return NextResponse.json({
      success: true,
      message: "Equipment created successfully",
      data: equipment,
    })
  } catch (error: any) {
    console.error("Error creating equipment:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")
    const body = await request.json()

    if (!id) {
      return NextResponse.json({ success: false, error: "Equipment ID required" }, { status: 400 })
    }

    const equipment = await getEquipmentItem(id)
    if (!equipment) {
      return NextResponse.json({ success: false, error: "Equipment not found" }, { status: 404 })
    }

    if (body.status) {
      const updated = await updateEquipment(id, {
        status: body.status,
        location: body.location,
        operator: body.operator,
        currentTask: body.currentTask,
      })
      return NextResponse.json({ success: true, data: updated })
    }

    const updated = await updateEquipment(id, body)
    if (!updated) {
      return NextResponse.json({ success: false, error: "Equipment not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: updated })
  } catch (error: any) {
    console.error("Error updating equipment:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ success: false, error: "Equipment ID required" }, { status: 400 })
    }

    // Get equipment before deleting
    const equipment = await getEquipmentItem(id)
    if (!equipment) {
      return NextResponse.json({ success: false, error: "Equipment not found" }, { status: 404 })
    }

    // Delete from database
    const { createClient } = await import("@/lib/supabase/server")
    const supabase = await createClient()
    const { error } = await supabase.from('equipment').delete().eq('id', id)

    if (error) throw error

    return NextResponse.json({
      success: true,
      message: "Equipment deleted successfully",
      data: equipment,
    })
  } catch (error: any) {
    console.error("Error deleting equipment:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

