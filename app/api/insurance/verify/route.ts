import { type NextRequest, NextResponse } from "next/server"
import { withAuth, type AuthContext } from "@/lib/api-auth"
import { getCargoItem, updateCargo } from "@/lib/db/queries"
import { IntegrationManager } from "@/lib/integrations/integration-manager"

async function verifyInsuranceHandler(request: NextRequest, context: AuthContext) {
  // Permission check is handled by withAuth wrapper with 'canVerifyInsurance' permission
  try {
    const body = await request.json()
    const { cargoId, policyNumber, cargoValue, coverageAmount, riskLevel, insurer, notes } = body

    // Validate required fields
    if (!cargoId || !policyNumber) {
      return NextResponse.json(
        { success: false, error: "Cargo ID and policy number are required" },
        { status: 400 }
      )
    }

    // Get cargo item
    const cargo = await getCargoItem(cargoId)
    if (!cargo) {
      return NextResponse.json(
        { success: false, error: "Cargo not found" },
        { status: 404 }
      )
    }

    // Verify insurance coverage using IntegrationManager
    let verification = null
    let insuranceVerified = false

    if (IntegrationManager.isEnabled("insurance")) {
      try {
        const insuranceService = IntegrationManager.getInsuranceAPIService()
        const requiredAmount = cargoValue || cargo.weight * 100 || 0 // Fallback to weight-based estimate
        
        verification = await insuranceService.verifyCoverage(
          policyNumber,
          requiredAmount,
          insurer
        )
        
        insuranceVerified = verification.verified && verification.status === "active"
        
        console.log(`[Insurance] Coverage verification for ${policyNumber}:`, {
          verified: insuranceVerified,
          status: verification.status,
          coverageAmount: verification.coverageAmount,
        })
      } catch (error) {
        console.error("[Insurance] Failed to verify coverage:", error)
        // Continue with manual verification if API fails
        insuranceVerified = false
      }
    } else {
      // Manual verification when integration is disabled
      // In a real scenario, this would require manual review
      insuranceVerified = coverageAmount >= (cargoValue || cargo.weight * 100 || 0)
      verification = {
        policyNumber,
        verified: insuranceVerified,
        coverageAmount: coverageAmount || 0,
        status: insuranceVerified ? "active" : "insufficient",
        message: insuranceVerified 
          ? "Coverage verified manually" 
          : "Coverage amount insufficient",
      }
    }

    // Update cargo with insurance verification status
    const updatedCargo = await updateCargo(cargoId, {
      insuranceVerified,
    })

    if (!updatedCargo) {
      return NextResponse.json(
        { success: false, error: "Failed to update cargo" },
        { status: 500 }
      )
    }

    // Return verification result
    return NextResponse.json({
      success: true,
      data: {
        cargoId,
        policyNumber,
        verified: insuranceVerified,
        verification,
        cargo: updatedCargo,
        verifiedBy: context.userId,
        verifiedAt: new Date().toISOString(),
        notes: notes || null,
      },
      message: insuranceVerified 
        ? "Insurance coverage verified successfully" 
        : "Insurance verification failed - coverage insufficient or expired",
    })
  } catch (error: any) {
    console.error("[Insurance Verification] Error:", error)
    return NextResponse.json(
      { success: false, error: error.message || "Failed to verify insurance coverage" },
      { status: 500 }
    )
  }
}

export const POST = withAuth(verifyInsuranceHandler, ['canVerifyInsurance'])

