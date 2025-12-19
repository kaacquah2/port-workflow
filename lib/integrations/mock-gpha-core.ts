/**
 * Mock GPHA Core Systems Service
 * Simulates GPHA internal systems (Berth, Yard, Gate, Port Charges)
 * For development/testing - can be replaced with real GPHA APIs when available
 */

export interface BerthAssignment {
  berthNumber: string
  berthName: string
  vesselId: string
  vesselName: string
  assignedAt: string
  expectedArrival: string
  expectedDeparture: string
  status: "reserved" | "occupied" | "available"
  capacity: number
  currentUtilization: number
}

export interface YardSlot {
  slotNumber: string
  zone: string
  containerId?: string
  containerNumber?: string
  status: "available" | "occupied" | "reserved"
  reservedUntil?: string
}

export interface PortCharge {
  chargeType: "berth" | "pilotage" | "wharfage" | "storage" | "handling"
  amount: number
  currency: string
  calculation: {
    baseRate: number
    quantity: number
    multiplier: number
    adjustments: Array<{ type: string; amount: number }>
  }
  invoiceNumber?: string
  status: "pending" | "calculated" | "invoiced" | "paid"
}

export interface PilotService {
  pilotId: string
  pilotName: string
  vesselId: string
  vesselName: string
  serviceType: "arrival" | "departure" | "shifting"
  scheduledTime: string
  status: "scheduled" | "in_progress" | "completed" | "cancelled"
  completedAt?: string
}

export class MockGPHACoreService {
  private static berths: Map<string, BerthAssignment> = new Map()
  private static yardSlots: Map<string, YardSlot> = new Map()
  private static portCharges: Map<string, PortCharge> = new Map()
  private static pilotServices: Map<string, PilotService> = new Map()
  private static processingDelay = 1000

  /**
   * Assign berth to vessel
   */
  static async assignBerth(
    vesselId: string,
    vesselName: string,
    expectedArrival: string,
    expectedDeparture: string
  ): Promise<BerthAssignment> {
    await this.delay(this.processingDelay)

    // Find available berth
    const availableBerths = Array.from(this.berths.values()).filter(b => b.status === "available")
    
    let berth: BerthAssignment

    if (availableBerths.length > 0) {
      berth = availableBerths[0]
    } else {
      // Create new berth assignment
      const berthNumber = `B${Math.floor(1 + Math.random() * 20)}`
      berth = {
        berthNumber,
        berthName: `Berth ${berthNumber}`,
        vesselId: "",
        vesselName: "",
        assignedAt: "",
        expectedArrival: "",
        expectedDeparture: "",
        status: "available",
        capacity: 1,
        currentUtilization: 0,
      }
    }

    // Assign vessel
    berth.vesselId = vesselId
    berth.vesselName = vesselName
    berth.assignedAt = new Date().toISOString()
    berth.expectedArrival = expectedArrival
    berth.expectedDeparture = expectedDeparture
    berth.status = "reserved"
    berth.currentUtilization = 1

    this.berths.set(berth.berthNumber, berth)

    return berth
  }

  /**
   * Get berth status
   */
  static async getBerthStatus(berthNumber: string): Promise<BerthAssignment | null> {
    await this.delay(500)
    return this.berths.get(berthNumber) || null
  }

  /**
   * Get all berths
   */
  static async getAllBerths(): Promise<BerthAssignment[]> {
    await this.delay(500)
    return Array.from(this.berths.values())
  }

  /**
   * Allocate yard slot
   */
  static async allocateYardSlot(
    containerId: string,
    containerNumber: string,
    zone?: string
  ): Promise<YardSlot> {
    await this.delay(this.processingDelay)

    // Find available slot
    const availableSlots = Array.from(this.yardSlots.values()).filter(s => s.status === "available")
    
    let slot: YardSlot

    if (availableSlots.length > 0) {
      slot = availableSlots[0]
    } else {
      // Create new slot
      const slotNumber = `SLOT-${Math.floor(1000 + Math.random() * 9000)}`
      slot = {
        slotNumber,
        zone: zone || ["A", "B", "C", "D"][Math.floor(Math.random() * 4)],
        status: "available",
      }
    }

    slot.containerId = containerId
    slot.containerNumber = containerNumber
    slot.status = "occupied"

    this.yardSlots.set(slot.slotNumber, slot)

    return slot
  }

  /**
   * Get yard slot
   */
  static async getYardSlot(slotNumber: string): Promise<YardSlot | null> {
    await this.delay(500)
    return this.yardSlots.get(slotNumber) || null
  }

  /**
   * Calculate port charges
   */
  static async calculatePortCharges(
    vesselId: string,
    chargeTypes: PortCharge["chargeType"][],
    data: {
      vesselLength?: number
      vesselTonnage?: number
      containers?: number
      daysInPort?: number
      storageDays?: number
    }
  ): Promise<PortCharge[]> {
    await this.delay(this.processingDelay)

    const charges: PortCharge[] = []

    for (const chargeType of chargeTypes) {
      let amount = 0
      let baseRate = 0
      let quantity = 0

      switch (chargeType) {
        case "berth":
          baseRate = 500 // GH₵ per day
          quantity = data.daysInPort || 1
          amount = baseRate * quantity
          break
        case "pilotage":
          baseRate = 2000 // GH₵ per service
          quantity = 1
          amount = baseRate
          break
        case "wharfage":
          baseRate = 50 // GH₵ per ton
          quantity = data.vesselTonnage || 10000
          amount = baseRate * quantity
          break
        case "storage":
          baseRate = 100 // GH₵ per container per day
          quantity = (data.containers || 0) * (data.storageDays || 1)
          amount = baseRate * quantity
          break
        case "handling":
          baseRate = 200 // GH₵ per container
          quantity = data.containers || 0
          amount = baseRate * quantity
          break
      }

      const charge: PortCharge = {
        chargeType,
        amount: Math.round(amount * 100) / 100,
        currency: "GHS",
        calculation: {
          baseRate,
          quantity,
          multiplier: 1,
          adjustments: [],
        },
        status: "calculated",
      }

      charges.push(charge)
      this.portCharges.set(`${vesselId}-${chargeType}`, charge)
    }

    return charges
  }

  /**
   * Schedule pilot service
   */
  static async schedulePilotService(
    vesselId: string,
    vesselName: string,
    serviceType: PilotService["serviceType"],
    scheduledTime: string
  ): Promise<PilotService> {
    await this.delay(this.processingDelay)

    const pilotId = `PILOT-${Math.floor(100 + Math.random() * 900)}`
    const pilotName = `Pilot ${["A", "B", "C", "D", "E"][Math.floor(Math.random() * 5)]}. ${["Mensah", "Asante", "Osei", "Appiah", "Boateng"][Math.floor(Math.random() * 5)]}`

    const service: PilotService = {
      pilotId,
      pilotName,
      vesselId,
      vesselName,
      serviceType,
      scheduledTime,
      status: "scheduled",
    }

    this.pilotServices.set(`${vesselId}-${serviceType}`, service)

    return service
  }

  /**
   * Get pilot service status
   */
  static async getPilotServiceStatus(
    vesselId: string,
    serviceType: PilotService["serviceType"]
  ): Promise<PilotService | null> {
    await this.delay(500)
    return this.pilotServices.get(`${vesselId}-${serviceType}`) || null
  }

  /**
   * Delay simulation
   */
  private static delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  /**
   * Initialize mock data
   */
  static initializeMockData(): void {
    // Create some initial berths
    for (let i = 1; i <= 10; i++) {
      const berth: BerthAssignment = {
        berthNumber: `B${i}`,
        berthName: `Berth ${i}`,
        vesselId: "",
        vesselName: "",
        assignedAt: "",
        expectedArrival: "",
        expectedDeparture: "",
        status: Math.random() > 0.5 ? "available" : "occupied",
        capacity: 1,
        currentUtilization: Math.random() > 0.5 ? 1 : 0,
      }
      this.berths.set(berth.berthNumber, berth)
    }

    // Create some initial yard slots
    for (let i = 0; i < 50; i++) {
      const slot: YardSlot = {
        slotNumber: `SLOT-${1000 + i}`,
        zone: ["A", "B", "C", "D"][Math.floor(Math.random() * 4)],
        status: Math.random() > 0.6 ? "available" : "occupied",
      }
      this.yardSlots.set(slot.slotNumber, slot)
    }
  }

  /**
   * Reset mock data
   */
  static reset(): void {
    this.berths.clear()
    this.yardSlots.clear()
    this.portCharges.clear()
    this.pilotServices.clear()
    this.initializeMockData()
  }
}

// Initialize on module load
MockGPHACoreService.initializeMockData()

