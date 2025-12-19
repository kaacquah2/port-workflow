/**
 * Mock Payment Gateway Service
 * Simulates payment gateway (Paystack/Flutterwave) for development/testing
 * Uses test mode - can be replaced with real gateway when ready
 */

export interface PaymentRequest {
  amount: number
  currency: string
  email: string
  reference?: string
  metadata?: Record<string, any>
  callbackUrl?: string
}

export interface PaymentResponse {
  success: boolean
  authorizationUrl?: string
  accessCode?: string
  reference: string
  amount: number
  currency: string
  status: "pending" | "success" | "failed"
  message: string
}

export interface PaymentVerification {
  reference: string
  amount: number
  currency: string
  status: "success" | "failed" | "pending"
  paidAt?: string
  channel: "card" | "bank" | "mobile_money" | "ussd"
  customer: {
    email: string
    name?: string
  }
  authorization?: {
    authorizationCode: string
    cardType: string
    last4: string
    expMonth: string
    expYear: string
  }
}

export class MockPaymentGatewayService {
  private static payments: Map<string, PaymentVerification> = new Map()
  private static processingDelay = 1000

  /**
   * Initialize payment
   */
  static async initializePayment(request: PaymentRequest): Promise<PaymentResponse> {
    await this.delay(this.processingDelay)

    const reference = request.reference || `PAY-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    const accessCode = `ACC-${Math.random().toString(36).substr(2, 12)}`

    // For mock, simulate immediate payment success (85% success rate)
    // In real scenario, this would return a pending status and user would complete payment
    const willSucceed = Math.random() > 0.15
    const initialStatus = willSucceed ? "success" : "pending"

    // Create payment record
    const payment: PaymentVerification = {
      reference,
      amount: request.amount,
      currency: request.currency,
      status: initialStatus,
      channel: "card", // Default
      customer: {
        email: request.email,
      },
      paidAt: willSucceed ? new Date().toISOString() : undefined,
    }

    if (willSucceed && payment.status === "success") {
      payment.authorization = {
        authorizationCode: `AUTH-${Math.random().toString(36).substr(2, 10)}`,
        cardType: ["Visa", "Mastercard", "Verve"][Math.floor(Math.random() * 3)],
        last4: Math.floor(1000 + Math.random() * 9000).toString(),
        expMonth: String(Math.floor(Math.random() * 12) + 1).padStart(2, "0"),
        expYear: String(new Date().getFullYear() + Math.floor(Math.random() * 5) + 1),
      }
    }

    this.payments.set(reference, payment)

    return {
      success: true,
      authorizationUrl: willSucceed ? undefined : `/payment/verify?reference=${reference}`,
      accessCode,
      reference,
      amount: request.amount,
      currency: request.currency,
      status: initialStatus,
      message: willSucceed ? "Payment processed successfully" : "Payment initialized. Please complete payment.",
    }
  }

  /**
   * Verify payment
   */
  static async verifyPayment(reference: string): Promise<PaymentVerification | null> {
    await this.delay(800)

    const payment = this.payments.get(reference)

    if (!payment) {
      return null
    }

    // Simulate payment processing
    if (payment.status === "pending") {
      // 85% success rate in mock
      if (Math.random() > 0.15) {
        payment.status = "success"
        payment.paidAt = new Date().toISOString()
        payment.channel = this.getRandomChannel()
        
        if (payment.channel === "card") {
          payment.authorization = {
            authorizationCode: `AUTH-${Math.random().toString(36).substr(2, 10)}`,
            cardType: ["Visa", "Mastercard", "Verve"][Math.floor(Math.random() * 3)],
            last4: Math.floor(1000 + Math.random() * 9000).toString(),
            expMonth: String(Math.floor(Math.random() * 12) + 1).padStart(2, "0"),
            expYear: String(new Date().getFullYear() + Math.floor(Math.random() * 5) + 1),
          }
        }
      } else {
        payment.status = "failed"
      }
      
      this.payments.set(reference, payment)
    }

    return payment
  }

  /**
   * Process mobile money payment
   */
  static async processMobileMoney(
    amount: number,
    phoneNumber: string,
    provider: "MTN" | "Vodafone" | "AirtelTigo"
  ): Promise<PaymentResponse> {
    await this.delay(this.processingDelay)

    const reference = `MM-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

    const payment: PaymentVerification = {
      reference,
      amount,
      currency: "GHS",
      status: "pending",
      channel: "mobile_money",
      customer: {
        email: `${phoneNumber}@${provider.toLowerCase()}.gh`,
      },
    }

    this.payments.set(reference, payment)

    // Simulate async processing
    setTimeout(() => {
      const updated = this.payments.get(reference)
      if (updated) {
        updated.status = Math.random() > 0.2 ? "success" : "failed"
        if (updated.status === "success") {
          updated.paidAt = new Date().toISOString()
        }
        this.payments.set(reference, updated)
      }
    }, 3000)

    return {
      success: true,
      reference,
      amount,
      currency: "GHS",
      status: "pending",
      message: `Mobile Money payment initiated. Check your ${provider} phone for confirmation.`,
    }
  }

  /**
   * Process bank transfer
   */
  static async processBankTransfer(
    amount: number,
    bankCode: string,
    accountNumber: string
  ): Promise<PaymentResponse> {
    await this.delay(this.processingDelay)

    const reference = `BT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

    const payment: PaymentVerification = {
      reference,
      amount,
      currency: "GHS",
      status: "pending",
      channel: "bank",
      customer: {
        email: `${accountNumber}@bank.gh`,
      },
    }

    this.payments.set(reference, payment)

    // Simulate async processing
    setTimeout(() => {
      const updated = this.payments.get(reference)
      if (updated) {
        updated.status = Math.random() > 0.25 ? "success" : "failed"
        if (updated.status === "success") {
          updated.paidAt = new Date().toISOString()
        }
        this.payments.set(reference, updated)
      }
    }, 5000)

    return {
      success: true,
      reference,
      amount,
      currency: "GHS",
      status: "pending",
      message: "Bank transfer initiated. Processing may take 1-3 business days.",
    }
  }

  /**
   * Refund payment
   */
  static async refundPayment(reference: string, amount?: number): Promise<{ success: boolean; message: string }> {
    await this.delay(1000)

    const payment = this.payments.get(reference)

    if (!payment) {
      return { success: false, message: "Payment not found" }
    }

    if (payment.status !== "success") {
      return { success: false, message: "Payment not successful, cannot refund" }
    }

    // Create refund record
    const refundReference = `REF-${reference}`
    const refund: PaymentVerification = {
      reference: refundReference,
      amount: amount || payment.amount,
      currency: payment.currency,
      status: "success",
      channel: payment.channel,
      customer: payment.customer,
      paidAt: new Date().toISOString(),
    }

    this.payments.set(refundReference, refund)

    return { success: true, message: "Refund processed successfully" }
  }

  /**
   * Get random payment channel
   */
  private static getRandomChannel(): "card" | "bank" | "mobile_money" | "ussd" {
    const channels: Array<"card" | "bank" | "mobile_money" | "ussd"> = ["card", "bank", "mobile_money", "ussd"]
    return channels[Math.floor(Math.random() * channels.length)]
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
  static getAllPayments(): PaymentVerification[] {
    return Array.from(this.payments.values())
  }

  /**
   * Reset mock data
   */
  static reset(): void {
    this.payments.clear()
  }
}

