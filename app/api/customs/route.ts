import { type NextRequest, NextResponse } from "next/server"
import { getCustomsEntries, getCustomsEntry, createCustomsEntry, updateCustomsEntry, getCargoItem, getDocumentsByReference } from "@/lib/db/queries"
import { createClient } from "@/lib/supabase/server"
import { RiskAssessmentEngine } from "@/lib/ai/risk-assessment"
import { DutyCalculator } from "@/lib/customs/duty-calculator"
import { IntegrationManager } from "@/lib/integrations/integration-manager"
import { parsePagination, paginateData } from "@/lib/pagination"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const cargoId = searchParams.get("cargoId")
    const id = searchParams.get("id")
    const search = searchParams.get("search")

    if (id) {
      const entry = await getCustomsEntry(id)
      if (!entry) {
        return NextResponse.json({ success: false, error: "Customs entry not found" }, { status: 404 })
      }
      
      // Get ICUMS status if integration is enabled
      if (IntegrationManager.isEnabled("icums") && entry.declarationNumber) {
        try {
          const icumsService = IntegrationManager.getICUMSService()
          const icumsStatus = await icumsService.getDeclarationStatus(entry.declarationNumber)
          if (icumsStatus) {
            // Merge ICUMS status with entry
            return NextResponse.json({
              success: true,
              data: {
                ...entry,
                icumsStatus: icumsStatus.status,
                icumsDutyAmount: icumsStatus.dutyAmount,
                icumsTaxAmount: icumsStatus.taxAmount,
                icumsClearanceDate: icumsStatus.clearanceDate,
              },
            })
          }
        } catch (error) {
          console.error("[ICUMS] Failed to get status:", error)
        }
      }
      
      return NextResponse.json({ success: true, data: entry })
    }

    if (cargoId) {
      const cargo = await getCargoItem(cargoId)
      const documents = await getDocumentsByReference(cargoId)
      const entries = await getCustomsEntries()
      const cargoEntries = entries.filter(e => e.cargoId === cargoId)
      return NextResponse.json({ success: true, data: { cargo, documents, entries: cargoEntries } })
    }

    // Get all entries with filters
    const status = searchParams.get("status")
    const declarationType = searchParams.get("declarationType")
    const riskLevel = searchParams.get("riskLevel")
    const searchTerm = searchParams.get("search")

    let allCustomsEntries = await getCustomsEntries()

    // Apply filters
    if (status) {
      allCustomsEntries = allCustomsEntries.filter((e) => e.status === status)
    }
    if (declarationType) {
      allCustomsEntries = allCustomsEntries.filter((e) => e.declarationType === declarationType)
    }
    if (riskLevel) {
      allCustomsEntries = allCustomsEntries.filter((e) => e.riskLevel === riskLevel)
    }
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase()
      allCustomsEntries = allCustomsEntries.filter(
        (e) =>
          e.declarationNumber.toLowerCase().includes(searchLower) ||
          (e.hsCode && e.hsCode.toLowerCase().includes(searchLower))
      )
    }

    // Apply pagination
    const paginationParams = parsePagination(request)
    const result = paginateData(allCustomsEntries, paginationParams)

    return NextResponse.json({ success: true, ...result })
  } catch (error: any) {
    console.error("Error fetching customs entries:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Perform AI-powered risk assessment if not provided
    let riskLevel = body.riskLevel
    let inspectionRequired = body.inspectionRequired
    
    if (!riskLevel || riskLevel === "auto") {
      const riskAssessment = RiskAssessmentEngine.assessRisk({
        totalValue: body.totalValue || 0,
        currency: body.currency || "GHS",
        hsCode: body.hsCode,
        declarationType: body.declarationType,
      })
      riskLevel = riskAssessment.riskLevel
      inspectionRequired = riskAssessment.inspectionRequired
      console.log(`[AI] Auto-assessed risk: ${riskLevel} (score: ${riskAssessment.riskScore})`)
    }
    
    // Automated duty calculation if not provided
    let dutyAmount = body.dutyAmount
    let taxAmount = body.taxAmount
    
    if (!dutyAmount || !taxAmount || body.autoCalculate === true) {
      const dutyCalculation = DutyCalculator.calculate({
        hsCode: body.hsCode || "",
        totalValue: body.totalValue || 0,
        currency: body.currency || "GHS",
        declarationType: body.declarationType || "import",
      })
      dutyAmount = dutyCalculation.dutyAmount
      taxAmount = dutyCalculation.taxAmount
      console.log(`[Duty] Auto-calculated: Duty GH₵${dutyAmount}, Tax GH₵${taxAmount}`)
    }
    
    const declarationNumber = body.declarationNumber || `DEC-${Date.now()}`
    
    // Submit to ICUMS (mock or real) if integration is enabled
    let icumsStatus = null
    if (IntegrationManager.isEnabled("icums")) {
      try {
        const icumsService = IntegrationManager.getICUMSService()
        icumsStatus = await icumsService.submitDeclaration({
          declarationNumber,
          declarationType: body.declarationType || "import",
          hsCode: body.hsCode || "",
          totalValue: body.totalValue || 0,
          currency: body.currency || "GHS",
          riskLevel: riskLevel || "low", // Will be recalculated by ICUMS but required for type
          inspectionRequired: inspectionRequired || false, // Will be recalculated by ICUMS but required for type
        })
        console.log(`[ICUMS] Declaration ${declarationNumber} submitted to ICUMS:`, icumsStatus.status)
        
        // Use ICUMS calculated values if available
        if (icumsStatus.dutyAmount) dutyAmount = icumsStatus.dutyAmount
        if (icumsStatus.taxAmount) taxAmount = icumsStatus.taxAmount
        if (icumsStatus.riskLevel) riskLevel = icumsStatus.riskLevel
        if (icumsStatus.inspectionRequired !== undefined) inspectionRequired = icumsStatus.inspectionRequired
      } catch (error) {
        console.error("[ICUMS] Failed to submit to ICUMS:", error)
        // Continue with local processing if ICUMS fails
      }
    }

    const entry = await createCustomsEntry({
      cargoId: body.cargoId,
      declarationType: body.declarationType,
      hsCode: body.hsCode,
      declarationNumber,
      declarationDate: body.declarationDate || new Date().toISOString(),
      totalValue: body.totalValue || 0,
      currency: body.currency || "GHS",
      dutyAmount: dutyAmount || 0,
      taxAmount: taxAmount || 0,
      status: body.status || "submitted",
      riskLevel,
      inspectionRequired,
      customsOfficer: body.customsOfficer,
      clearanceDate: body.clearanceDate,
    })
    
    // Note: Invoice generation removed - invoices table doesn't exist in schema

    // Trigger n8n customs clearance workflow
    try {
      const { triggerCustomsClearance } = await import("@/lib/n8n/trigger")
      await triggerCustomsClearance(entry.id, entry)
      console.log(`[n8n] Triggered customs clearance workflow for ${entry.id}`)
    } catch (error) {
      console.error("[n8n] Failed to trigger customs clearance workflow:", error)
    }

    // Trigger automated workflow for low risk
    if (entry.riskLevel === "low") {
      await updateCustomsEntry(entry.id, {
        status: "approved",
        clearanceDate: new Date().toISOString(),
      })
    }

    return NextResponse.json({
      success: true,
      message: "Customs declaration submitted",
      data: entry,
    })
  } catch (error: any) {
    console.error("Error creating customs entry:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")
    const body = await request.json()

    if (!id) {
      return NextResponse.json({ success: false, error: "Entry ID required" }, { status: 400 })
    }

    const entry = await updateCustomsEntry(id, body)
    if (!entry) {
      return NextResponse.json({ success: false, error: "Customs entry not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: entry })
  } catch (error: any) {
    console.error("Error updating customs entry:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ success: false, error: "Entry ID required" }, { status: 400 })
    }

    // Get entry before deleting
    const entry = await getCustomsEntry(id)
    if (!entry) {
      return NextResponse.json({ success: false, error: "Customs entry not found" }, { status: 404 })
    }

    // Delete from database
    const supabase = await createClient()
    const { error } = await supabase.from('customs_entries').delete().eq('id', id)

    if (error) throw error

    return NextResponse.json({ success: true, message: "Customs entry deleted successfully", data: entry })
  } catch (error: any) {
    console.error("Error deleting customs entry:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
