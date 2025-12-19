/**
 * AI-Powered Risk Assessment Module
 * Automatically calculates risk levels for cargo and customs declarations
 * Based on multiple factors including value, origin, HS codes, and historical data
 */

export type RiskLevel = "low" | "medium" | "high"

export interface RiskAssessmentInput {
  // Cargo/Declaration data
  totalValue: number
  currency: string
  hsCode?: string
  cargoType?: string
  origin?: string
  destination?: string
  shipper?: string
  consignee?: string
  
  // Historical data
  shipperHistory?: {
    totalShipments: number
    violations: number
    avgClearanceTime: number
  }
  consigneeHistory?: {
    totalShipments: number
    violations: number
    avgClearanceTime: number
  }
  
  // Additional factors
  declarationType?: "import" | "export"
  weight?: number
  containerCount?: number
}

export interface RiskAssessmentResult {
  riskLevel: RiskLevel
  riskScore: number // 0-100
  factors: {
    factor: string
    impact: "positive" | "negative" | "neutral"
    score: number
    reason: string
  }[]
  recommendations: string[]
  inspectionRequired: boolean
  confidence: number // 0-1
}

// High-risk HS codes (restricted/prohibited items)
const HIGH_RISK_HS_CODES = [
  "9301", // Military weapons
  "9302", // Revolvers and pistols
  "9303", // Other firearms
  "2903", // Halogenated derivatives
  "2939", // Other organo-inorganic compounds
]

// Medium-risk HS codes (regulated items)
const MEDIUM_RISK_HS_CODES = [
  "8471", // Automatic data processing machines
  "8517", // Telephone sets
  "8528", // Monitors and projectors
  "8703", // Motor vehicles
]

// Known problematic shippers/consignees (in production, this would be from a database)
const HIGH_RISK_ENTITIES = [
  // Add known problematic entities here
]

/**
 * AI-Powered Risk Assessment Engine
 */
export class RiskAssessmentEngine {
  /**
   * Assess risk for cargo/customs declaration
   */
  static assessRisk(input: RiskAssessmentInput): RiskAssessmentResult {
    const factors: RiskAssessmentResult["factors"] = []
    let riskScore = 0

    // Factor 1: Value-based risk (higher value = higher risk)
    const valueRisk = this.assessValueRisk(input.totalValue, input.currency)
    factors.push(valueRisk)
    riskScore += valueRisk.score

    // Factor 2: HS Code risk
    if (input.hsCode) {
      const hsCodeRisk = this.assessHSCodeRisk(input.hsCode)
      factors.push(hsCodeRisk)
      riskScore += hsCodeRisk.score
    }

    // Factor 3: Cargo type risk
    if (input.cargoType) {
      const cargoTypeRisk = this.assessCargoTypeRisk(input.cargoType)
      factors.push(cargoTypeRisk)
      riskScore += cargoTypeRisk.score
    }

    // Factor 4: Shipper history
    if (input.shipperHistory) {
      const shipperRisk = this.assessEntityHistory(input.shipperHistory, "shipper")
      factors.push(shipperRisk)
      riskScore += shipperRisk.score
    }

    // Factor 5: Consignee history
    if (input.consigneeHistory) {
      const consigneeRisk = this.assessEntityHistory(input.consigneeHistory, "consignee")
      factors.push(consigneeRisk)
      riskScore += consigneeRisk.score
    }

    // Factor 6: Origin/Destination risk
    if (input.origin || input.destination) {
      const originRisk = this.assessOriginRisk(input.origin, input.destination)
      factors.push(originRisk)
      riskScore += originRisk.score
    }

    // Factor 7: Weight/Volume anomalies
    if (input.weight && input.containerCount) {
      const volumeRisk = this.assessVolumeRisk(input.weight, input.containerCount)
      factors.push(volumeRisk)
      riskScore += volumeRisk.score
    }

    // Normalize score to 0-100
    riskScore = Math.min(100, Math.max(0, riskScore))

    // Determine risk level
    let riskLevel: RiskLevel
    if (riskScore >= 70) {
      riskLevel = "high"
    } else if (riskScore >= 40) {
      riskLevel = "medium"
    } else {
      riskLevel = "low"
    }

    // Generate recommendations
    const recommendations = this.generateRecommendations(riskLevel, factors)

    // Calculate confidence based on available data
    const confidence = this.calculateConfidence(input)

    return {
      riskLevel,
      riskScore: Math.round(riskScore),
      factors,
      recommendations,
      inspectionRequired: riskLevel === "high" || riskScore >= 60,
      confidence,
    }
  }

  private static assessValueRisk(value: number, currency: string): RiskAssessmentResult["factors"][0] {
    // Convert to GHS for comparison (simplified conversion)
    const conversionRates: Record<string, number> = {
      GHS: 1,
      USD: 12.5,
      EUR: 13.5,
      GBP: 15.8,
    }
    const valueInGHS = value * (conversionRates[currency] || 1)

    let score = 0
    let reason = ""

    if (valueInGHS > 1000000) {
      score = 25
      reason = "Very high value shipment (>GH₵1M)"
    } else if (valueInGHS > 500000) {
      score = 15
      reason = "High value shipment (>GH₵500K)"
    } else if (valueInGHS > 100000) {
      score = 8
      reason = "Moderate value shipment (>GH₵100K)"
    } else {
      score = 2
      reason = "Standard value shipment"
    }

    return {
      factor: "Value",
      impact: score > 15 ? "negative" : score > 8 ? "neutral" : "positive",
      score,
      reason,
    }
  }

  private static assessHSCodeRisk(hsCode: string): RiskAssessmentResult["factors"][0] {
    const codePrefix = hsCode.split(".")[0]

    if (HIGH_RISK_HS_CODES.includes(codePrefix)) {
      return {
        factor: "HS Code",
        impact: "negative",
        score: 30,
        reason: `HS Code ${hsCode} is classified as high-risk (restricted/prohibited items)`,
      }
    }

    if (MEDIUM_RISK_HS_CODES.includes(codePrefix)) {
      return {
        factor: "HS Code",
        impact: "neutral",
        score: 15,
        reason: `HS Code ${hsCode} requires additional documentation`,
      }
    }

    return {
      factor: "HS Code",
      impact: "positive",
      score: 5,
      reason: `HS Code ${hsCode} is standard/low-risk`,
    }
  }

  private static assessCargoTypeRisk(cargoType: string): RiskAssessmentResult["factors"][0] {
    const highRiskTypes = ["hazardous", "chemicals", "pharmaceuticals", "electronics", "machinery"]
    const mediumRiskTypes = ["textiles", "food", "beverages"]

    const typeLower = cargoType.toLowerCase()

    if (highRiskTypes.some((type) => typeLower.includes(type))) {
      return {
        factor: "Cargo Type",
        impact: "negative",
        score: 20,
        reason: `${cargoType} is a high-risk cargo type requiring special handling`,
      }
    }

    if (mediumRiskTypes.some((type) => typeLower.includes(type))) {
      return {
        factor: "Cargo Type",
        impact: "neutral",
        score: 10,
        reason: `${cargoType} requires standard documentation`,
      }
    }

    return {
      factor: "Cargo Type",
      impact: "positive",
      score: 3,
      reason: `${cargoType} is a standard cargo type`,
    }
  }

  private static assessEntityHistory(
    history: { totalShipments: number; violations: number; avgClearanceTime: number },
    entityType: "shipper" | "consignee"
  ): RiskAssessmentResult["factors"][0] {
    const violationRate = history.totalShipments > 0 ? (history.violations / history.totalShipments) * 100 : 0

    if (violationRate > 20) {
      return {
        factor: `${entityType.charAt(0).toUpperCase() + entityType.slice(1)} History`,
        impact: "negative",
        score: 25,
        reason: `High violation rate (${violationRate.toFixed(1)}%) for this ${entityType}`,
      }
    }

    if (violationRate > 10) {
      return {
        factor: `${entityType.charAt(0).toUpperCase() + entityType.slice(1)} History`,
        impact: "neutral",
        score: 12,
        reason: `Moderate violation rate (${violationRate.toFixed(1)}%) for this ${entityType}`,
      }
    }

    if (history.totalShipments > 50 && violationRate === 0) {
      return {
        factor: `${entityType.charAt(0).toUpperCase() + entityType.slice(1)} History`,
        impact: "positive",
        score: -5, // Negative score reduces risk
        reason: `Excellent track record (${history.totalShipments} shipments, 0 violations)`,
      }
    }

    return {
      factor: `${entityType.charAt(0).toUpperCase() + entityType.slice(1)} History`,
      impact: "neutral",
      score: 5,
      reason: `Standard track record for this ${entityType}`,
    }
  }

  private static assessOriginRisk(origin?: string, destination?: string): RiskAssessmentResult["factors"][0] {
    // High-risk origins (sanctioned countries, conflict zones)
    const highRiskOrigins = ["XX", "YY"] // Placeholder - in production, use actual country codes
    const mediumRiskOrigins = ["ZZ"]

    if (origin && highRiskOrigins.includes(origin)) {
      return {
        factor: "Origin",
        impact: "negative",
        score: 20,
        reason: `Origin country ${origin} is flagged as high-risk`,
      }
    }

    if (origin && mediumRiskOrigins.includes(origin)) {
      return {
        factor: "Origin",
        impact: "neutral",
        score: 10,
        reason: `Origin country ${origin} requires additional verification`,
      }
    }

    return {
      factor: "Origin",
      impact: "positive",
      score: 2,
      reason: origin ? `Standard origin country ${origin}` : "Origin not specified",
    }
  }

  private static assessVolumeRisk(weight: number, containerCount: number): RiskAssessmentResult["factors"][0] {
    // Check for anomalies (e.g., very heavy for container count)
    const avgWeightPerContainer = weight / containerCount

    if (avgWeightPerContainer > 30000) {
      return {
        factor: "Volume/Weight",
        impact: "negative",
        score: 15,
        reason: `Unusual weight distribution (${avgWeightPerContainer.toFixed(0)}kg per container)`,
      }
    }

    if (avgWeightPerContainer < 5000 && containerCount > 10) {
      return {
        factor: "Volume/Weight",
        impact: "neutral",
        score: 8,
        reason: "Low weight per container - may require verification",
      }
    }

    return {
      factor: "Volume/Weight",
      impact: "positive",
      score: 2,
      reason: "Standard weight/volume distribution",
    }
  }

  private static generateRecommendations(
    riskLevel: RiskLevel,
    factors: RiskAssessmentResult["factors"]
  ): string[] {
    const recommendations: string[] = []

    if (riskLevel === "high") {
      recommendations.push("Physical inspection required")
      recommendations.push("Additional documentation verification needed")
      recommendations.push("Senior customs officer review recommended")
    } else if (riskLevel === "medium") {
      recommendations.push("Document review required")
      recommendations.push("Random inspection may be conducted")
    } else {
      recommendations.push("Standard clearance process")
      recommendations.push("Fast-track processing available")
    }

    // Add specific recommendations based on risk factors
    const highRiskFactors = factors.filter((f) => f.impact === "negative" && f.score > 15)
    if (highRiskFactors.length > 0) {
      recommendations.push(`Review: ${highRiskFactors.map((f) => f.factor).join(", ")}`)
    }

    return recommendations
  }

  private static calculateConfidence(input: RiskAssessmentInput): number {
    let confidence = 0.5 // Base confidence

    // More data = higher confidence
    if (input.hsCode) confidence += 0.1
    if (input.shipperHistory) confidence += 0.15
    if (input.consigneeHistory) confidence += 0.15
    if (input.origin) confidence += 0.05
    if (input.weight && input.containerCount) confidence += 0.05

    return Math.min(1, confidence)
  }
}

/**
 * Quick risk assessment for simple use cases
 */
export function quickRiskAssessment(
  value: number,
  hsCode?: string,
  cargoType?: string
): RiskLevel {
  const result = RiskAssessmentEngine.assessRisk({
    totalValue: value,
    currency: "GHS",
    hsCode,
    cargoType,
  })
  return result.riskLevel
}

