/**
 * Container Tracking System
 * Tracks container status, location, and movement history
 */

export type ContainerStatus = 
  | "in_transit"
  | "at_port"
  | "at_yard"
  | "at_gate"
  | "loaded"
  | "unloaded"
  | "inspected"
  | "cleared"
  | "delivered"
  | "empty_returned"

export type ContainerLocation = 
  | "vessel"
  | "quay"
  | "yard"
  | "gate"
  | "customs"
  | "warehouse"
  | "in_transit"

export interface Container {
  id: string
  containerNumber: string
  type: "20ft" | "40ft" | "45ft" | "reefer" | "tank" | "flat_rack"
  status: ContainerStatus
  location: ContainerLocation
  currentLocation?: string // Specific location (yard slot, gate number, etc.)
  vesselId?: string
  cargoId?: string
  weight?: number // in kg
  sealNumber?: string
  shipper?: string
  consignee?: string
  destination?: string
  movementHistory: ContainerMovement[]
  createdAt: string
  updatedAt: string
}

export interface ContainerMovement {
  id: string
  timestamp: string
  from: ContainerLocation
  to: ContainerLocation
  fromLocation?: string
  toLocation?: string
  status: ContainerStatus
  operator?: string
  notes?: string
}

/**
 * Container Tracker
 */
export class ContainerTracker {
  /**
   * Create container record
   */
  static createContainer(data: {
    containerNumber: string
    type: Container["type"]
    vesselId?: string
    cargoId?: string
    weight?: number
    sealNumber?: string
    shipper?: string
    consignee?: string
    destination?: string
  }): Container {
    return {
      id: `CNT${Date.now()}`,
      containerNumber: data.containerNumber,
      type: data.type,
      status: "in_transit",
      location: "vessel",
      vesselId: data.vesselId,
      cargoId: data.cargoId,
      weight: data.weight,
      sealNumber: data.sealNumber,
      shipper: data.shipper,
      consignee: data.consignee,
      destination: data.destination,
      movementHistory: [
        {
          id: `MOV${Date.now()}`,
          timestamp: new Date().toISOString(),
          from: "vessel",
          to: "vessel",
          status: "in_transit",
          notes: "Container created",
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
  }
  
  /**
   * Update container location and status
   */
  static updateContainerLocation(
    container: Container,
    newLocation: ContainerLocation,
    newStatus: ContainerStatus,
    specificLocation?: string,
    operator?: string,
    notes?: string
  ): Container {
    const movement: ContainerMovement = {
      id: `MOV${Date.now()}`,
      timestamp: new Date().toISOString(),
      from: container.location,
      to: newLocation,
      fromLocation: container.currentLocation,
      toLocation: specificLocation,
      status: newStatus,
      operator,
      notes,
    }
    
    return {
      ...container,
      location: newLocation,
      status: newStatus,
      currentLocation: specificLocation,
      movementHistory: [...container.movementHistory, movement],
      updatedAt: new Date().toISOString(),
    }
  }
  
  /**
   * Get container status summary
   */
  static getStatusSummary(container: Container) {
    return {
      currentStatus: container.status,
      currentLocation: container.location,
      specificLocation: container.currentLocation,
      lastMovement: container.movementHistory[container.movementHistory.length - 1],
      totalMovements: container.movementHistory.length,
      timeAtCurrentLocation: this.calculateTimeAtLocation(container),
    }
  }
  
  /**
   * Calculate time at current location
   */
  private static calculateTimeAtLocation(container: Container): number {
    const lastMovement = container.movementHistory[container.movementHistory.length - 1]
    if (!lastMovement) return 0
    
    const now = new Date()
    const lastMoveTime = new Date(lastMovement.timestamp)
    const diffMs = now.getTime() - lastMoveTime.getTime()
    return Math.floor(diffMs / (1000 * 60 * 60)) // Hours
  }
  
  /**
   * Validate container number (ISO 6346 standard)
   */
  static validateContainerNumber(containerNumber: string): boolean {
    // Basic validation - ISO 6346 format: 4 letters + 6 digits + 1 check digit
    const pattern = /^[A-Z]{4}[0-9]{7}$/
    return pattern.test(containerNumber)
  }
}

