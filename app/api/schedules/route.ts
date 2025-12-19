import { type NextRequest, NextResponse } from "next/server"
import { getSchedules, getSchedule, createSchedule, updateSchedule } from "@/lib/db/queries"
import { createClient } from "@/lib/supabase/server"
import { IntegrationManager } from "@/lib/integrations/integration-manager"
import { parsePagination, paginateData } from "@/lib/pagination"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")
    const vesselId = searchParams.get("vesselId")
    const type = searchParams.get("type")
    const status = searchParams.get("status")
    const upcoming = searchParams.get("upcoming")

    if (id) {
      const schedule = await getSchedule(id)
      if (!schedule) {
        return NextResponse.json({ success: false, error: "Schedule not found" }, { status: 404 })
      }
      return NextResponse.json({ success: true, data: schedule })
    }

    let schedules = await getSchedules({
      vesselId: vesselId || undefined,
      type: type || undefined,
      status: status || undefined,
    })

    // Filter upcoming schedules
    if (upcoming === "true") {
      const now = new Date()
      schedules = schedules.filter(s => new Date(s.scheduledDate) >= now)
    }

    // Enrich with Shipping Line API data if integration is enabled
    if (IntegrationManager.isEnabled("shipping_line")) {
      try {
        const shippingService = IntegrationManager.getShippingLineAPIService()
        const portSchedules = await shippingService.getVesselSchedule("Tema")
        
        // Merge shipping line schedules with database schedules
        schedules = schedules.map(schedule => {
          const shippingSchedule = portSchedules.find(
            (ps) => ps.vesselName === schedule.vesselName || ps.voyageNumber === schedule.vesselId
          )
          return {
            ...schedule,
            shippingLineData: shippingSchedule ? {
              shippingLine: shippingSchedule.shippingLine,
              originPort: shippingSchedule.originPort,
              destinationPort: shippingSchedule.destinationPort,
              containers: shippingSchedule.containers,
              teu: shippingSchedule.teu,
            } : null,
          }
        })
      } catch (error) {
        console.error("[Shipping Line] Failed to enrich schedules:", error)
        // Continue with database schedules even if shipping line fails
      }
    }

    // Apply pagination
    const paginationParams = parsePagination(request)
    const result = paginateData(schedules, paginationParams)

    return NextResponse.json({ success: true, ...result })
  } catch (error: any) {
    console.error("Error fetching schedules:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { vesselId, vesselName, type, scheduledDate, berthId, berthNumber, notes, createdBy } = body

    if (!vesselId || !vesselName || !type || !scheduledDate || !createdBy) {
      return NextResponse.json({ success: false, error: "Missing required fields" }, { status: 400 })
    }

    const schedule = await createSchedule({
      vesselId,
      vesselName,
      type,
      scheduledDate,
      berthId,
      berthNumber,
      notes,
      status: "scheduled",
      createdBy,
    })

    return NextResponse.json({
      success: true,
      message: "Schedule created successfully",
      data: schedule,
    })
  } catch (error: any) {
    console.error("Error creating schedule:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")
    const body = await request.json()

    if (!id) {
      return NextResponse.json({ success: false, error: "Schedule ID required" }, { status: 400 })
    }

    const schedule = await updateSchedule(id, body)

    if (!schedule) {
      return NextResponse.json({ success: false, error: "Schedule not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true, message: "Schedule updated successfully", data: schedule })
  } catch (error: any) {
    console.error("Error updating schedule:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ success: false, error: "Schedule ID required" }, { status: 400 })
    }

    // Get schedule before deleting
    const schedule = await getSchedule(id)
    if (!schedule) {
      return NextResponse.json({ success: false, error: "Schedule not found" }, { status: 404 })
    }

    // Delete from database
    const supabase = await createClient()
    const { error } = await supabase.from('schedules').delete().eq('id', id)

    if (error) throw error

    return NextResponse.json({ success: true, message: "Schedule deleted successfully", data: schedule })
  } catch (error: any) {
    console.error("Error deleting schedule:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

