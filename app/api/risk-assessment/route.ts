import { type NextRequest, NextResponse } from "next/server"
import { RiskAssessmentEngine, type RiskAssessmentInput } from "@/lib/ai/risk-assessment"

export async function POST(request: NextRequest) {
  try {
    const body: RiskAssessmentInput = await request.json()

    // Perform AI-powered risk assessment
    const assessment = RiskAssessmentEngine.assessRisk(body)

    return NextResponse.json({
      success: true,
      data: assessment,
    })
  } catch (error) {
    console.error("Risk assessment error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to perform risk assessment",
      },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  // Example endpoint to test risk assessment
  const { searchParams } = new URL(request.url)
  const value = parseFloat(searchParams.get("value") || "0")
  const hsCode = searchParams.get("hsCode") || undefined
  const cargoType = searchParams.get("cargoType") || undefined

  const assessment = RiskAssessmentEngine.assessRisk({
    totalValue: value,
    currency: "GHS",
    hsCode,
    cargoType,
  })

  return NextResponse.json({
    success: true,
    data: assessment,
  })
}

