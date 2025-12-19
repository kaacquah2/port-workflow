import { type NextRequest, NextResponse } from "next/server"
import { getContainers, getContainer, createContainer, updateContainer, addContainerMovement } from "@/lib/db/queries"
import { ContainerTracker } from "@/lib/containers/container-tracker"
import { parsePagination, paginateData } from "@/lib/pagination"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")
    const status = searchParams.get("status")
    const location = searchParams.get("location")
    const vesselId = searchParams.get("vesselId")
    const cargoId = searchParams.get("cargoId")

    if (id) {
      const container = await getContainer(id)
      if (!container) {
        return NextResponse.json({ success: false, error: "Container not found" }, { status: 404 })
      }
      return NextResponse.json({ success: true, data: container })
    }

    const search = searchParams.get("search")
    const containerNumber = searchParams.get("containerNumber")

    let containers = await getContainers({
      status: status || undefined,
      location: location || undefined,
      vesselId: vesselId || undefined,
      cargoId: cargoId || undefined,
    })

    // Apply additional filters
    if (containerNumber) {
      containers = containers.filter((c) => c.containerNumber === containerNumber)
    }
    if (search) {
      const searchLower = search.toLowerCase()
      containers = containers.filter(
        (c) =>
          c.containerNumber.toLowerCase().includes(searchLower) ||
          (c.shipper && c.shipper.toLowerCase().includes(searchLower)) ||
          (c.consignee && c.consignee.toLowerCase().includes(searchLower))
      )
    }

    // Apply pagination
    const paginationParams = parsePagination(request)
    const result = paginateData(containers, paginationParams)

    return NextResponse.json({ success: true, ...result })
  } catch (error: any) {
    console.error("Error fetching containers:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { containerNumber, type, vesselId, cargoId, weight, sealNumber, shipper, consignee, destination } = body

    if (!containerNumber || !type) {
      return NextResponse.json({ success: false, error: "Container number and type required" }, { status: 400 })
    }

    // Validate container number
    if (!ContainerTracker.validateContainerNumber(containerNumber)) {
      return NextResponse.json({ success: false, error: "Invalid container number format" }, { status: 400 })
    }

    const container = await createContainer({
      containerNumber,
      type,
      status: "in_transit",
      location: "in_transit",
      vesselId,
      cargoId,
      weight,
      sealNumber,
      shipper,
      consignee,
      destination,
    })

    return NextResponse.json({
      success: true,
      message: "Container created successfully",
      data: container,
    })
  } catch (error: any) {
    console.error("Error creating container:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")
    const body = await request.json()

    if (!id) {
      return NextResponse.json({ success: false, error: "Container ID required" }, { status: 400 })
    }

    const container = await getContainer(id)
    if (!container) {
      return NextResponse.json({ success: false, error: "Container not found" }, { status: 404 })
    }

    // Update location if provided - add movement history
    if (body.location && body.status) {
      // Add movement record
      await addContainerMovement(id, {
        from: container.location,
        to: body.location,
        fromLocation: container.currentLocation,
        toLocation: body.currentLocation,
        status: body.status,
        operator: body.operator,
        notes: body.notes,
      })

      const updated = await updateContainer(id, {
        location: body.location,
        status: body.status,
        currentLocation: body.currentLocation,
      })

      return NextResponse.json({ success: true, data: updated })
    }

    // Regular update
    const updated = await updateContainer(id, body)
    if (!updated) {
      return NextResponse.json({ success: false, error: "Container not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: updated })
  } catch (error: any) {
    console.error("Error updating container:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ success: false, error: "Container ID required" }, { status: 400 })
    }

    // Get container before deleting
    const container = await getContainer(id)
    if (!container) {
      return NextResponse.json({ success: false, error: "Container not found" }, { status: 404 })
    }

    // Delete from database
    const { createClient } = await import("@/lib/supabase/server")
    const supabase = await createClient()
    const { error } = await supabase.from('containers').delete().eq('id', id)

    if (error) throw error

    return NextResponse.json({
      success: true,
      message: "Container deleted successfully",
      data: container,
    })
  } catch (error: any) {
    console.error("Error deleting container:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

