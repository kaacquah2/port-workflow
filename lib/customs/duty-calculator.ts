/**
 * Automated Duty Calculation Module
 * Calculates customs duties and taxes based on HS codes, value, and Ghana customs regulations
 */

export interface DutyCalculationInput {
  hsCode: string
  totalValue: number
  currency: string
  declarationType: "import" | "export"
  origin?: string
  weight?: number
  quantity?: number
}

export interface DutyCalculationResult {
  dutyAmount: number
  taxAmount: number
  vatAmount: number
  nhilAmount: number // National Health Insurance Levy
  getfundAmount: number // Ghana Education Trust Fund Levy
  totalAmount: number
  breakdown: {
    item: string
    rate: number
    base: number
    amount: number
  }[]
  currency: string
}

/**
 * HS Code Duty Rates Database
 * Based on Ghana Customs tariff structure
 */
const HS_CODE_RATES: Record<string, {
  dutyRate: number // Percentage
  vatRate: number // Percentage (usually 12.5%)
  nhilRate: number // Percentage (usually 2.5%)
  getfundRate: number // Percentage (usually 2.5%)
  description: string
}> = {
  // Electronics and Machinery
  "8471": { dutyRate: 0, vatRate: 12.5, nhilRate: 2.5, getfundRate: 2.5, description: "Automatic data processing machines" },
  "8517": { dutyRate: 0, vatRate: 12.5, nhilRate: 2.5, getfundRate: 2.5, description: "Telephone sets" },
  "8528": { dutyRate: 0, vatRate: 12.5, nhilRate: 2.5, getfundRate: 2.5, description: "Monitors and projectors" },
  
  // Vehicles
  "8703": { dutyRate: 20, vatRate: 12.5, nhilRate: 2.5, getfundRate: 2.5, description: "Motor vehicles" },
  "8704": { dutyRate: 20, vatRate: 12.5, nhilRate: 2.5, getfundRate: 2.5, description: "Motor vehicles for goods transport" },
  
  // Textiles
  "5007": { dutyRate: 10, vatRate: 12.5, nhilRate: 2.5, getfundRate: 2.5, description: "Woven fabrics of silk" },
  "5208": { dutyRate: 10, vatRate: 12.5, nhilRate: 2.5, getfundRate: 2.5, description: "Woven fabrics of cotton" },
  
  // Food and Beverages
  "0901": { dutyRate: 5, vatRate: 12.5, nhilRate: 2.5, getfundRate: 2.5, description: "Coffee" },
  "0902": { dutyRate: 5, vatRate: 12.5, nhilRate: 2.5, getfundRate: 2.5, description: "Tea" },
  "2203": { dutyRate: 20, vatRate: 12.5, nhilRate: 2.5, getfundRate: 2.5, description: "Beer" },
  
  // Chemicals
  "2903": { dutyRate: 10, vatRate: 12.5, nhilRate: 2.5, getfundRate: 2.5, description: "Halogenated derivatives" },
  
  // Raw Materials
  "2601": { dutyRate: 0, vatRate: 0, nhilRate: 0, getfundRate: 0, description: "Iron ores and concentrates" },
  "2603": { dutyRate: 0, vatRate: 0, nhilRate: 0, getfundRate: 0, description: "Copper ores and concentrates" },
  
  // Default rates
  "default": { dutyRate: 10, vatRate: 12.5, nhilRate: 2.5, getfundRate: 2.5, description: "General goods" },
}

/**
 * Currency conversion rates (simplified - in production, use real-time rates)
 */
const CURRENCY_RATES: Record<string, number> = {
  GHS: 1,
  USD: 12.5,
  EUR: 13.5,
  GBP: 15.8,
  CNY: 1.75,
}

/**
 * Automated Duty Calculator
 */
export class DutyCalculator {
  /**
   * Calculate duties and taxes for a customs declaration
   */
  static calculate(input: DutyCalculationInput): DutyCalculationResult {
    // Convert value to GHS
    const valueInGHS = this.convertToGHS(input.totalValue, input.currency)
    
    // Get HS code prefix (first 4 digits)
    const hsCodePrefix = input.hsCode.split(".")[0].substring(0, 4)
    const rates = HS_CODE_RATES[hsCodePrefix] || HS_CODE_RATES["default"]
    
    const breakdown: DutyCalculationResult["breakdown"] = []
    
    // Calculate duty (on CIF value)
    const dutyAmount = (valueInGHS * rates.dutyRate) / 100
    if (dutyAmount > 0) {
      breakdown.push({
        item: `Import Duty (${rates.dutyRate}%)`,
        rate: rates.dutyRate,
        base: valueInGHS,
        amount: dutyAmount,
      })
    }
    
    // Calculate VAT (on CIF + Duty)
    const vatBase = valueInGHS + dutyAmount
    const vatAmount = (vatBase * rates.vatRate) / 100
    if (vatAmount > 0) {
      breakdown.push({
        item: `VAT (${rates.vatRate}%)`,
        rate: rates.vatRate,
        base: vatBase,
        amount: vatAmount,
      })
    }
    
    // Calculate NHIL (on CIF + Duty)
    const nhilAmount = (vatBase * rates.nhilRate) / 100
    if (nhilAmount > 0) {
      breakdown.push({
        item: `NHIL (${rates.nhilRate}%)`,
        rate: rates.nhilRate,
        base: vatBase,
        amount: nhilAmount,
      })
    }
    
    // Calculate GETFund (on CIF + Duty)
    const getfundAmount = (vatBase * rates.getfundRate) / 100
    if (getfundAmount > 0) {
      breakdown.push({
        item: `GETFund Levy (${rates.getfundRate}%)`,
        rate: rates.getfundRate,
        base: vatBase,
        amount: getfundAmount,
      })
    }
    
    // Total tax amount (VAT + NHIL + GETFund)
    const taxAmount = vatAmount + nhilAmount + getfundAmount
    
    // Total amount (Duty + Taxes)
    const totalAmount = dutyAmount + taxAmount
    
    return {
      dutyAmount: Math.round(dutyAmount * 100) / 100,
      taxAmount: Math.round(taxAmount * 100) / 100,
      vatAmount: Math.round(vatAmount * 100) / 100,
      nhilAmount: Math.round(nhilAmount * 100) / 100,
      getfundAmount: Math.round(getfundAmount * 100) / 100,
      totalAmount: Math.round(totalAmount * 100) / 100,
      breakdown,
      currency: "GHS",
    }
  }
  
  /**
   * Convert currency to GHS
   */
  private static convertToGHS(amount: number, currency: string): number {
    const rate = CURRENCY_RATES[currency.toUpperCase()] || 1
    return amount * rate
  }
  
  /**
   * Get duty rate for HS code
   */
  static getDutyRate(hsCode: string): number {
    const hsCodePrefix = hsCode.split(".")[0].substring(0, 4)
    const rates = HS_CODE_RATES[hsCodePrefix] || HS_CODE_RATES["default"]
    return rates.dutyRate
  }
  
  /**
   * Get all applicable rates for HS code
   */
  static getRates(hsCode: string) {
    const hsCodePrefix = hsCode.split(".")[0].substring(0, 4)
    return HS_CODE_RATES[hsCodePrefix] || HS_CODE_RATES["default"]
  }
}

