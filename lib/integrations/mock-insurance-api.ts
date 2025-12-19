/**
 * Mock Insurance API Service
 * Simulates insurance company APIs for coverage verification
 * Supports: SIC, Enterprise, Vanguard, GLICO
 * Can be replaced with real insurance APIs when access is granted
 */

export interface InsurancePolicy {
  policyNumber: string
  insuranceCompany: "SIC" | "Enterprise" | "Vanguard" | "GLICO"
  policyType: "cargo" | "vessel" | "liability" | "comprehensive"
  coverageAmount: number
  currency: string
  premium: number
  startDate: string
  endDate: string
  status: "active" | "expired" | "cancelled" | "pending"
  beneficiary: string
  insuredValue?: number
}

export interface CoverageVerification {
  policyNumber: string
  verified: boolean
  coverageAmount: number
  coverageType: string
  validUntil: string
  status: "active" | "expired" | "insufficient"
  message: string
}

export interface InsuranceClaim {
  claimId: string
  policyNumber: string
  claimAmount: number
  currency: string
  claimType: "damage" | "loss" | "theft" | "delay"
  status: "submitted" | "under_review" | "approved" | "rejected" | "paid"
  submittedAt: string
  reviewedAt?: string
  rejectionReason?: string
}

export class MockInsuranceAPIService {
  private static policies: Map<string, InsurancePolicy> = new Map()
  private static claims: Map<string, InsuranceClaim> = new Map()
  private static processingDelay = 1200

  /**
   * Verify coverage
   */
  static async verifyCoverage(
    policyNumber: string,
    requiredAmount: number,
    insuranceCompany?: string
  ): Promise<CoverageVerification> {
    await this.delay(this.processingDelay)

    let policy = this.policies.get(policyNumber)

    // If policy doesn't exist, create a mock one
    if (!policy) {
      const companies: Array<"SIC" | "Enterprise" | "Vanguard" | "GLICO"> = 
        ["SIC", "Enterprise", "Vanguard", "GLICO"]
      
      policy = {
        policyNumber,
        insuranceCompany: insuranceCompany as any || companies[Math.floor(Math.random() * companies.length)],
        policyType: "cargo",
        coverageAmount: requiredAmount * (1.2 + Math.random() * 0.3), // 20-50% more than required
        currency: "GHS",
        premium: requiredAmount * 0.02, // 2% premium
        startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days ago
        endDate: new Date(Date.now() + 335 * 24 * 60 * 60 * 1000).toISOString(), // 335 days from now
        status: Math.random() > 0.1 ? "active" : "expired",
        beneficiary: "Ghana Ports Authority",
        insuredValue: requiredAmount,
      }

      this.policies.set(policyNumber, policy)
    }

    const isExpired = new Date(policy.endDate) < new Date()
    const hasSufficientCoverage = policy.coverageAmount >= requiredAmount

    return {
      policyNumber,
      verified: !isExpired && policy.status === "active" && hasSufficientCoverage,
      coverageAmount: policy.coverageAmount,
      coverageType: policy.policyType,
      validUntil: policy.endDate,
      status: isExpired ? "expired" : hasSufficientCoverage ? "active" : "insufficient",
      message: isExpired
        ? "Policy has expired"
        : !hasSufficientCoverage
        ? `Coverage amount (${policy.coverageAmount}) is less than required (${requiredAmount})`
        : "Coverage verified successfully",
    }
  }

  /**
   * Get policy status
   */
  static async getPolicyStatus(policyNumber: string): Promise<InsurancePolicy | null> {
    await this.delay(500)
    return this.policies.get(policyNumber) || null
  }

  /**
   * Submit claim
   */
  static async submitClaim(
    policyNumber: string,
    claimAmount: number,
    claimType: InsuranceClaim["claimType"],
    description?: string
  ): Promise<InsuranceClaim> {
    await this.delay(this.processingDelay)

    const claimId = `CLM-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

    const claim: InsuranceClaim = {
      claimId,
      policyNumber,
      claimAmount,
      currency: "GHS",
      claimType,
      status: "submitted",
      submittedAt: new Date().toISOString(),
    }

    this.claims.set(claimId, claim)

    // Simulate async processing
    setTimeout(() => {
      const updated = this.claims.get(claimId)
      if (updated) {
        // 70% approval rate
        if (Math.random() > 0.3) {
          updated.status = "under_review"
          updated.reviewedAt = new Date().toISOString()

          // Further processing
          setTimeout(() => {
            const final = this.claims.get(claimId)
            if (final) {
              final.status = Math.random() > 0.2 ? "approved" : "rejected"
              if (final.status === "rejected") {
                final.rejectionReason = "Insufficient documentation or claim exceeds policy coverage"
              }
              this.claims.set(claimId, final)
            }
          }, 10000)
        } else {
          updated.status = "rejected"
          updated.rejectionReason = "Claim does not meet policy terms and conditions"
          updated.reviewedAt = new Date().toISOString()
        }
        this.claims.set(claimId, updated)
      }
    }, 5000)

    return claim
  }

  /**
   * Get claim status
   */
  static async getClaimStatus(claimId: string): Promise<InsuranceClaim | null> {
    await this.delay(500)
    return this.claims.get(claimId) || null
  }

  /**
   * Calculate premium
   */
  static async calculatePremium(
    coverageAmount: number,
    policyType: InsurancePolicy["policyType"],
    insuranceCompany: InsurancePolicy["insuranceCompany"]
  ): Promise<{ premium: number; currency: string; breakdown: Record<string, number> }> {
    await this.delay(800)

    // Mock premium calculation
    const baseRate = policyType === "comprehensive" ? 0.03 : policyType === "vessel" ? 0.025 : 0.02
    const companyMultiplier = {
      SIC: 1.0,
      Enterprise: 1.05,
      Vanguard: 0.95,
      GLICO: 1.02,
    }[insuranceCompany]

    const premium = coverageAmount * baseRate * companyMultiplier

    return {
      premium: Math.round(premium * 100) / 100,
      currency: "GHS",
      breakdown: {
        basePremium: Math.round(coverageAmount * baseRate * 100) / 100,
        companyFee: Math.round(premium * 0.1 * 100) / 100,
        tax: Math.round(premium * 0.15 * 100) / 100,
      },
    }
  }

  /**
   * Delay simulation
   */
  private static delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  /**
   * Get all policies (for admin/testing)
   */
  static getAllPolicies(): InsurancePolicy[] {
    return Array.from(this.policies.values())
  }

  /**
   * Get all claims (for admin/testing)
   */
  static getAllClaims(): InsuranceClaim[] {
    return Array.from(this.claims.values())
  }

  /**
   * Reset mock data
   */
  static reset(): void {
    this.policies.clear()
    this.claims.clear()
  }
}

