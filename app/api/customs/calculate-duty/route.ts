import { type NextRequest, NextResponse } from "next/server"
import { DutyCalculator } from "@/lib/customs/duty-calculator"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { hsCode, totalValue, currency, declarationType } = body

    if (!hsCode || !totalValue || !currency) {
      return NextResponse.json(
        {
          success: false,
          error: "HS code, total value, and currency are required",
        },
        { status: 400 }
      )
    }

    const calculation = DutyCalculator.calculate({
      hsCode,
      totalValue,
      currency,
      declarationType: declarationType || "import",
    })

    return NextResponse.json({
      success: true,
      data: calculation,
    })
  } catch (error) {
    console.error("Duty calculation error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to calculate duty",
      },
      { status: 500 }
    )
  }
}

