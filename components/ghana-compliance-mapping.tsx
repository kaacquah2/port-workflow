"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Building2, Ship, CreditCard, FileText, Shield, AlertTriangle, CheckCircle2 } from "lucide-react"
import type { LucideIcon } from "lucide-react"

export type DashboardType = 
  | "importer" 
  | "exporter" 
  | "bank" 
  | "insurance" 
  | "shipping" 
  | "customs"

interface SystemIndicator {
  icon: LucideIcon
  name: string
  description: string
  color: string
}

interface ComplianceMappingProps {
  dashboardType: DashboardType
  description?: string
}

const systemConfigs: Record<DashboardType, {
  systems: SystemIndicator[]
  warning?: {
    type: "info" | "warning" | "error"
    message: string
  }
  description?: string
}> = {
  importer: {
    description: "System integration points for Tema & Takoradi ports",
    systems: [
      {
        icon: Building2,
        name: "ICUMS",
        description: "Customs Declaration, Duty Assessment, HS Code Validation, Clearance Status",
        color: "text-blue-600"
      },
      {
        icon: Ship,
        name: "GPHA",
        description: "Port Release, Terminal Operations, Gate Control",
        color: "text-green-600"
      },
      {
        icon: CreditCard,
        name: "Banks",
        description: "Duty & Fee Payment Confirmation → ICUMS",
        color: "text-purple-600"
      },
      {
        icon: FileText,
        name: "GCNet",
        description: "Legacy Trade Data (Read-only Reference)",
        color: "text-orange-600"
      }
    ],
    warning: {
      type: "warning",
      message: "⚠️ Important: GPHA only releases cargo after ICUMS clearance. No bypass possible."
    }
  },
  exporter: {
    description: "System integration points for export operations",
    systems: [
      {
        icon: Building2,
        name: "ICUMS",
        description: "Export Declaration, Permit Validation, Customs Approval",
        color: "text-blue-600"
      },
      {
        icon: Ship,
        name: "GPHA",
        description: "Gate-In, Terminal Operations",
        color: "text-green-600"
      },
      {
        icon: FileText,
        name: "GCNet",
        description: "Legacy Checks (Read-only)",
        color: "text-orange-600"
      },
      {
        icon: Ship,
        name: "Shipping Lines",
        description: "Shipping Booking",
        color: "text-purple-600"
      }
    ]
  },
  bank: {
    description: "BoG-regulated Commercial Banks - Payment confirmation workflow",
    systems: [
      {
        icon: CreditCard,
        name: "Bank Core System",
        description: "Duty Payment Processing",
        color: "text-green-600"
      },
      {
        icon: Building2,
        name: "Payment Confirmation",
        description: "Bank → ICUMS",
        color: "text-blue-600"
      },
      {
        icon: CheckCircle2,
        name: "Clearance Enablement",
        description: "ICUMS → GPHA",
        color: "text-purple-600"
      }
    ],
    warning: {
      type: "info",
      message: "ℹ️ Banks confirm payments to ICUMS. This unlocks customs clearance but does not approve it."
    }
  },
  insurance: {
    description: "Insurance requirements for customs clearance",
    systems: [
      {
        icon: Building2,
        name: "ICUMS",
        description: "Insurance Requirement, Policy Upload",
        color: "text-blue-600"
      },
      {
        icon: Shield,
        name: "Insurance System",
        description: "Risk Review, Policy Management",
        color: "text-purple-600"
      },
      {
        icon: CheckCircle2,
        name: "Claim Support",
        description: "Reference ICUMS / GPHA",
        color: "text-green-600"
      }
    ]
  },
  shipping: {
    description: "Shipping line operations at Tema & Takoradi ports",
    systems: [
      {
        icon: Ship,
        name: "GPHA",
        description: "Manifest Submission, Vessel Berthing, Cargo Discharge",
        color: "text-green-600"
      },
      {
        icon: FileText,
        name: "Manifest Sync",
        description: "GPHA → ICUMS",
        color: "text-blue-600"
      },
      {
        icon: Ship,
        name: "Shipping Line",
        description: "Manifest Submission → GPHA",
        color: "text-purple-600"
      }
    ]
  },
  customs: {
    description: "GRA – Customs Division - Enforcement and clearance authority",
    systems: [
      {
        icon: Building2,
        name: "ICUMS",
        description: "Declaration Review, Risk Profiling, Clearance Approval",
        color: "text-blue-600"
      },
      {
        icon: CheckCircle2,
        name: "GRA",
        description: "Inspection Decision",
        color: "text-purple-600"
      },
      {
        icon: Ship,
        name: "Port Notification",
        description: "ICUMS → GPHA",
        color: "text-green-600"
      },
      {
        icon: FileText,
        name: "GCNet",
        description: "Legacy Reference (Read-only)",
        color: "text-orange-600"
      }
    ],
    warning: {
      type: "error",
      message: "⚠️ Only GRA Customs Officers can approve clearance. Banks and Insurance only unlock steps."
    }
  }
}

const warningStyles = {
  info: "bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-900 text-blue-900 dark:text-blue-200",
  warning: "bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-200",
  error: "bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900 text-red-900 dark:text-red-200"
}

export function GhanaComplianceMapping({ dashboardType, description }: ComplianceMappingProps) {
  const config = systemConfigs[dashboardType]
  const displayDescription = description || config.description

  return (
    <Card className="border-primary/20 bg-primary/5">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          🇬🇭 Ghana Compliance Mapping
        </CardTitle>
        {displayDescription && (
          <CardDescription>{displayDescription}</CardDescription>
        )}
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {config.systems.map((system, index) => {
            const Icon = system.icon
            return (
              <div
                key={index}
                className="flex items-start gap-3 p-3 border rounded-lg bg-background"
              >
                <Icon className={`h-5 w-5 ${system.color} mt-0.5 flex-shrink-0`} />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm">{system.name}</p>
                  <p className="text-xs text-muted-foreground">{system.description}</p>
                </div>
              </div>
            )
          })}
        </div>
        {config.warning && (
          <div className={`mt-4 p-3 border rounded-lg ${warningStyles[config.warning.type]}`}>
            <p className="text-sm font-medium">{config.warning.message}</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

