import { type NextRequest, NextResponse } from "next/server"
import { getCargo as getCargoFromDb, getCargoByVessel, getCargoItem, createCargo as createCargoInDb, updateCargo as updateCargoInDb, deleteCargo as deleteCargoInDb, getVessel, getOrganization } from "@/lib/db/queries"
import { parsePagination, paginateData } from "@/lib/pagination"
import { withRateLimit, standardRateLimit } from "@/lib/rate-limit"
import { withAuth, type AuthContext } from "@/lib/api-auth"
import { triggerCargoInspection } from "@/lib/n8n/trigger"
import { RiskAssessmentEngine } from "@/lib/ai/risk-assessment"
import { InvoiceGenerator } from "@/lib/billing/invoice-generator"
import { IntegrationManager } from "@/lib/integrations/integration-manager"

async function getCargoHandler(request: NextRequest, context: AuthContext) {
  const { searchParams } = new URL(request.url)
  const vesselId = searchParams.get("vesselId")
  const search = searchParams.get("search")
  const status = searchParams.get("status")
  const type = searchParams.get("type")

  let cargo = vesselId ? await getCargoByVessel(vesselId) : await getCargoFromDb()

  // Apply filters
  if (search) {
    const searchLower = search.toLowerCase()
    cargo = cargo.filter(
      (c) =>
        c.id.toLowerCase().includes(searchLower) ||
        c.description.toLowerCase().includes(searchLower) ||
        c.shipper.toLowerCase().includes(searchLower) ||
        c.consignee.toLowerCase().includes(searchLower)
    )
  }
  if (status) {
    cargo = cargo.filter((c) => c.status === status)
  }
  if (type) {
    cargo = cargo.filter((c) => c.type === type)
  }

  // Apply pagination
  const paginationParams = parsePagination(request)
  const result = paginateData(cargo, paginationParams)

  return NextResponse.json({ success: true, ...result })
}

export const GET = withRateLimit(withAuth(getCargoHandler), standardRateLimit)

async function createCargoHandler(request: NextRequest, context: AuthContext) {
  // Permission check is handled by withAuth wrapper with 'canSubmitCargo' permission
  const body = await request.json()
  console.log("[v0] API: Creating cargo", body)

  // Perform AI-powered risk assessment
  const riskAssessment = RiskAssessmentEngine.assessRisk({
    totalValue: body.value || 0,
    currency: body.currency || "GHS",
    cargoType: body.description || "",
    weight: body.weight || 0,
    containerCount: body.containerCount || 0,
    shipper: body.shipper,
    consignee: body.consignee,
  })

  // Verify insurance coverage if integration is enabled
  let insuranceVerified = false
  let insuranceDetails = null
  if (IntegrationManager.isEnabled("insurance") && body.insurancePolicyNumber) {
    try {
      const insuranceService = IntegrationManager.getInsuranceAPIService()
      const verification = await insuranceService.verifyCoverage(
        body.insurancePolicyNumber,
        body.value || 0,
        body.currency || "GHS"
      )
      insuranceVerified = verification.verified && verification.status === "active"
      insuranceDetails = {
        policyNumber: verification.policyNumber,
        coverageAmount: verification.coverageAmount,
        status: verification.status,
        message: verification.message,
      }
      console.log(`[Insurance] Coverage verification for ${body.insurancePolicyNumber}:`, verification.status)
    } catch (error) {
      console.error("[Insurance] Failed to verify coverage:", error)
      // Continue with cargo creation even if insurance verification fails
    }
  }

  // Create cargo in database
  const cargo = await createCargoInDb({
    vesselId: body.vesselId || "",
    description: body.description || "",
    type: body.type === "export" ? "export" : "import",
    weight: body.weight || 0,
    containerCount: body.containerCount || 0,
    shipper: body.shipper || "",
    consignee: body.consignee || "",
    status: body.status || "pending_inspection",
    insuranceVerified: insuranceVerified || body.insuranceVerified || false,
    bankGuaranteeVerified: false,
    customsCleared: false,
  })

  // Auto-generate invoice for cargo
  try {
    const vessel = await getVessel(cargo.vesselId)
    // Note: Vessel type doesn't include organizationId, skipping organization lookup for now
    // Organization lookup would go here if vessel had organizationId property
    
    // Skip invoice generation for now since organization is not available
    if (false) {
      // Placeholder for future invoice generation
      const invoice = InvoiceGenerator.generateCargoInvoice(
        cargo.id,
        cargo.description,
        "",
        "",
        cargo.weight,
        cargo.containerCount
      )
      // TODO: Create invoice in database
      // await createInvoice(invoice)
      console.log(`[Billing] Auto-generated invoice ${invoice.invoiceNumber} for cargo ${cargo.id}`)
    }
  } catch (error) {
    console.error("[Billing] Failed to auto-generate invoice:", error)
  }

  // Trigger n8n cargo inspection workflow
  try {
    await triggerCargoInspection(cargo.id, cargo)
    console.log(`[n8n] Triggered cargo inspection workflow for ${cargo.id}`)
  } catch (error) {
    console.error("[n8n] Failed to trigger cargo inspection workflow:", error)
    // Continue even if n8n trigger fails
  }

  return NextResponse.json({
    success: true,
    message: "Cargo submitted successfully",
    data: {
      ...cargo,
      insuranceDetails: insuranceDetails || null,
    },
  })
}

export const POST = withAuth(createCargoHandler, ['canSubmitCargo'])

async function updateCargoHandler(request: NextRequest, context: AuthContext) {
  // Permission check is handled by withAuth wrapper with 'canInspectCargo' or 'canSubmitCargo' permission

  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")
  const body = await request.json()

  if (!id) {
    return NextResponse.json({ success: false, error: "Cargo ID required" }, { status: 400 })
  }

  const cargo = await updateCargoInDb(id, body)

  if (!cargo) {
    return NextResponse.json({ success: false, error: "Cargo not found" }, { status: 404 })
  }

  // Trigger n8n cargo inspection workflow if status changed to inspected
  if (body.status === "inspected" || cargo.status === "inspected") {
    try {
      await triggerCargoInspection(id, cargo)
      console.log(`[n8n] Triggered cargo inspection workflow for ${id}`)
    } catch (error) {
      console.error("[n8n] Failed to trigger cargo inspection workflow:", error)
    }
  }

  console.log("[v0] API: Cargo updated", id, body)
  return NextResponse.json({ success: true, data: cargo })
}

export const PATCH = withAuth(updateCargoHandler, ['canInspectCargo', 'canSubmitCargo'])

async function deleteCargoHandler(request: NextRequest, context: AuthContext) {
  // Permission check is handled by withAuth wrapper with 'canApproveVessel' permission
  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")

  if (!id) {
    return NextResponse.json({ success: false, error: "Cargo ID required" }, { status: 400 })
  }

  const cargo = await deleteCargoInDb(id)

  if (!cargo) {
    return NextResponse.json({ success: false, error: "Cargo not found" }, { status: 404 })
  }

  return NextResponse.json({ success: true, message: "Cargo deleted successfully", data: cargo })
}

export const DELETE = withAuth(deleteCargoHandler, ['canApproveVessel'])
