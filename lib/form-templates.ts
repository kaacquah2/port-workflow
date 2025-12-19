import type { FormTemplateData } from "@/lib/validations/form-schemas"

export interface FormTemplate {
  id: string
  name: string
  description?: string
  entityType: "vessel" | "cargo" | "approval" | "customs"
  fields: FormField[]
  isDefault?: boolean
}

export interface FormField {
  name: string
  label: string
  type: "text" | "number" | "date" | "select" | "textarea"
  required: boolean
  defaultValue?: any
  options?: string[]
  placeholder?: string
  validation?: {
    min?: number
    max?: number
    pattern?: string
  }
}

export const defaultTemplates: FormTemplate[] = [
  {
    id: "vessel-standard",
    name: "Standard Vessel Registration",
    description: "Standard vessel registration template",
    entityType: "vessel",
    isDefault: true,
    fields: [
      { name: "name", label: "Vessel Name", type: "text", required: true, placeholder: "MV Ocean Voyager" },
      { name: "imoNumber", label: "IMO Number", type: "text", required: true, placeholder: "9234567" },
      { name: "flag", label: "Flag", type: "text", required: true, placeholder: "Liberia" },
      {
        name: "type",
        label: "Vessel Type",
        type: "select",
        required: true,
        options: ["Container", "Bulk Carrier", "Tanker", "General Cargo", "RoRo"],
      },
      { name: "arrivalDate", label: "Arrival Date", type: "date", required: true },
      { name: "eta", label: "ETA", type: "date", required: true },
    ],
  },
  {
    id: "cargo-container",
    name: "Container Cargo",
    description: "Template for containerized cargo",
    entityType: "cargo",
    isDefault: true,
    fields: [
      { name: "vesselId", label: "Vessel", type: "select", required: true },
      { name: "description", label: "Description", type: "text", required: true },
      {
        name: "type",
        label: "Cargo Type",
        type: "select",
        required: true,
        options: ["container", "bulk", "break_bulk", "liquid", "general"],
        defaultValue: "container",
      },
      { name: "weight", label: "Weight (kg)", type: "number", required: true, validation: { min: 0 } },
      { name: "containerCount", label: "Container Count", type: "number", required: false, validation: { min: 0 } },
      { name: "shipper", label: "Shipper", type: "text", required: true },
      { name: "consignee", label: "Consignee", type: "text", required: true },
    ],
  },
  {
    id: "cargo-bulk",
    name: "Bulk Cargo",
    description: "Template for bulk cargo (no containers)",
    entityType: "cargo",
    isDefault: true,
    fields: [
      { name: "vesselId", label: "Vessel", type: "select", required: true },
      { name: "description", label: "Description", type: "text", required: true },
      {
        name: "type",
        label: "Cargo Type",
        type: "select",
        required: true,
        options: ["bulk", "liquid"],
        defaultValue: "bulk",
      },
      { name: "weight", label: "Weight (kg)", type: "number", required: true, validation: { min: 0 } },
      { name: "shipper", label: "Shipper", type: "text", required: true },
      { name: "consignee", label: "Consignee", type: "text", required: true },
    ],
  },
]

export function getTemplates(entityType?: string): FormTemplate[] {
  if (!entityType) return defaultTemplates
  return defaultTemplates.filter((t) => t.entityType === entityType)
}

export function getTemplate(id: string): FormTemplate | undefined {
  return defaultTemplates.find((t) => t.id === id)
}

export function saveCustomTemplate(template: Omit<FormTemplate, "id">): FormTemplate {
  const customTemplates = getCustomTemplates()
  const newTemplate: FormTemplate = {
    ...template,
    id: `custom-${Date.now()}`,
  }
  customTemplates.push(newTemplate)
  localStorage.setItem("form_templates", JSON.stringify(customTemplates))
  return newTemplate
}

export function getCustomTemplates(): FormTemplate[] {
  if (typeof window === "undefined") return []
  const stored = localStorage.getItem("form_templates")
  if (!stored) return []
  try {
    return JSON.parse(stored)
  } catch {
    return []
  }
}

export function deleteCustomTemplate(id: string): boolean {
  const customTemplates = getCustomTemplates()
  const filtered = customTemplates.filter((t) => t.id !== id)
  localStorage.setItem("form_templates", JSON.stringify(filtered))
  return filtered.length < customTemplates.length
}

