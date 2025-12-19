import type { UserRole, OrganizationType } from "./types"

export const roleLabels: Record<UserRole, string> = {
  PORT_OFFICER: "Port Operations Officer",
  PORT_MANAGER: "Port Manager",
  PORT_EXEC: "Port Executive",
  IMPORT_AGENT: "Import Agent",
  EXPORT_AGENT: "Export Agent",
  BANK_AGENT: "Bank Agent",
  INSURANCE_AGENT: "Insurance Agent",
  SHIPPING_AGENT: "Shipping Agent",
  CUSTOMS_OFFICER: "Customs Officer",
  ADMIN: "System Administrator",
}

export const orgTypeLabels: Record<OrganizationType, string> = {
  PORT: "Port Authority",
  IMPORTER: "Importer",
  EXPORTER: "Exporter",
  BANK: "Bank",
  INSURANCE: "Insurance Company",
  SHIPPING: "Shipping Company",
  CUSTOMS: "Customs Authority",
}

export const rolePermissions: Record<
  UserRole,
  {
    canCreateVessel: boolean
    canApproveVessel: boolean
    canInspectCargo: boolean
    canSubmitCargo: boolean
    canVerifyFinance: boolean
    canVerifyInsurance: boolean
    canVerifyCompliance: boolean
    canExecutiveApprove: boolean
    canManageUsers: boolean
    canViewReports: boolean
    canAccessCustoms: boolean
    canManageWorkflows: boolean
    canExportAnalytics: boolean
    canUploadManifest: boolean
    canTrackShipments: boolean
  }
> = {
  PORT_OFFICER: {
    canCreateVessel: true,
    canApproveVessel: false,
    canInspectCargo: true,
    canSubmitCargo: false,
    canVerifyFinance: false,
    canVerifyInsurance: false,
    canVerifyCompliance: false,
    canExecutiveApprove: false,
    canManageUsers: false,
    canViewReports: true,
    canAccessCustoms: false,
    canManageWorkflows: false,
    canExportAnalytics: false,
    canUploadManifest: false,
    canTrackShipments: true,
  },
  PORT_MANAGER: {
    canCreateVessel: true,
    canApproveVessel: true,
    canInspectCargo: true,
    canSubmitCargo: false,
    canVerifyFinance: false,
    canVerifyInsurance: false,
    canVerifyCompliance: true,
    canExecutiveApprove: false,
    canManageUsers: false,
    canViewReports: true,
    canAccessCustoms: true,
    canManageWorkflows: true,
    canExportAnalytics: true,
    canUploadManifest: false,
    canTrackShipments: true,
  },
  PORT_EXEC: {
    canCreateVessel: false,
    canApproveVessel: true,
    canInspectCargo: false,
    canSubmitCargo: false,
    canVerifyFinance: true,
    canVerifyInsurance: true,
    canVerifyCompliance: true,
    canExecutiveApprove: true,
    canManageUsers: false,
    canViewReports: true,
    canAccessCustoms: true,
    canManageWorkflows: true,
    canExportAnalytics: true,
    canUploadManifest: false,
    canTrackShipments: true,
  },
  IMPORT_AGENT: {
    canCreateVessel: false,
    canApproveVessel: false,
    canInspectCargo: false,
    canSubmitCargo: true,
    canVerifyFinance: false,
    canVerifyInsurance: false,
    canVerifyCompliance: false,
    canExecutiveApprove: false,
    canManageUsers: false,
    canViewReports: false,
    canAccessCustoms: false,
    canManageWorkflows: false,
    canExportAnalytics: false,
    canUploadManifest: false,
    canTrackShipments: true,
  },
  EXPORT_AGENT: {
    canCreateVessel: false,
    canApproveVessel: false,
    canInspectCargo: false,
    canSubmitCargo: true,
    canVerifyFinance: false,
    canVerifyInsurance: false,
    canVerifyCompliance: false,
    canExecutiveApprove: false,
    canManageUsers: false,
    canViewReports: false,
    canAccessCustoms: false,
    canManageWorkflows: false,
    canExportAnalytics: false,
    canUploadManifest: false,
    canTrackShipments: true,
  },
  BANK_AGENT: {
    canCreateVessel: false,
    canApproveVessel: false,
    canInspectCargo: false,
    canSubmitCargo: false,
    canVerifyFinance: true,
    canVerifyInsurance: false,
    canVerifyCompliance: false,
    canExecutiveApprove: false,
    canManageUsers: false,
    canViewReports: false,
    canAccessCustoms: false,
    canManageWorkflows: false,
    canExportAnalytics: false,
    canUploadManifest: false,
    canTrackShipments: false,
  },
  INSURANCE_AGENT: {
    canCreateVessel: false,
    canApproveVessel: false,
    canInspectCargo: false,
    canSubmitCargo: false,
    canVerifyFinance: false,
    canVerifyInsurance: true,
    canVerifyCompliance: false,
    canExecutiveApprove: false,
    canManageUsers: false,
    canViewReports: false,
    canAccessCustoms: false,
    canManageWorkflows: false,
    canExportAnalytics: false,
    canUploadManifest: false,
    canTrackShipments: false,
  },
  SHIPPING_AGENT: {
    canCreateVessel: true,
    canApproveVessel: false,
    canInspectCargo: false,
    canSubmitCargo: false,
    canVerifyFinance: false,
    canVerifyInsurance: false,
    canVerifyCompliance: false,
    canExecutiveApprove: false,
    canManageUsers: false,
    canViewReports: false,
    canAccessCustoms: false,
    canManageWorkflows: false,
    canExportAnalytics: false,
    canUploadManifest: true,
    canTrackShipments: true,
  },
  CUSTOMS_OFFICER: {
    canCreateVessel: false,
    canApproveVessel: false,
    canInspectCargo: true,
    canSubmitCargo: false,
    canVerifyFinance: false,
    canVerifyInsurance: false,
    canVerifyCompliance: true,
    canExecutiveApprove: false,
    canManageUsers: false,
    canViewReports: true,
    canAccessCustoms: true,
    canManageWorkflows: false,
    canExportAnalytics: true,
    canUploadManifest: false,
    canTrackShipments: true,
  },
  ADMIN: {
    canCreateVessel: true,
    canApproveVessel: true,
    canInspectCargo: true,
    canSubmitCargo: true,
    canVerifyFinance: true,
    canVerifyInsurance: true,
    canVerifyCompliance: true,
    canExecutiveApprove: true,
    canManageUsers: true,
    canViewReports: true,
    canAccessCustoms: true,
    canManageWorkflows: true,
    canExportAnalytics: true,
    canUploadManifest: true,
    canTrackShipments: true,
  },
}

export function getDashboardForRole(role: UserRole): string {
  const dashboardMap: Record<UserRole, string> = {
    PORT_OFFICER: "port-officer-dashboard",
    PORT_MANAGER: "port-manager-dashboard",
    PORT_EXEC: "port-exec-dashboard",
    IMPORT_AGENT: "importer-dashboard",
    EXPORT_AGENT: "exporter-dashboard",
    BANK_AGENT: "bank-dashboard",
    INSURANCE_AGENT: "insurance-dashboard",
    SHIPPING_AGENT: "shipping-dashboard",
    CUSTOMS_OFFICER: "customs-dashboard",
    ADMIN: "admin-dashboard",
  }
  return dashboardMap[role] || "port-officer-dashboard"
}

/**
 * Check if a user role has access to a specific page
 * Returns true if the user can access the page, false otherwise
 */
export function canAccessPage(role: UserRole, page: string): boolean {
  const permissions = rolePermissions[role]
  
  // Dashboard pages are always accessible (they're role-specific)
  const dashboardPages = [
    "port-dashboard",
    "port-officer-dashboard",
    "port-manager-dashboard",
    "port-exec-dashboard",
    "admin-dashboard",
    "importer-dashboard",
    "exporter-dashboard",
    "bank-dashboard",
    "insurance-dashboard",
    "shipping-dashboard",
    "customs-dashboard",
  ]
  
  if (dashboardPages.includes(page)) {
    return true
  }
  
  // Public pages accessible to all authenticated users
  const publicPages = [
    "notifications",
    "settings",
    "track-status",
  ]
  
  if (publicPages.includes(page)) {
    return true
  }
  
  // Page-to-permission mapping
  const pagePermissions: Record<string, Array<keyof typeof rolePermissions[UserRole]>> = {
    "vessels": ["canCreateVessel", "canApproveVessel"],
    "cargo": ["canSubmitCargo", "canInspectCargo"],
    "berths": ["canCreateVessel", "canApproveVessel"],
    "containers": ["canInspectCargo"],
    "customs": ["canAccessCustoms"],
    "workflows": ["canManageWorkflows"],
    "analytics": ["canExportAnalytics"],
    "approvals": ["canApproveVessel", "canExecutiveApprove"],
    "reports": ["canViewReports"],
    "users": ["canManageUsers"],
    "documents": ["canSubmitCargo", "canInspectCargo"], // Both importers/exporters and officers need this
    "invoices": ["canSubmitCargo", "canVerifyFinance"], // Importers/exporters create, bank agents verify
    "payments": ["canSubmitCargo", "canVerifyFinance"], // Importers/exporters create, bank agents verify
    "gate-operations": ["canCreateVessel", "canInspectCargo"], // Port operations
    "gate-activity": ["canCreateVessel", "canInspectCargo"], // Port operations
    "integrations": ["canManageUsers"], // Admin only
  }
  
  const requiredPermissions = pagePermissions[page]
  
  // If page is not in mapping, allow access (for new pages, be permissive)
  if (!requiredPermissions) {
    return true
  }
  
  // Check if user has at least one of the required permissions
  return requiredPermissions.some(permission => permissions[permission])
}
