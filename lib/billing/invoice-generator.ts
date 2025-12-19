/**
 * Automated Billing and Invoicing System
 * Generates invoices automatically based on port operations
 */

export interface InvoiceItem {
  description: string
  quantity: number
  unitPrice: number
  amount: number
  taxRate?: number
  taxAmount?: number
}

export interface Invoice {
  id: string
  invoiceNumber: string
  referenceId: string
  referenceType: "vessel" | "cargo" | "berth" | "customs" | "service"
  issuedTo: string // Organization/User ID
  issuedToName: string
  issuedDate: string
  dueDate: string
  status: "draft" | "sent" | "paid" | "overdue" | "cancelled"
  items: InvoiceItem[]
  subtotal: number
  tax: number
  total: number
  currency: string
  paymentTerms: string
  notes?: string
  paidAt?: string
  paidBy?: string
}

export interface BillingRule {
  type: "vessel" | "cargo" | "berth" | "customs" | "service"
  name: string
  description: string
  calculation: "fixed" | "per_unit" | "percentage" | "tiered"
  amount?: number
  unit?: string
  percentage?: number
  tiers?: Array<{ min: number; max?: number; rate: number }>
  taxRate: number
  applicableTo?: string[] // Roles or organization types
}

/**
 * Automated Invoice Generator
 */
export class InvoiceGenerator {
  private static billingRules: BillingRule[] = [
    {
      type: "vessel",
      name: "Port Entry Fee",
      description: "Fee for vessel entry into port",
      calculation: "fixed",
      amount: 5000,
      taxRate: 0.15,
    },
    {
      type: "vessel",
      name: "Berth Charges",
      description: "Daily berth rental charges",
      calculation: "per_unit",
      amount: 2000,
      unit: "day",
      taxRate: 0.15,
    },
    {
      type: "cargo",
      name: "Cargo Handling Fee",
      description: "Fee per ton of cargo",
      calculation: "per_unit",
      amount: 50,
      unit: "ton",
      taxRate: 0.15,
    },
    {
      type: "cargo",
      name: "Container Handling",
      description: "Fee per container",
      calculation: "per_unit",
      amount: 200,
      unit: "container",
      taxRate: 0.15,
    },
    {
      type: "customs",
      name: "Customs Processing Fee",
      description: "Fee for customs declaration processing",
      calculation: "fixed",
      amount: 500,
      taxRate: 0.15,
    },
    {
      type: "berth",
      name: "Berth Maintenance Fee",
      description: "Monthly berth maintenance charge",
      calculation: "fixed",
      amount: 10000,
      taxRate: 0.15,
    },
  ]

  /**
   * Generate invoice for vessel operations
   */
  static generateVesselInvoice(
    vesselId: string,
    vesselName: string,
    organizationId: string,
    organizationName: string,
    daysAtBerth: number = 1
  ): Invoice {
    const items: InvoiceItem[] = []

    // Port entry fee
    const entryFeeRule = this.billingRules.find((r) => r.type === "vessel" && r.name === "Port Entry Fee")
    if (entryFeeRule && entryFeeRule.amount) {
      const taxAmount = entryFeeRule.amount * entryFeeRule.taxRate
      items.push({
        description: entryFeeRule.description,
        quantity: 1,
        unitPrice: entryFeeRule.amount,
        amount: entryFeeRule.amount,
        taxRate: entryFeeRule.taxRate,
        taxAmount,
      })
    }

    // Berth charges
    const berthRule = this.billingRules.find((r) => r.type === "vessel" && r.name === "Berth Charges")
    if (berthRule && berthRule.amount) {
      const amount = berthRule.amount * daysAtBerth
      const taxAmount = amount * berthRule.taxRate
      items.push({
        description: `${berthRule.description} (${daysAtBerth} ${berthRule.unit})`,
        quantity: daysAtBerth,
        unitPrice: berthRule.amount,
        amount,
        taxRate: berthRule.taxRate,
        taxAmount,
      })
    }

    return this.createInvoice({
      referenceId: vesselId,
      referenceType: "vessel",
      issuedTo: organizationId,
      issuedToName: organizationName,
      items,
      notes: `Invoice for vessel ${vesselName}`,
    })
  }

  /**
   * Generate invoice for cargo operations
   */
  static generateCargoInvoice(
    cargoId: string,
    cargoDescription: string,
    organizationId: string,
    organizationName: string,
    weight: number, // in kg
    containerCount?: number
  ): Invoice {
    const items: InvoiceItem[] = []

    // Cargo handling fee (per ton)
    const handlingRule = this.billingRules.find((r) => r.type === "cargo" && r.name === "Cargo Handling Fee")
    if (handlingRule && handlingRule.amount) {
      const tons = weight / 1000
      const amount = handlingRule.amount * tons
      const taxAmount = amount * handlingRule.taxRate
      items.push({
        description: `${handlingRule.description} (${tons.toFixed(2)} tons)`,
        quantity: tons,
        unitPrice: handlingRule.amount,
        amount: Math.round(amount),
        taxRate: handlingRule.taxRate,
        taxAmount: Math.round(taxAmount),
      })
    }

    // Container handling fee
    if (containerCount && containerCount > 0) {
      const containerRule = this.billingRules.find((r) => r.type === "cargo" && r.name === "Container Handling")
      if (containerRule && containerRule.amount) {
        const amount = containerRule.amount * containerCount
        const taxAmount = amount * containerRule.taxRate
        items.push({
          description: `${containerRule.description} (${containerCount} containers)`,
          quantity: containerCount,
          unitPrice: containerRule.amount,
          amount,
          taxRate: containerRule.taxRate,
          taxAmount,
        })
      }
    }

    return this.createInvoice({
      referenceId: cargoId,
      referenceType: "cargo",
      issuedTo: organizationId,
      issuedToName: organizationName,
      items,
      notes: `Invoice for cargo: ${cargoDescription}`,
    })
  }

  /**
   * Generate invoice for customs processing
   */
  static generateCustomsInvoice(
    customsEntryId: string,
    declarationNumber: string,
    organizationId: string,
    organizationName: string
  ): Invoice {
    const items: InvoiceItem[] = []

    const processingRule = this.billingRules.find((r) => r.type === "customs" && r.name === "Customs Processing Fee")
    if (processingRule && processingRule.amount) {
      const taxAmount = processingRule.amount * processingRule.taxRate
      items.push({
        description: processingRule.description,
        quantity: 1,
        unitPrice: processingRule.amount,
        amount: processingRule.amount,
        taxRate: processingRule.taxRate,
        taxAmount,
      })
    }

    return this.createInvoice({
      referenceId: customsEntryId,
      referenceType: "customs",
      issuedTo: organizationId,
      issuedToName: organizationName,
      items,
      notes: `Invoice for customs declaration ${declarationNumber}`,
    })
  }

  /**
   * Create invoice from items
   */
  private static createInvoice(data: {
    referenceId: string
    referenceType: Invoice["referenceType"]
    issuedTo: string
    issuedToName: string
    items: InvoiceItem[]
    notes?: string
  }): Invoice {
    const subtotal = data.items.reduce((sum, item) => sum + item.amount, 0)
    const tax = data.items.reduce((sum, item) => sum + (item.taxAmount || 0), 0)
    const total = subtotal + tax

    const issuedDate = new Date()
    const dueDate = new Date(issuedDate)
    dueDate.setDate(dueDate.getDate() + 30) // 30 days payment terms

    return {
      id: `INV${Date.now()}`,
      invoiceNumber: `INV-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`,
      referenceId: data.referenceId,
      referenceType: data.referenceType,
      issuedTo: data.issuedTo,
      issuedToName: data.issuedToName,
      issuedDate: issuedDate.toISOString(),
      dueDate: dueDate.toISOString(),
      status: "draft",
      items: data.items,
      subtotal,
      tax,
      total,
      currency: "GHS",
      paymentTerms: "Net 30 days",
      notes: data.notes,
    }
  }

  /**
   * Get billing rules
   */
  static getBillingRules(): BillingRule[] {
    return this.billingRules
  }

  /**
   * Add custom billing rule
   */
  static addBillingRule(rule: BillingRule): void {
    this.billingRules.push(rule)
  }
}

