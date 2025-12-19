/**
 * Mock SMS Service
 * Simulates SMS provider (Africa's Talking, Twilio) for development/testing
 * Stores messages in database/logs instead of sending real SMS
 * Can be replaced with real SMS service when ready
 */

export interface SMSMessage {
  id: string
  to: string
  message: string
  provider: "africas_talking" | "twilio" | "smsgh"
  status: "pending" | "sent" | "delivered" | "failed"
  sentAt?: string
  deliveredAt?: string
  failureReason?: string
  cost?: number
}

export interface SMSResponse {
  success: boolean
  messageId: string
  status: string
  message: string
}

export class MockSMSService {
  private static messages: Map<string, SMSMessage> = new Map()
  private static processingDelay = 500
  private static deliveryDelay = 2000

  /**
   * Send SMS
   */
  static async sendSMS(
    to: string,
    message: string,
    provider: SMSMessage["provider"] = "africas_talking"
  ): Promise<SMSResponse> {
    await this.delay(this.processingDelay)

    const messageId = `SMS-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

    const smsMessage: SMSMessage = {
      id: messageId,
      to: this.formatPhoneNumber(to),
      message,
      provider,
      status: "pending",
      cost: this.calculateCost(message.length),
    }

    this.messages.set(messageId, smsMessage)

    // Simulate async sending
    setTimeout(() => {
      const updated = this.messages.get(messageId)
      if (updated) {
        // 95% success rate
        if (Math.random() > 0.05) {
          updated.status = "sent"
          updated.sentAt = new Date().toISOString()

          // Simulate delivery
          setTimeout(() => {
            const delivered = this.messages.get(messageId)
            if (delivered && delivered.status === "sent") {
              delivered.status = "delivered"
              delivered.deliveredAt = new Date().toISOString()
              this.messages.set(messageId, delivered)
            }
          }, this.deliveryDelay)
        } else {
          updated.status = "failed"
          updated.failureReason = "Invalid phone number or network error"
        }
        this.messages.set(messageId, updated)
      }
    }, 1000)

    return {
      success: true,
      messageId,
      status: "pending",
      message: "SMS queued for delivery",
    }
  }

  /**
   * Send OTP
   */
  static async sendOTP(to: string, otp: string): Promise<SMSResponse> {
    const message = `Your GPHA verification code is: ${otp}. Valid for 10 minutes. Do not share this code.`
    return this.sendSMS(to, message)
  }

  /**
   * Send status update
   */
  static async sendStatusUpdate(
    to: string,
    entityType: string,
    entityId: string,
    status: string
  ): Promise<SMSResponse> {
    const message = `GPHA Update: Your ${entityType} (${entityId}) status has been updated to: ${status}. Visit gpha.gov.gh for details.`
    return this.sendSMS(to, message)
  }

  /**
   * Send alert
   */
  static async sendAlert(to: string, alertMessage: string): Promise<SMSResponse> {
    const message = `GPHA Alert: ${alertMessage}`
    return this.sendSMS(to, message)
  }

  /**
   * Get message status
   */
  static async getMessageStatus(messageId: string): Promise<SMSMessage | null> {
    await this.delay(300)
    return this.messages.get(messageId) || null
  }

  /**
   * Format phone number (Ghana format)
   */
  private static formatPhoneNumber(phone: string): string {
    // Remove all non-digits
    let cleaned = phone.replace(/\D/g, "")

    // Convert to Ghana format (+233...)
    if (cleaned.startsWith("0")) {
      cleaned = "233" + cleaned.substring(1)
    } else if (!cleaned.startsWith("233")) {
      cleaned = "233" + cleaned
    }

    return "+" + cleaned
  }

  /**
   * Calculate SMS cost (mock)
   */
  private static calculateCost(messageLength: number): number {
    // Ghana SMS rates: ~GH₵0.10-0.20 per SMS
    const smsCount = Math.ceil(messageLength / 160) // 160 chars per SMS
    return Math.round(smsCount * 0.15 * 100) / 100
  }

  /**
   * Delay simulation
   */
  private static delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  /**
   * Get all messages (for admin/testing)
   */
  static getAllMessages(): SMSMessage[] {
    return Array.from(this.messages.values())
  }

  /**
   * Get messages by phone number
   */
  static getMessagesByPhone(phoneNumber: string): SMSMessage[] {
    const formatted = this.formatPhoneNumber(phoneNumber)
    return Array.from(this.messages.values()).filter(msg => msg.to === formatted)
  }

  /**
   * Reset mock data
   */
  static reset(): void {
    this.messages.clear()
  }
}

