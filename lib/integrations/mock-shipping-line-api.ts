/**
 * Mock Shipping Line API Service
 * Simulates shipping line APIs (Maersk, MSC, CMA CGM) for development/testing
 * Provides vessel schedules, manifests, and container tracking
 * Can be replaced with real shipping line APIs when access is granted
 */

export interface VesselSchedule {
  vesselName: string
  voyageNumber: string
  shippingLine: "Maersk" | "MSC" | "CMA_CGM" | "COSCO" | "Evergreen"
  originPort: string
  destinationPort: string
  eta: string
  etd: string
  status: "scheduled" | "in_transit" | "arrived" | "departed"
  containers: number
  teu: number
}

export interface Manifest {
  manifestNumber: string
  vesselName: string
  voyageNumber: string
  shippingLine: string
  portOfLoading: string
  portOfDischarge: string
  containers: Array<{
    containerNumber: string
    type: string
    size: string
    sealNumber: string
    shipper: string
    consignee: string
    cargoDescription: string
    weight: number
  }>
  totalContainers: number
  totalWeight: number
}

export interface ContainerTracking {
  containerNumber: string
  shippingLine: string
  currentLocation: string
  status: "in_transit" | "at_port" | "at_yard" | "delivered" | "empty_returned"
  lastUpdate: string
  events: Array<{
    timestamp: string
    location: string
    status: string
    description: string
  }>
}

export class MockShippingLineAPIService {
  private static schedules: Map<string, VesselSchedule> = new Map()
  private static manifests: Map<string, Manifest> = new Map()
  private static containerTracking: Map<string, ContainerTracking> = new Map()
  private static processingDelay = 1000

  /**
   * Get vessel schedule
   */
  static async getVesselSchedule(
    port: string,
    shippingLine?: string,
    dateRange?: { start: string; end: string }
  ): Promise<VesselSchedule[]> {
    await this.delay(this.processingDelay)

    // Generate mock schedules if none exist
    if (this.schedules.size === 0) {
      this.generateMockSchedules()
    }

    let schedules = Array.from(this.schedules.values())

    // Filter by port
    if (port) {
      schedules = schedules.filter(
        s => s.originPort === port || s.destinationPort === port
      )
    }

    // Filter by shipping line
    if (shippingLine) {
      schedules = schedules.filter(s => s.shippingLine === shippingLine)
    }

    // Filter by date range
    if (dateRange) {
      schedules = schedules.filter(s => {
        const eta = new Date(s.eta)
        return eta >= new Date(dateRange.start) && eta <= new Date(dateRange.end)
      })
    }

    return schedules
  }

  /**
   * Get manifest
   */
  static async getManifest(
    vesselName: string,
    voyageNumber: string,
    shippingLine: string
  ): Promise<Manifest | null> {
    await this.delay(this.processingDelay)

    const key = `${shippingLine}-${vesselName}-${voyageNumber}`

    if (!this.manifests.has(key)) {
      // Generate mock manifest
      const manifest: Manifest = {
        manifestNumber: `MAN-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        vesselName,
        voyageNumber,
        shippingLine,
        portOfLoading: "Rotterdam",
        portOfDischarge: "Tema",
        containers: this.generateMockContainers(10 + Math.floor(Math.random() * 20)),
        totalContainers: 0,
        totalWeight: 0,
      }

      manifest.totalContainers = manifest.containers.length
      manifest.totalWeight = manifest.containers.reduce((sum, c) => sum + c.weight, 0)

      this.manifests.set(key, manifest)
    }

    return this.manifests.get(key) || null
  }

  /**
   * Track container
   */
  static async trackContainer(containerNumber: string): Promise<ContainerTracking | null> {
    await this.delay(this.processingDelay)

    if (!this.containerTracking.has(containerNumber)) {
      // Generate mock tracking
      const tracking: ContainerTracking = {
        containerNumber,
        shippingLine: ["Maersk", "MSC", "CMA_CGM"][Math.floor(Math.random() * 3)],
        currentLocation: "Tema Port",
        status: "at_port",
        lastUpdate: new Date().toISOString(),
        events: this.generateMockEvents(),
      }

      this.containerTracking.set(containerNumber, tracking)
    }

    return this.containerTracking.get(containerNumber) || null
  }

  /**
   * Get ETA for vessel
   */
  static async getVesselETA(vesselName: string, voyageNumber: string): Promise<string | null> {
    await this.delay(500)

    const schedule = Array.from(this.schedules.values()).find(
      s => s.vesselName === vesselName && s.voyageNumber === voyageNumber
    )

    return schedule?.eta || null
  }

  /**
   * Generate mock schedules
   */
  private static generateMockSchedules(): void {
    const shippingLines: Array<"Maersk" | "MSC" | "CMA_CGM" | "COSCO" | "Evergreen"> = 
      ["Maersk", "MSC", "CMA_CGM", "COSCO", "Evergreen"]
    
    const ports = ["Tema", "Takoradi", "Rotterdam", "Shanghai", "Singapore", "Dubai"]

    for (let i = 0; i < 20; i++) {
      const vesselName = `MV ${["Atlantic", "Pacific", "Indian", "Arctic", "Mediterranean"][Math.floor(Math.random() * 5)]} ${["Star", "Glory", "Pride", "Hope", "Victory"][Math.floor(Math.random() * 5)]}`
      const voyageNumber = `V${Math.floor(1000 + Math.random() * 9000)}`
      const shippingLine = shippingLines[Math.floor(Math.random() * shippingLines.length)]
      const originPort = ports[Math.floor(Math.random() * ports.length)]
      const destinationPort = ports.filter(p => p !== originPort)[Math.floor(Math.random() * (ports.length - 1))]

      const schedule: VesselSchedule = {
        vesselName,
        voyageNumber,
        shippingLine,
        originPort,
        destinationPort,
        eta: new Date(Date.now() + Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
        etd: new Date(Date.now() - Math.random() * 10 * 24 * 60 * 60 * 1000).toISOString(),
        status: ["scheduled", "in_transit", "arrived"][Math.floor(Math.random() * 3)] as any,
        containers: Math.floor(100 + Math.random() * 500),
        teu: Math.floor(200 + Math.random() * 1000),
      }

      this.schedules.set(`${shippingLine}-${vesselName}-${voyageNumber}`, schedule)
    }
  }

  /**
   * Generate mock containers
   */
  private static generateMockContainers(count: number): Manifest["containers"] {
    const containers: Manifest["containers"] = []

    for (let i = 0; i < count; i++) {
      containers.push({
        containerNumber: `${["MSKU", "MSCU", "CMAU"][Math.floor(Math.random() * 3)]}${Math.floor(1000000 + Math.random() * 9000000)}`,
        type: ["20ft", "40ft", "45ft"][Math.floor(Math.random() * 3)],
        size: ["Standard", "High Cube", "Reefer"][Math.floor(Math.random() * 3)],
        sealNumber: `SEAL-${Math.floor(100000 + Math.random() * 900000)}`,
        shipper: `Shipper ${i + 1}`,
        consignee: `Consignee ${i + 1}`,
        cargoDescription: ["Electronics", "Textiles", "Food", "Machinery", "Chemicals"][Math.floor(Math.random() * 5)],
        weight: Math.floor(5000 + Math.random() * 25000),
      })
    }

    return containers
  }

  /**
   * Generate mock tracking events
   */
  private static generateMockEvents(): ContainerTracking["events"] {
    const events: ContainerTracking["events"] = []
    const locations = ["Origin Port", "In Transit", "Tema Port", "At Yard", "Gate Out"]
    const statuses = ["Loaded", "In Transit", "Arrived", "Discharged", "Delivered"]

    for (let i = 0; i < locations.length; i++) {
      events.push({
        timestamp: new Date(Date.now() - (locations.length - i) * 24 * 60 * 60 * 1000).toISOString(),
        location: locations[i],
        status: statuses[i],
        description: `Container ${statuses[i].toLowerCase()} at ${locations[i]}`,
      })
    }

    return events
  }

  /**
   * Delay simulation
   */
  private static delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  /**
   * Reset mock data
   */
  static reset(): void {
    this.schedules.clear()
    this.manifests.clear()
    this.containerTracking.clear()
  }
}

