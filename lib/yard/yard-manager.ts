/**
 * Container Yard Management System
 * Manages container storage locations, yard slots, and inventory
 */

export type YardSlotStatus = "available" | "occupied" | "reserved" | "maintenance"

export interface YardSlot {
  id: string
  slotNumber: string
  zone: string // e.g., "A", "B", "C"
  row: number
  tier: number // Stacking tier
  status: YardSlotStatus
  containerId?: string
  containerNumber?: string
  reservedUntil?: string
  notes?: string
}

export interface YardZone {
  id: string
  name: string
  type: "import" | "export" | "empty" | "reefer" | "hazardous"
  capacity: number
  occupied: number
  utilization: number // Percentage
}

export interface YardOperation {
  id: string
  type: "store" | "retrieve" | "move" | "inspect"
  containerId: string
  containerNumber: string
  fromSlot?: string
  toSlot?: string
  operator: string
  timestamp: string
  status: "pending" | "in_progress" | "completed" | "failed"
  equipment?: string // Equipment used (crane, forklift, etc.)
  notes?: string
}

/**
 * Container Yard Manager
 */
export class YardManager {
  /**
   * Find available slot for container
   */
  static findAvailableSlot(
    slots: YardSlot[],
    containerType: string,
    zoneType?: "import" | "export" | "empty" | "reefer" | "hazardous"
  ): YardSlot | null {
    const availableSlots = slots.filter(
      (slot) => slot.status === "available" && (!zoneType || slot.zone === zoneType)
    )
    
    if (availableSlots.length === 0) return null
    
    // Prefer ground level slots (tier 0)
    const groundSlots = availableSlots.filter((slot) => slot.tier === 0)
    if (groundSlots.length > 0) {
      return groundSlots[0]
    }
    
    // Otherwise return first available
    return availableSlots[0]
  }
  
  /**
   * Allocate slot to container
   */
  static allocateSlot(
    slot: YardSlot,
    containerId: string,
    containerNumber: string
  ): YardSlot {
    return {
      ...slot,
      status: "occupied",
      containerId,
      containerNumber,
    }
  }
  
  /**
   * Release slot
   */
  static releaseSlot(slot: YardSlot): YardSlot {
    return {
      ...slot,
      status: "available",
      containerId: undefined,
      containerNumber: undefined,
    }
  }
  
  /**
   * Calculate yard utilization
   */
  static calculateUtilization(slots: YardSlot[]): {
    total: number
    occupied: number
    available: number
    reserved: number
    utilization: number
  } {
    const total = slots.length
    const occupied = slots.filter((s) => s.status === "occupied").length
    const available = slots.filter((s) => s.status === "available").length
    const reserved = slots.filter((s) => s.status === "reserved").length
    const utilization = total > 0 ? (occupied / total) * 100 : 0
    
    return {
      total,
      occupied,
      available,
      reserved,
      utilization: Math.round(utilization * 100) / 100,
    }
  }
  
  /**
   * Get zone statistics
   */
  static getZoneStats(slots: YardSlot[], zoneName: string): YardZone {
    const zoneSlots = slots.filter((s) => s.zone === zoneName)
    const stats = this.calculateUtilization(zoneSlots)
    
    return {
      id: zoneName,
      name: `Zone ${zoneName}`,
      type: this.determineZoneType(zoneName),
      capacity: stats.total,
      occupied: stats.occupied,
      utilization: stats.utilization,
    }
  }
  
  /**
   * Determine zone type from name
   */
  private static determineZoneType(zoneName: string): YardZone["type"] {
    const upper = zoneName.toUpperCase()
    if (upper.includes("IMPORT") || upper.includes("IMP")) return "import"
    if (upper.includes("EXPORT") || upper.includes("EXP")) return "export"
    if (upper.includes("EMPTY")) return "empty"
    if (upper.includes("REEFER") || upper.includes("RF")) return "reefer"
    if (upper.includes("HAZ") || upper.includes("DANGER")) return "hazardous"
    return "import" // Default
  }
  
  /**
   * Create yard operation
   */
  static createOperation(data: {
    type: YardOperation["type"]
    containerId: string
    containerNumber: string
    fromSlot?: string
    toSlot?: string
    operator: string
    equipment?: string
    notes?: string
  }): YardOperation {
    return {
      id: `YOP${Date.now()}`,
      type: data.type,
      containerId: data.containerId,
      containerNumber: data.containerNumber,
      fromSlot: data.fromSlot,
      toSlot: data.toSlot,
      operator: data.operator,
      timestamp: new Date().toISOString(),
      status: "pending",
      equipment: data.equipment,
      notes: data.notes,
    }
  }
}

