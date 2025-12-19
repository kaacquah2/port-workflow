/**
 * Equipment Tracking System
 * Tracks port equipment (cranes, forklifts, trucks, etc.)
 */

export type EquipmentType = 
  | "gantry_crane"
  | "rubber_tired_gantry"
  | "reach_stacker"
  | "forklift"
  | "truck"
  | "tractor"
  | "spreader"
  | "other"

export type EquipmentStatus = 
  | "available"
  | "in_use"
  | "maintenance"
  | "reserved"
  | "out_of_service"

export interface Equipment {
  id: string
  equipmentNumber: string
  name: string
  type: EquipmentType
  status: EquipmentStatus
  location?: string
  operator?: string
  currentTask?: string
  lastMaintenance?: string
  nextMaintenance?: string
  utilization: number // Percentage
  totalHours: number
  createdAt: string
  updatedAt: string
}

export interface EquipmentMaintenance {
  id: string
  equipmentId: string
  type: "scheduled" | "repair" | "inspection"
  scheduledDate: string
  completedDate?: string
  technician?: string
  description: string
  cost?: number
  status: "scheduled" | "in_progress" | "completed" | "cancelled"
  notes?: string
}

/**
 * Equipment Tracker
 */
export class EquipmentTracker {
  /**
   * Create equipment record
   */
  static createEquipment(data: {
    equipmentNumber: string
    name: string
    type: EquipmentType
    location?: string
  }): Equipment {
    return {
      id: `EQ${Date.now()}`,
      equipmentNumber: data.equipmentNumber,
      name: data.name,
      type: data.type,
      status: "available",
      location: data.location,
      utilization: 0,
      totalHours: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
  }
  
  /**
   * Update equipment status
   */
  static updateStatus(
    equipment: Equipment,
    status: EquipmentStatus,
    location?: string,
    operator?: string,
    currentTask?: string
  ): Equipment {
    return {
      ...equipment,
      status,
      location,
      operator,
      currentTask,
      updatedAt: new Date().toISOString(),
    }
  }
  
  /**
   * Calculate equipment utilization
   */
  static calculateUtilization(equipment: Equipment, totalHours: number, availableHours: number): number {
    if (availableHours === 0) return 0
    const utilization = (totalHours / availableHours) * 100
    return Math.min(100, Math.max(0, Math.round(utilization * 100) / 100))
  }
  
  /**
   * Schedule maintenance
   */
  static scheduleMaintenance(data: {
    equipmentId: string
    type: EquipmentMaintenance["type"]
    scheduledDate: string
    description: string
    technician?: string
    notes?: string
  }): EquipmentMaintenance {
    return {
      id: `MAINT${Date.now()}`,
      equipmentId: data.equipmentId,
      type: data.type,
      scheduledDate: data.scheduledDate,
      description: data.description,
      technician: data.technician,
      status: "scheduled",
      notes: data.notes,
    }
  }
  
  /**
   * Get equipment statistics
   */
  static getEquipmentStats(equipmentList: Equipment[]) {
    const total = equipmentList.length
    const available = equipmentList.filter((e) => e.status === "available").length
    const inUse = equipmentList.filter((e) => e.status === "in_use").length
    const maintenance = equipmentList.filter((e) => e.status === "maintenance").length
    const outOfService = equipmentList.filter((e) => e.status === "out_of_service").length
    
    const avgUtilization = equipmentList.length > 0
      ? equipmentList.reduce((sum, e) => sum + e.utilization, 0) / equipmentList.length
      : 0
    
    return {
      total,
      available,
      inUse,
      maintenance,
      outOfService,
      availabilityRate: total > 0 ? (available / total) * 100 : 0,
      avgUtilization: Math.round(avgUtilization * 100) / 100,
    }
  }
}

