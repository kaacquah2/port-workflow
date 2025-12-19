/**
 * Gate Operations Module
 * Manages port gate entry/exit, vehicle tracking, and gate passes
 */

export type GateType = "main" | "cargo" | "personnel" | "emergency"
export type GateDirection = "entry" | "exit"
export type VehicleType = "truck" | "container_truck" | "car" | "bus" | "motorcycle" | "other"

export interface GateTransaction {
  id: string
  gateNumber: string
  gateType: GateType
  direction: GateDirection
  timestamp: string
  vehicleNumber?: string
  vehicleType?: VehicleType
  driverName?: string
  driverId?: string
  company?: string
  containerNumbers?: string[]
  cargoReference?: string
  purpose: "delivery" | "pickup" | "inspection" | "maintenance" | "other"
  authorized: boolean
  authorizedBy?: string
  gateOfficer: string
  notes?: string
  documents?: string[] // Document IDs
}

export interface GatePass {
  id: string
  passNumber: string
  type: "temporary" | "permanent" | "visitor"
  issuedTo: string
  issuedToName: string
  validFrom: string
  validUntil: string
  gateAccess: GateType[]
  vehicleNumber?: string
  purpose: string
  status: "active" | "expired" | "revoked"
  issuedBy: string
  issuedAt: string
}

/**
 * Gate Operations Manager
 */
export class GateOperations {
  /**
   * Process gate entry/exit
   */
  static processTransaction(data: {
    gateNumber: string
    gateType: GateType
    direction: GateDirection
    vehicleNumber?: string
    vehicleType?: VehicleType
    driverName?: string
    driverId?: string
    company?: string
    containerNumbers?: string[]
    cargoReference?: string
    purpose: GateTransaction["purpose"]
    gateOfficer: string
    notes?: string
  }): GateTransaction {
    // Check authorization (simplified - in production, check against database)
    const authorized = this.checkAuthorization(data)
    
    return {
      id: `GATE${Date.now()}`,
      gateNumber: data.gateNumber,
      gateType: data.gateType,
      direction: data.direction,
      timestamp: new Date().toISOString(),
      vehicleNumber: data.vehicleNumber,
      vehicleType: data.vehicleType,
      driverName: data.driverName,
      driverId: data.driverId,
      company: data.company,
      containerNumbers: data.containerNumbers,
      cargoReference: data.cargoReference,
      purpose: data.purpose,
      authorized,
      gateOfficer: data.gateOfficer,
      notes: data.notes,
    }
  }
  
  /**
   * Check if transaction is authorized
   */
  private static checkAuthorization(data: {
    vehicleNumber?: string
    driverId?: string
    cargoReference?: string
    containerNumbers?: string[]
  }): boolean {
    // Simplified authorization check
    // In production, verify against:
    // - Active gate passes
    // - Cargo clearance status
    // - Container release status
    // - Driver credentials
    
    if (data.cargoReference) {
      // Check if cargo is cleared
      return true // Simplified
    }
    
    if (data.containerNumbers && data.containerNumbers.length > 0) {
      // Check if containers are released
      return true // Simplified
    }
    
    return true // Default to authorized for now
  }
  
  /**
   * Create gate pass
   */
  static createGatePass(data: {
    type: GatePass["type"]
    issuedTo: string
    issuedToName: string
    validFrom: string
    validUntil: string
    gateAccess: GateType[]
    vehicleNumber?: string
    purpose: string
    issuedBy: string
  }): GatePass {
    return {
      id: `GP${Date.now()}`,
      passNumber: `GP-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`,
      type: data.type,
      issuedTo: data.issuedTo,
      issuedToName: data.issuedToName,
      validFrom: data.validFrom,
      validUntil: data.validUntil,
      gateAccess: data.gateAccess,
      vehicleNumber: data.vehicleNumber,
      purpose: data.purpose,
      status: "active",
      issuedBy: data.issuedBy,
      issuedAt: new Date().toISOString(),
    }
  }
  
  /**
   * Get gate statistics
   */
  static getGateStats(transactions: GateTransaction[], timeRange: "today" | "week" | "month" = "today") {
    const now = new Date()
    let startDate: Date
    
    switch (timeRange) {
      case "today":
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
        break
      case "week":
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        break
      case "month":
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
        break
    }
    
    const filtered = transactions.filter((t) => new Date(t.timestamp) >= startDate)
    
    const entries = filtered.filter((t) => t.direction === "entry").length
    const exits = filtered.filter((t) => t.direction === "exit").length
    const authorized = filtered.filter((t) => t.authorized).length
    const unauthorized = filtered.filter((t) => !t.authorized).length
    
    return {
      total: filtered.length,
      entries,
      exits,
      authorized,
      unauthorized,
      authorizationRate: filtered.length > 0 ? (authorized / filtered.length) * 100 : 0,
    }
  }
}

