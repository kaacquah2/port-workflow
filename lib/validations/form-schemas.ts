import { z } from "zod"

// Vessel validation schema
export const vesselSchema = z.object({
  name: z.string().min(1, "Vessel name is required").max(200),
  imoNumber: z.string().min(7, "IMO number must be at least 7 digits").max(10),
  flag: z.string().min(1, "Flag is required"),
  type: z.enum(["Container", "Bulk Carrier", "Tanker", "General Cargo", "RoRo"]),
  arrivalDate: z.string().min(1, "Arrival date is required"),
  eta: z.string().min(1, "ETA is required"),
  organizationId: z.string().optional(),
})

// Cargo validation schema
export const cargoSchema = z.object({
  vesselId: z.string().min(1, "Vessel selection is required"),
  description: z.string().min(1, "Description is required").max(500),
  type: z.enum(["container", "bulk", "break_bulk", "liquid", "general"]),
  weight: z.number().positive("Weight must be positive"),
  containerCount: z.number().int().nonnegative().optional(),
  shipper: z.string().min(1, "Shipper is required").max(200),
  consignee: z.string().min(1, "Consignee is required").max(200),
  status: z.string().optional(),
})

// Approval validation schema
export const approvalSchema = z.object({
  type: z.enum(["vessel", "cargo", "financial", "clearance"]),
  referenceId: z.string().min(1, "Reference ID is required"),
  level: z.number().int().positive("Level must be positive"),
  nextApprover: z.string().optional(),
  amount: z.number().nonnegative().optional(),
})

// Customs validation schema
export const customsSchema = z.object({
  declarationNumber: z.string().min(1, "Declaration number is required"),
  declarationType: z.enum(["import", "export", "transit"]),
  hsCode: z.string().min(1, "HS code is required"),
  currency: z.string().length(3, "Currency must be 3 characters"),
  totalValue: z.number().positive("Total value must be positive"),
  dutyAmount: z.number().nonnegative("Duty amount must be non-negative"),
  taxAmount: z.number().nonnegative("Tax amount must be non-negative"),
  riskLevel: z.enum(["low", "medium", "high"]),
  declarationDate: z.string().min(1, "Declaration date is required"),
})

// Form template schema
export const formTemplateSchema = z.object({
  name: z.string().min(1, "Template name is required"),
  description: z.string().optional(),
  entityType: z.enum(["vessel", "cargo", "approval", "customs"]),
  fields: z.array(z.object({
    name: z.string(),
    label: z.string(),
    type: z.enum(["text", "number", "date", "select", "textarea"]),
    required: z.boolean(),
    options: z.array(z.string()).optional(),
  })),
})

export type VesselFormData = z.infer<typeof vesselSchema>
export type CargoFormData = z.infer<typeof cargoSchema>
export type ApprovalFormData = z.infer<typeof approvalSchema>
export type CustomsFormData = z.infer<typeof customsSchema>
export type FormTemplateData = z.infer<typeof formTemplateSchema>

