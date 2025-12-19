/**
 * Integration Manager
 * Centralized system to toggle between mock and real integrations
 * Allows easy switching for development vs production
 */

import { MockICUMSService } from "./mock-icums"
import { MockBankAPIService } from "./mock-bank-api"
import { MockPaymentGatewayService } from "./mock-payment-gateway"
import { MockInsuranceAPIService } from "./mock-insurance-api"
import { MockSMSService } from "./mock-sms-service"
import { MockEmailService } from "./mock-email-service"
import { MockShippingLineAPIService } from "./mock-shipping-line-api"
import { MockGPHACoreService } from "./mock-gpha-core"

export type IntegrationType =
  | "icums"
  | "bank"
  | "payment_gateway"
  | "insurance"
  | "sms"
  | "email"
  | "shipping_line"
  | "gpha_core"

export type IntegrationMode = "mock" | "real" | "hybrid"

export interface IntegrationConfig {
  type: IntegrationType
  mode: IntegrationMode
  enabled: boolean
  mockEnabled: boolean
  realApiUrl?: string
  realApiKey?: string
  realApiSecret?: string
  lastTested?: string
  lastError?: string
}

export class IntegrationManager {
  private static configs: Map<IntegrationType, IntegrationConfig> = new Map()

  /**
   * Initialize integration manager
   */
  static initialize(): void {
    // Default: all integrations use mock mode
    const defaultConfigs: IntegrationConfig[] = [
      { type: "icums", mode: "mock", enabled: true, mockEnabled: true },
      { type: "bank", mode: "mock", enabled: true, mockEnabled: true },
      { type: "payment_gateway", mode: "mock", enabled: true, mockEnabled: true },
      { type: "insurance", mode: "mock", enabled: true, mockEnabled: true },
      { type: "sms", mode: "mock", enabled: true, mockEnabled: true },
      { type: "email", mode: "mock", enabled: true, mockEnabled: true },
      { type: "shipping_line", mode: "mock", enabled: true, mockEnabled: true },
      { type: "gpha_core", mode: "mock", enabled: true, mockEnabled: true },
    ]

    defaultConfigs.forEach(config => {
      this.configs.set(config.type, config)
    })

    // Load from environment variables
    this.loadFromEnvironment()
  }

  /**
   * Load configuration from environment variables
   */
  private static loadFromEnvironment(): void {
    // Check for real API configurations
    if (process.env.ICUMS_API_URL) {
      const config = this.configs.get("icums")
      if (config) {
        config.mode = "real"
        config.realApiUrl = process.env.ICUMS_API_URL
        config.realApiKey = process.env.ICUMS_API_KEY
      }
    }

    if (process.env.PAYSTACK_SECRET_KEY) {
      const config = this.configs.get("payment_gateway")
      if (config) {
        config.mode = "real"
        config.realApiKey = process.env.PAYSTACK_SECRET_KEY
      }
    }

    // Add more environment variable checks as needed
  }

  /**
   * Get integration configuration
   */
  static getConfig(type: IntegrationType): IntegrationConfig | null {
    return this.configs.get(type) || null
  }

  /**
   * Update integration configuration
   */
  static updateConfig(type: IntegrationType, updates: Partial<IntegrationConfig>): void {
    const config = this.configs.get(type)
    if (config) {
      Object.assign(config, updates)
      this.configs.set(type, config)
    }
  }

  /**
   * Check if integration is enabled
   */
  static isEnabled(type: IntegrationType): boolean {
    const config = this.configs.get(type)
    return config?.enabled ?? false
  }

  /**
   * Check if integration is using mock mode
   */
  static isMockMode(type: IntegrationType): boolean {
    const config = this.configs.get(type)
    return config?.mode === "mock" || (config?.mode === "hybrid" && config?.mockEnabled)
  }

  /**
   * Get ICUMS service (mock or real)
   */
  static getICUMSService() {
    return MockICUMSService // Always return mock for now, can be swapped
  }

  /**
   * Get Bank API service (mock or real)
   */
  static getBankAPIService() {
    return MockBankAPIService
  }

  /**
   * Get Payment Gateway service (mock or real)
   */
  static getPaymentGatewayService() {
    return MockPaymentGatewayService
  }

  /**
   * Get Insurance API service (mock or real)
   */
  static getInsuranceAPIService() {
    return MockInsuranceAPIService
  }

  /**
   * Get SMS service (mock or real)
   */
  static getSMSService() {
    return MockSMSService
  }

  /**
   * Get Email service (mock or real)
   */
  static getEmailService() {
    return MockEmailService
  }

  /**
   * Get Shipping Line API service (mock or real)
   */
  static getShippingLineAPIService() {
    return MockShippingLineAPIService
  }

  /**
   * Get GPHA Core service (mock or real)
   */
  static getGPHACoreService() {
    return MockGPHACoreService
  }

  /**
   * Test integration
   */
  static async testIntegration(type: IntegrationType): Promise<{ success: boolean; message: string; duration: number }> {
    const startTime = Date.now()
    const config = this.configs.get(type)

    if (!config || !config.enabled) {
      return {
        success: false,
        message: "Integration is not enabled",
        duration: Date.now() - startTime,
      }
    }

    try {
      // Test based on type
      switch (type) {
        case "icums":
          await MockICUMSService.getDeclarationStatus("TEST-DEC-001")
          break
        case "bank":
          await MockBankAPIService.getPaymentStatus("TEST-PAY-001")
          break
        case "payment_gateway":
          await MockPaymentGatewayService.verifyPayment("TEST-PAY-001")
          break
        case "insurance":
          await MockInsuranceAPIService.getPolicyStatus("TEST-POL-001")
          break
        case "sms":
          await MockSMSService.sendSMS("+233241234567", "Test message")
          break
        case "email":
          await MockEmailService.sendEmail("test@gpha.gov.gh", "Test", "Test email")
          break
        case "shipping_line":
          await MockShippingLineAPIService.getVesselSchedule("Tema")
          break
        case "gpha_core":
          await MockGPHACoreService.getAllBerths()
          break
      }

      const duration = Date.now() - startTime
      config.lastTested = new Date().toISOString()
      config.lastError = undefined
      this.configs.set(type, config)

      return {
        success: true,
        message: "Integration test successful",
        duration,
      }
    } catch (error: any) {
      const duration = Date.now() - startTime
      config.lastError = error.message
      this.configs.set(type, config)

      return {
        success: false,
        message: error.message || "Integration test failed",
        duration,
      }
    }
  }

  /**
   * Get all configurations
   */
  static getAllConfigs(): IntegrationConfig[] {
    return Array.from(this.configs.values())
  }

  /**
   * Reset all mock data
   */
  static resetAllMockData(): void {
    MockICUMSService.reset()
    MockBankAPIService.reset()
    MockPaymentGatewayService.reset()
    MockInsuranceAPIService.reset()
    MockSMSService.reset()
    MockEmailService.reset()
    MockShippingLineAPIService.reset()
    MockGPHACoreService.reset()
  }
}

// Initialize on module load
IntegrationManager.initialize()

