// Type definitions for the Port Workflow Management System
// These types are shared across the application

export type OrganizationType = "PORT" | "IMPORTER" | "EXPORTER" | "BANK" | "INSURANCE" | "SHIPPING" | "CUSTOMS"

export type UserRole =
  | "PORT_OFFICER"
  | "PORT_MANAGER"
  | "PORT_EXEC"
  | "IMPORT_AGENT"
  | "EXPORT_AGENT"
  | "BANK_AGENT"
  | "INSURANCE_AGENT"
  | "SHIPPING_AGENT"
  | "CUSTOMS_OFFICER"
  | "ADMIN"

export interface Organization {
  id: string
  name: string
  type: OrganizationType
  registrationNumber: string
  status: "active" | "suspended"
  contactEmail: string
  contactPhone: string
}

export interface User {
  id: string
  name: string
  email: string
  phone: string
  passwordHash: string
  organizationId: string
  role: UserRole
  status: "active" | "inactive" | "pending"
  createdAt: string
  lastLogin?: string
}

export interface Vessel {
  id: string
  name: string
  imoNumber: string
  flag: string
  type: string
  arrivalDate: string
  eta: string
  berthNumber?: string
  status: "pending" | "docked" | "cleared" | "departed"
}

export interface Cargo {
  id: string
  vesselId: string
  description: string
  type: "import" | "export"
  weight: number
  containerCount: number
  shipper: string
  consignee: string
  status: "pending_inspection" | "inspected" | "cleared" | "released"
  insuranceVerified: boolean
  bankGuaranteeVerified: boolean
  customsCleared: boolean
  createdAt?: string
}

export interface Approval {
  id: string
  type: "vessel" | "cargo" | "financial" | "clearance"
  referenceId: string
  requestedBy: string
  requestedAt: string
  approvedBy?: string
  approvedAt?: string
  status: "pending" | "approved" | "rejected" | "escalated"
  level: number
  nextApprover?: UserRole
  comments?: string
  amount?: number
}

export interface Document {
  id: string
  name: string
  type: string
  referenceId: string
  referenceType: "vessel" | "cargo" | "approval"
  uploadedBy: string
  uploadedAt: string
  verified: boolean
  url: string
}

export interface Notification {
  id: string
  userId: string
  title: string
  message: string
  type: "info" | "warning" | "urgent"
  read: boolean
  createdAt: string
  actionUrl?: string
}

export interface CustomsEntry {
  id: string
  cargoId: string
  declarationType: "import" | "export"
  hsCode: string
  declarationNumber: string
  declarationDate: string
  totalValue: number
  currency: string
  dutyAmount: number
  taxAmount: number
  status: "submitted" | "under_review" | "approved" | "rejected" | "cleared"
  riskLevel: "low" | "medium" | "high"
  inspectionRequired: boolean
  customsOfficer?: string
  clearanceDate?: string
}

export interface Workflow {
  id: string
  type: "vessel_clearance" | "cargo_inspection" | "customs_clearance" | "payment_processing"
  entityId: string
  triggeredBy: string
  status: "pending" | "running" | "completed" | "failed"
  steps: WorkflowStep[]
  createdAt: string
  completedAt?: string
}

export interface WorkflowStep {
  id: string
  name: string
  status: "pending" | "in_progress" | "completed" | "failed" | "skipped"
  assignedTo?: UserRole
  completedBy?: string
  startedAt?: string
  completedAt?: string
  automatedAction?: boolean
  stepOrder?: number
}

export interface AuditLog {
  id: string
  userId: string
  userName: string
  action: string
  entityType: string
  entityId: string
  details: string
  timestamp: string
  ipAddress?: string
}

export interface Analytics {
  totalVessels: number
  activeVessels: number
  totalCargo: number
  clearedCargo: number
  pendingApprovals: number
  avgClearanceTime: number
  revenue: {
    total: number
    portCharges: number
    serviceFees: number
    customsDuties: number
  }
  trends: {
    date: string
    vessels: number
    cargo: number
    clearances: number
  }[]
  // Operational KPIs
  berthUtilization?: number
  totalBerths?: number
  occupiedBerths?: number
  availableBerths?: number
  avgTurnaroundTime?: number
  throughput?: number
  onTimePerformance?: number
}

export interface Payment {
  id: string
  referenceId: string
  referenceType: "vessel" | "cargo" | "customs"
  type: "port_charges" | "storage_fees" | "inspection_fees" | "customs_duty" | "demurrage"
  amount: number
  currency: string
  paidBy: string
  paymentMethod: "bank_transfer" | "mobile_money" | "cash" | "cheque"
  transactionId: string
  status: "pending_verification" | "verified" | "rejected"
  paidAt: string
  verifiedAt?: string
  verifiedBy?: string
}

export interface Invoice {
  id: string
  invoiceNumber: string
  referenceId: string
  referenceType: "vessel" | "cargo" | "berth" | "customs" | "service"
  issuedTo: string
  issuedToName: string
  issuedDate: string
  dueDate: string
  status: "draft" | "sent" | "paid" | "overdue" | "cancelled"
  items: Array<{
    description: string
    quantity: number
    unitPrice: number
    amount: number
    taxRate?: number
    taxAmount?: number
  }>
  subtotal: number
  tax: number
  total: number
  currency: string
  paymentTerms: string
  notes?: string
  paidAt?: string
  paidBy?: string
}

export interface Berth {
  id: string
  number: string
  name?: string
  type: "container" | "bulk" | "general" | "tanker" | "roro"
  length: number
  depth: number
  status: "available" | "occupied" | "maintenance" | "reserved"
  vesselId?: string
  assignedAt?: string
  releasedAt?: string
  capacity: number
}

export interface Container {
  id: string
  containerNumber: string
  type: "20ft" | "40ft" | "45ft" | "reefer" | "tank" | "flat_rack"
  status: "in_transit" | "at_port" | "at_yard" | "at_gate" | "loaded" | "unloaded" | "inspected" | "cleared" | "delivered" | "empty_returned"
  location: "vessel" | "quay" | "yard" | "gate" | "customs" | "warehouse" | "in_transit"
  currentLocation?: string
  vesselId?: string
  cargoId?: string
  weight?: number
  sealNumber?: string
  shipper?: string
  consignee?: string
  destination?: string
  movementHistory: Array<{
    id: string
    timestamp: string
    from: string
    to: string
    fromLocation?: string
    toLocation?: string
    status: string
    operator?: string
    notes?: string
  }>
  createdAt: string
  updatedAt: string
}

export interface YardSlot {
  id: string
  slotNumber: string
  zone: string
  row: number
  tier: number
  status: "available" | "occupied" | "reserved" | "maintenance"
  containerId?: string
  containerNumber?: string
  reservedUntil?: string
  notes?: string
}

export interface GateTransaction {
  id: string
  gateNumber: string
  gateType: "main" | "cargo" | "personnel" | "emergency"
  direction: "entry" | "exit"
  timestamp: string
  vehicleNumber?: string
  vehicleType?: "truck" | "container_truck" | "car" | "bus" | "motorcycle" | "other"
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
  documents?: string[]
}

export interface Equipment {
  id: string
  equipmentNumber: string
  name: string
  type: "gantry_crane" | "rubber_tired_gantry" | "reach_stacker" | "forklift" | "truck" | "tractor" | "spreader" | "other"
  status: "available" | "in_use" | "maintenance" | "reserved" | "out_of_service"
  location?: string
  operator?: string
  currentTask?: string
  lastMaintenance?: string
  nextMaintenance?: string
  utilization: number
  totalHours: number
  createdAt: string
  updatedAt: string
}

export interface Schedule {
  id: string
  vesselId: string
  vesselName: string
  type: "arrival" | "departure"
  scheduledDate: string
  actualDate?: string
  berthId?: string
  berthNumber?: string
  status: "scheduled" | "in_transit" | "arrived" | "departed" | "delayed" | "cancelled"
  createdBy: string
  createdAt: string
  notes?: string
}








