import { type NextRequest, NextResponse } from "next/server"
import { getVessels as getVesselsFromDb, getVessel as getVesselFromDb, createVessel as createVesselInDb, updateVessel as updateVesselInDb, deleteVessel as deleteVesselInDb, getOrganization } from "@/lib/db/queries"
import { parsePagination, paginateData } from "@/lib/pagination"
import { withRateLimit, standardRateLimit } from "@/lib/rate-limit"
import { withAuth, type AuthContext } from "@/lib/api-auth"
import { InvoiceGenerator } from "@/lib/billing/invoice-generator"
import { IntegrationManager } from "@/lib/integrations/integration-manager"

async function getVesselsHandler(request: NextRequest, context: AuthContext) {
  const { searchParams } = new URL(request.url)
  const search = searchParams.get("search")
  const status = searchParams.get("status")
  const type = searchParams.get("type")

  let vessels = await getVesselsFromDb()

  // Apply filters
  if (search) {
    const searchLower = search.toLowerCase()
    vessels = vessels.filter(
      (v) =>
        v.name.toLowerCase().includes(searchLower) ||
        v.imoNumber.includes(search) ||
        v.flag.toLowerCase().includes(searchLower)
    )
  }
  if (status) {
    vessels = vessels.filter((v) => v.status === status)
  }
  if (type) {
    vessels = vessels.filter((v) => v.type === type)
  }

  // Apply pagination
  const paginationParams = parsePagination(request)
  const result = paginateData(vessels, paginationParams)

  return NextResponse.json({ success: true, ...result })
}

export const GET = withRateLimit(withAuth(getVesselsHandler), standardRateLimit)

async function createVesselHandler(request: NextRequest, context: AuthContext) {
  // Permission check is handled by withAuth wrapper with 'canCreateVessel' permission
  const body = await request.json()
  console.log("[v0] API: Creating vessel", body)

  // Get vessel schedule from Shipping Line API if integration is enabled
  let shippingSchedule = null
  if (IntegrationManager.isEnabled("shipping_line") && body.shippingLine) {
    try {
      const shippingService = IntegrationManager.getShippingLineAPIService()
      const schedules = await shippingService.getVesselSchedule(body.port || "Tema")
      // Find matching vessel by name or IMO
      shippingSchedule = schedules.find(
        (s) => s.vesselName === body.name || s.voyageNumber === body.imoNumber
      )
      if (shippingSchedule) {
        console.log(`[Shipping Line] Found schedule for ${body.name}:`, shippingSchedule.status)
        // Use ETA from shipping line if available
        if (shippingSchedule.eta && !body.eta) {
          body.eta = shippingSchedule.eta
        }
      }
    } catch (error) {
      console.error("[Shipping Line] Failed to get vessel schedule:", error)
      // Continue with vessel creation even if shipping line lookup fails
    }
  }

  // Create vessel in database
  const vessel = await createVesselInDb({
    name: body.name || "",
    imoNumber: body.imoNumber || "",
    flag: body.flag || "",
    type: body.type || "",
    arrivalDate: body.arrivalDate || new Date().toISOString().split("T")[0],
    eta: body.eta || new Date().toISOString(),
    status: "pending",
  })

  // Auto-generate invoice for vessel entry
  try {
    const organization = body.organizationId 
      ? await getOrganization(body.organizationId)
      : null
    
    if (organization) {
      const invoice = InvoiceGenerator.generateVesselInvoice(
        vessel.id,
        vessel.name,
        organization.id,
        organization.name,
        1 // Default 1 day
      )
      // TODO: Create invoice in database
      // await createInvoice(invoice)
      console.log(`[Billing] Auto-generated invoice ${invoice.invoiceNumber} for vessel ${vessel.id}`)
    }
  } catch (error) {
    console.error("[Billing] Failed to auto-generate invoice:", error)
  }

  // Trigger n8n vessel clearance workflow
  try {
    const { triggerVesselClearance } = await import("@/lib/n8n/trigger")
    const result = await triggerVesselClearance(vessel.id, vessel)
    if (result.success) {
      console.log(`[n8n] Triggered vessel clearance workflow for ${vessel.id}`, result.executionId)
    } else {
      console.warn(`[n8n] Failed to trigger workflow: ${result.error}`)
    }
  } catch (error) {
    console.error("[n8n] Failed to trigger vessel clearance workflow:", error)
    // Continue even if n8n trigger fails
  }

  return NextResponse.json({
    success: true,
    message: "Vessel registered successfully",
    data: {
      ...vessel,
      shippingSchedule: shippingSchedule || null,
    },
  })
}

export const POST = withAuth(createVesselHandler, ['canCreateVessel'])

async function updateVesselHandler(request: NextRequest, context: AuthContext) {
  // Permission check is handled by withAuth wrapper with 'canCreateVessel' permission
  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")
  const body = await request.json()

  if (!id) {
    return NextResponse.json({ success: false, error: "Vessel ID required" }, { status: 400 })
  }

  const vessel = await updateVesselInDb(id, body)

  if (!vessel) {
    return NextResponse.json({ success: false, error: "Vessel not found" }, { status: 404 })
  }

  return NextResponse.json({ success: true, data: vessel })
}

export const PATCH = withAuth(updateVesselHandler, ['canCreateVessel'])

async function deleteVesselHandler(request: NextRequest, context: AuthContext) {
  // Permission check is handled by withAuth wrapper with 'canApproveVessel' permission
  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")

  if (!id) {
    return NextResponse.json({ success: false, error: "Vessel ID required" }, { status: 400 })
  }

  const vessel = await deleteVesselInDb(id)

  if (!vessel) {
    return NextResponse.json({ success: false, error: "Vessel not found" }, { status: 404 })
  }

  return NextResponse.json({ success: true, message: "Vessel deleted successfully", data: vessel })
}

export const DELETE = withAuth(deleteVesselHandler, ['canApproveVessel'])
