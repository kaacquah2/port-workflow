/**
 * Mock Bank API Service
 * Simulates bank payment verification for development/testing
 * Supports: BoG, Commercial Banks, Mobile Money
 * Can be replaced with real bank APIs when access is granted
 */

export interface BankPayment {
  referenceId: string
  amount: number
  currency: string
  bankName: string
  accountNumber?: string
  mobileMoneyNumber?: string
  status: "pending" | "processing" | "verified" | "failed" | "reversed"
  transactionId?: string
  verifiedAt?: string
  failureReason?: string
}

export interface BankGuarantee {
  guaranteeNumber: string
  bankName: string
  amount: number
  currency: string
  beneficiary: string
  expiryDate: string
  status: "active" | "expired" | "revoked"
  verifiedAt?: string
}

export class MockBankAPIService {
  private static payments: Map<string, BankPayment> = new Map()
  private static guarantees: Map<string, BankGuarantee> = new Map()
  private static processingDelay = 1500

  /**
   * Verify payment
   */
  static async verifyPayment(referenceId: string, amount: number, bankName: string): Promise<BankPayment> {
    await this.delay(this.processingDelay)

    // Check if payment already exists
    let payment = this.payments.get(referenceId)

    if (!payment) {
      // Simulate verification processing with delay
      await this.delay(1000) // Additional delay for verification
      
      // 90% success rate in mock
      const isSuccessful = Math.random() > 0.1
      
      // Create payment record with final status
      payment = {
        referenceId,
        amount,
        currency: "GHS",
        bankName,
        status: isSuccessful ? "verified" : "failed",
        transactionId: isSuccessful ? `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 9)}` : undefined,
        verifiedAt: isSuccessful ? new Date().toISOString() : undefined,
        failureReason: !isSuccessful ? "Insufficient funds or account not found" : undefined,
      }
      this.payments.set(referenceId, payment)
    } else {
      // If payment exists, wait a bit and return current status
      await this.delay(500)
    }

    return payment
  }

  /**
   * Get payment status
   */
  static async getPaymentStatus(referenceId: string): Promise<BankPayment | null> {
    await this.delay(500)
    return this.payments.get(referenceId) || null
  }

  /**
   * Verify bank guarantee
   */
  static async verifyGuarantee(guaranteeNumber: string, bankName: string): Promise<BankGuarantee> {
    await this.delay(this.processingDelay)

    if (!this.guarantees.has(guaranteeNumber)) {
      const guarantee: BankGuarantee = {
        guaranteeNumber,
        bankName,
        amount: 0, // Will be set by caller
        currency: "GHS",
        beneficiary: "Ghana Ports Authority",
        expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year from now
        status: "active",
        verifiedAt: new Date().toISOString(),
      }
      this.guarantees.set(guaranteeNumber, guarantee)
    }

    return this.guarantees.get(guaranteeNumber)!
  }

  /**
   * Get account balance (mock)
   */
  static async getAccountBalance(accountNumber: string, bankName: string): Promise<{ balance: number; currency: string }> {
    await this.delay(800)
    // Mock balance - in real system, this would query the bank
    return {
      balance: Math.random() * 1000000, // Random balance up to 1M
      currency: "GHS",
    }
  }

  /**
   * Reconcile transactions
   */
  static async reconcileTransactions(
    startDate: string,
    endDate: string,
    bankName: string
  ): Promise<{ matched: number; unmatched: number; total: number }> {
    await this.delay(1000)

    const payments = Array.from(this.payments.values()).filter(
      p => p.bankName === bankName && p.verifiedAt && 
      p.verifiedAt >= startDate && p.verifiedAt <= endDate
    )

    return {
      matched: payments.length,
      unmatched: Math.floor(payments.length * 0.1), // 10% unmatched
      total: payments.length,
    }
  }

  /**
   * Simulate mobile money payment
   */
  static async verifyMobileMoneyPayment(
    referenceId: string,
    amount: number,
    provider: "MTN" | "Vodafone" | "AirtelTigo",
    phoneNumber: string
  ): Promise<BankPayment> {
    await this.delay(this.processingDelay)
    
    // Additional delay for mobile money verification
    await this.delay(1500)

    // 85% success rate for mobile money
    const isSuccessful = Math.random() > 0.15

    const payment: BankPayment = {
      referenceId,
      amount,
      currency: "GHS",
      bankName: `${provider} Mobile Money`,
      mobileMoneyNumber: phoneNumber,
      status: isSuccessful ? "verified" : "failed",
      transactionId: isSuccessful ? `MM-${Date.now()}-${Math.random().toString(36).substr(2, 9)}` : undefined,
      verifiedAt: isSuccessful ? new Date().toISOString() : undefined,
      failureReason: !isSuccessful ? "Transaction declined by mobile money provider" : undefined,
    }

    this.payments.set(referenceId, payment)
    return payment
  }

  /**
   * Delay simulation
   */
  private static delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  /**
   * Get all payments (for admin/testing)
   */
  static getAllPayments(): BankPayment[] {
    return Array.from(this.payments.values())
  }

  /**
   * Reset mock data
   */
  static reset(): void {
    this.payments.clear()
    this.guarantees.clear()
  }
}

