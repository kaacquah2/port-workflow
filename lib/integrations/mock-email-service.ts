/**
 * Mock Email Service
 * Simulates email provider (SendGrid, Mailgun) for development/testing
 * Stores emails in database/logs instead of sending real emails
 * Can be replaced with real email service when ready
 */

export interface EmailMessage {
  id: string
  to: string | string[]
  cc?: string | string[]
  bcc?: string | string[]
  subject: string
  html?: string
  text?: string
  from: string
  fromName?: string
  attachments?: Array<{
    filename: string
    content: string
    contentType: string
  }>
  status: "pending" | "sent" | "delivered" | "bounced" | "failed"
  sentAt?: string
  deliveredAt?: string
  failureReason?: string
  provider: "sendgrid" | "mailgun" | "ses"
}

export interface EmailResponse {
  success: boolean
  messageId: string
  status: string
  message: string
}

export class MockEmailService {
  private static emails: Map<string, EmailMessage> = new Map()
  private static processingDelay = 800

  /**
   * Send email
   */
  static async sendEmail(
    to: string | string[],
    subject: string,
    html: string,
    text?: string,
    options?: {
      from?: string
      fromName?: string
      cc?: string | string[]
      bcc?: string | string[]
      attachments?: EmailMessage["attachments"]
    }
  ): Promise<EmailResponse> {
    await this.delay(this.processingDelay)

    const messageId = `EMAIL-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

    const email: EmailMessage = {
      id: messageId,
      to,
      subject,
      html,
      text: text || this.htmlToText(html),
      from: options?.from || "noreply@gpha.gov.gh",
      fromName: options?.fromName || "Ghana Ports Authority",
      cc: options?.cc,
      bcc: options?.bcc,
      attachments: options?.attachments,
      status: "pending",
      provider: "sendgrid",
    }

    this.emails.set(messageId, email)

    // Simulate async sending
    setTimeout(() => {
      const updated = this.emails.get(messageId)
      if (updated) {
        // 98% success rate
        if (Math.random() > 0.02) {
          updated.status = "sent"
          updated.sentAt = new Date().toISOString()

          // Simulate delivery
          setTimeout(() => {
            const delivered = this.emails.get(messageId)
            if (delivered && delivered.status === "sent") {
              // 95% delivery rate
              if (Math.random() > 0.05) {
                delivered.status = "delivered"
                delivered.deliveredAt = new Date().toISOString()
              } else {
                delivered.status = "bounced"
                delivered.failureReason = "Email address does not exist or mailbox full"
              }
              this.emails.set(messageId, delivered)
            }
          }, 2000)
        } else {
          updated.status = "failed"
          updated.failureReason = "SMTP server error or invalid email address"
        }
        this.emails.set(messageId, updated)
      }
    }, 1000)

    return {
      success: true,
      messageId,
      status: "pending",
      message: "Email queued for delivery",
    }
  }

  /**
   * Send transactional email
   */
  static async sendTransactional(
    to: string,
    template: "welcome" | "status_update" | "payment_receipt" | "alert" | "report",
    data: Record<string, any>
  ): Promise<EmailResponse> {
    const templates = {
      welcome: {
        subject: "Welcome to Ghana Ports Authority",
        html: this.generateWelcomeEmail(data),
      },
      status_update: {
        subject: `Status Update: ${data.entityType || "Item"}`,
        html: this.generateStatusUpdateEmail(data),
      },
      payment_receipt: {
        subject: "Payment Receipt - Ghana Ports Authority",
        html: this.generatePaymentReceiptEmail(data),
      },
      alert: {
        subject: `Alert: ${data.title || "Important Notice"}`,
        html: this.generateAlertEmail(data),
      },
      report: {
        subject: `Report: ${data.reportName || "Monthly Report"}`,
        html: this.generateReportEmail(data),
      },
    }

    const templateData = templates[template]

    return this.sendEmail(to, templateData.subject, templateData.html)
  }

  /**
   * Get email status
   */
  static async getEmailStatus(messageId: string): Promise<EmailMessage | null> {
    await this.delay(300)
    return this.emails.get(messageId) || null
  }

  /**
   * Convert HTML to text
   */
  private static htmlToText(html: string): string {
    return html
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .trim()
  }

  /**
   * Generate welcome email
   */
  private static generateWelcomeEmail(data: Record<string, any>): string {
    return `
      <html>
        <body>
          <h2>Welcome to Ghana Ports Authority</h2>
          <p>Hello ${data.name || "User"},</p>
          <p>Your account has been created successfully.</p>
          <p>Role: ${data.role || "User"}</p>
          <p>You can now access the system at <a href="${data.loginUrl || "https://gpha.gov.gh"}">gpha.gov.gh</a></p>
        </body>
      </html>
    `
  }

  /**
   * Generate status update email
   */
  private static generateStatusUpdateEmail(data: Record<string, any>): string {
    return `
      <html>
        <body>
          <h2>Status Update</h2>
          <p>Your ${data.entityType || "item"} (${data.entityId || "N/A"}) status has been updated.</p>
          <p><strong>New Status:</strong> ${data.status || "Unknown"}</p>
          ${data.message ? `<p>${data.message}</p>` : ""}
        </body>
      </html>
    `
  }

  /**
   * Generate payment receipt email
   */
  private static generatePaymentReceiptEmail(data: Record<string, any>): string {
    return `
      <html>
        <body>
          <h2>Payment Receipt</h2>
          <p>Thank you for your payment.</p>
          <p><strong>Reference:</strong> ${data.reference || "N/A"}</p>
          <p><strong>Amount:</strong> GH₵ ${data.amount || "0.00"}</p>
          <p><strong>Date:</strong> ${data.date || new Date().toLocaleString()}</p>
        </body>
      </html>
    `
  }

  /**
   * Generate alert email
   */
  private static generateAlertEmail(data: Record<string, any>): string {
    return `
      <html>
        <body>
          <h2>${data.title || "Alert"}</h2>
          <p>${data.message || "You have a new alert."}</p>
          ${data.actionUrl ? `<p><a href="${data.actionUrl}">View Details</a></p>` : ""}
        </body>
      </html>
    `
  }

  /**
   * Generate report email
   */
  private static generateReportEmail(data: Record<string, any>): string {
    return `
      <html>
        <body>
          <h2>${data.reportName || "Report"}</h2>
          <p>Please find attached your requested report.</p>
          ${data.downloadUrl ? `<p><a href="${data.downloadUrl}">Download Report</a></p>` : ""}
        </body>
      </html>
    `
  }

  /**
   * Delay simulation
   */
  private static delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  /**
   * Get all emails (for admin/testing)
   */
  static getAllEmails(): EmailMessage[] {
    return Array.from(this.emails.values())
  }

  /**
   * Get emails by recipient
   */
  static getEmailsByRecipient(email: string): EmailMessage[] {
    return Array.from(this.emails.values()).filter(msg => {
      if (Array.isArray(msg.to)) {
        return msg.to.includes(email)
      }
      return msg.to === email
    })
  }

  /**
   * Reset mock data
   */
  static reset(): void {
    this.emails.clear()
  }
}

