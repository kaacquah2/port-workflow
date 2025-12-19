/**
 * Mock ICUMS (Integrated Customs Management System) Service
 * Simulates GRA Customs API for development/testing
 * Can be replaced with real ICUMS API when access is granted
 */

export interface ICUMSDeclaration {
  declarationNumber: string
  declarationType: "import" | "export"
  hsCode: string
  totalValue: number
  currency: string
  status: "submitted" | "under_review" | "approved" | "rejected" | "cleared"
  dutyAmount: number
  taxAmount: number
  riskLevel: "low" | "medium" | "high"
  inspectionRequired: boolean
  clearanceDate?: string
  rejectionReason?: string
  customsOfficer?: string
}

export interface ICUMSContainerStatus {
  containerNumber: string
  status: "pending" | "under_review" | "cleared" | "on_hold" | "rejected"
  customsStatus: string
  holdReason?: string
  clearanceDate?: string
}

export class MockICUMSService {
  private static declarations: Map<string, ICUMSDeclaration> = new Map()
  private static containerStatuses: Map<string, ICUMSContainerStatus> = new Map()
  private static processingDelay = 2000 // 2 seconds simulation delay

  /**
   * Submit customs declaration
   */
  static async submitDeclaration(declaration: Omit<ICUMSDeclaration, "status" | "dutyAmount" | "taxAmount">): Promise<ICUMSDeclaration> {
    // Simulate API delay
    await this.delay(this.processingDelay)

    // Auto-calculate duty (mock calculation)
    const dutyAmount = this.calculateDuty(declaration.totalValue, declaration.hsCode)
    const taxAmount = this.calculateTax(declaration.totalValue)

    // Auto-assess risk
    const riskLevel = this.assessRisk(declaration.totalValue, declaration.hsCode)
    const inspectionRequired = riskLevel === "high" || Math.random() > 0.7

    const icumsDeclaration: ICUMSDeclaration = {
      ...declaration,
      status: inspectionRequired ? "under_review" : "approved",
      dutyAmount,
      taxAmount,
      riskLevel,
      inspectionRequired,
    }

    this.declarations.set(declaration.declarationNumber, icumsDeclaration)

    // Simulate async processing - update status after delay
    if (inspectionRequired) {
      setTimeout(() => {
        const updated = this.declarations.get(declaration.declarationNumber)
        if (updated) {
          updated.status = Math.random() > 0.3 ? "approved" : "rejected"
          if (updated.status === "rejected") {
            updated.rejectionReason = "Inspection failed - documentation incomplete"
          } else {
            updated.clearanceDate = new Date().toISOString()
          }
          this.declarations.set(declaration.declarationNumber, updated)
        }
      }, 5000)
    } else {
      icumsDeclaration.clearanceDate = new Date().toISOString()
    }

    return icumsDeclaration
  }

  /**
   * Get declaration status
   */
  static async getDeclarationStatus(declarationNumber: string): Promise<ICUMSDeclaration | null> {
    await this.delay(500)
    return this.declarations.get(declarationNumber) || null
  }

  /**
   * Get container customs status
   */
  static async getContainerStatus(containerNumber: string): Promise<ICUMSContainerStatus> {
    await this.delay(500)

    if (!this.containerStatuses.has(containerNumber)) {
      // Create initial status
      const status: ICUMSContainerStatus = {
        containerNumber,
        status: Math.random() > 0.7 ? "under_review" : "pending",
        customsStatus: "awaiting_declaration",
      }
      this.containerStatuses.set(containerNumber, status)
    }

    const status = this.containerStatuses.get(containerNumber)!
    
    // Simulate status progression
    if (status.status === "pending" && Math.random() > 0.5) {
      status.status = "under_review"
      status.customsStatus = "being_processed"
    } else if (status.status === "under_review" && Math.random() > 0.6) {
      status.status = "cleared"
      status.customsStatus = "cleared_for_release"
      status.clearanceDate = new Date().toISOString()
    }

    return status
  }

  /**
   * Verify clearance
   */
  static async verifyClearance(declarationNumber: string): Promise<{ verified: boolean; message: string }> {
    await this.delay(1000)
    const declaration = this.declarations.get(declarationNumber)

    if (!declaration) {
      return { verified: false, message: "Declaration not found" }
    }

    if (declaration.status === "cleared" || declaration.status === "approved") {
      return { verified: true, message: "Clearance verified successfully" }
    }

    return { verified: false, message: `Clearance status: ${declaration.status}` }
  }

  /**
   * Calculate duty (mock calculation)
   */
  private static calculateDuty(value: number, hsCode?: string): number {
    // Mock calculation based on HS code and value
    const baseRate = 0.1 // 10% base rate
    const hsCodeMultiplier = hsCode ? parseFloat(hsCode.slice(0, 2)) / 100 : 1
    return Math.round(value * baseRate * hsCodeMultiplier * 100) / 100
  }

  /**
   * Calculate tax (mock calculation)
   */
  private static calculateTax(value: number): number {
    // VAT at 12.5% + NHIL at 2.5% = 15% total
    return Math.round(value * 0.15 * 100) / 100
  }

  /**
   * Assess risk level
   */
  private static assessRisk(value: number, hsCode?: string): "low" | "medium" | "high" {
    if (value > 100000) return "high"
    if (value > 50000) return "medium"
    if (hsCode && ["01", "02", "03"].includes(hsCode.slice(0, 2))) return "high" // Food items
    return "low"
  }

  /**
   * Delay simulation
   */
  private static delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  /**
   * Get all declarations (for admin/testing)
   */
  static getAllDeclarations(): ICUMSDeclaration[] {
    return Array.from(this.declarations.values())
  }

  /**
   * Reset mock data (for testing)
   */
  static reset(): void {
    this.declarations.clear()
    this.containerStatuses.clear()
  }
}

