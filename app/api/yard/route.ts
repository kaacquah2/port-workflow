import { type NextRequest, NextResponse } from "next/server"
import { getYardSlots, getYardSlot, createYardSlot, updateYardSlot } from "@/lib/db/queries"
import { YardManager } from "@/lib/yard/yard-manager"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const zone = searchParams.get("zone")
    const status = searchParams.get("status")

    const slots = await getYardSlots({
      zone: zone || undefined,
      status: status || undefined,
    })

    const utilization = YardManager.calculateUtilization(slots)

    return NextResponse.json({
      success: true,
      data: slots,
      utilization,
    })
  } catch (error: any) {
    console.error("Error fetching yard slots:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action, containerId, containerNumber, slotId, zoneType } = body

    if (action === "allocate") {
      const slots = await getYardSlots({ status: "available" })
      const availableSlot = YardManager.findAvailableSlot(slots, "container", zoneType)
      
      if (!availableSlot) {
        return NextResponse.json({ success: false, error: "No available slots" }, { status: 400 })
      }

      const allocated = YardManager.allocateSlot(availableSlot, containerId, containerNumber)
      const updated = await updateYardSlot(availableSlot.id, allocated)

      if (!updated) {
        return NextResponse.json({ success: false, error: "Failed to update slot" }, { status: 500 })
      }

      return NextResponse.json({
        success: true,
        message: "Slot allocated successfully",
        data: updated,
      })
    }

    if (action === "release") {
      if (!slotId) {
        return NextResponse.json({ success: false, error: "Slot ID required" }, { status: 400 })
      }

      const slot = await getYardSlot(slotId)
      if (!slot) {
        return NextResponse.json({ success: false, error: "Slot not found" }, { status: 404 })
      }

      const released = YardManager.releaseSlot(slot)
      const updated = await updateYardSlot(slotId, released)

      if (!updated) {
        return NextResponse.json({ success: false, error: "Failed to update slot" }, { status: 500 })
      }

      return NextResponse.json({
        success: true,
        message: "Slot released successfully",
        data: updated,
      })
    }

    return NextResponse.json({ success: false, error: "Invalid action" }, { status: 400 })
  } catch (error: any) {
    console.error("Error processing yard action:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")
    const body = await request.json()

    if (!id) {
      return NextResponse.json({ success: false, error: "Slot ID required" }, { status: 400 })
    }

    const slot = await getYardSlot(id)
    if (!slot) {
      return NextResponse.json({ success: false, error: "Slot not found" }, { status: 404 })
    }

    const updated = await updateYardSlot(id, body)
    if (!updated) {
      return NextResponse.json({ success: false, error: "Failed to update slot" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: "Yard slot updated successfully",
      data: updated,
    })
  } catch (error: any) {
    console.error("Error updating yard slot:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ success: false, error: "Slot ID required" }, { status: 400 })
    }

    // Get slot before deleting
    const slot = await getYardSlot(id)
    if (!slot) {
      return NextResponse.json({ success: false, error: "Slot not found" }, { status: 404 })
    }

    // Delete from database
    const supabase = await createClient()
    const { error } = await supabase.from('yard_slots').delete().eq('id', id)

    if (error) throw error

    return NextResponse.json({
      success: true,
      message: "Yard slot deleted successfully",
      data: slot,
    })
  } catch (error: any) {
    console.error("Error deleting yard slot:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

