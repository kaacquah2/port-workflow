"use client"

import { type ReactNode, useState } from "react"
import type { User, Organization } from "@/lib/types"
import { roleLabels, orgTypeLabels, rolePermissions } from "@/lib/role-config"
import { Button } from "@/components/ui/button"
import {
  Ship,
  Package,
  FileCheck,
  BarChart3,
  Users,
  Bell,
  LogOut,
  Menu,
  X,
  TrendingUp,
  Workflow,
  FileText,
  Building2,
  Home,
  MapPin,
  Plug,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"

interface DashboardLayoutProps {
  children: ReactNode
  user: User
  organization?: Organization | null
  onLogout: () => void
  currentPage: string
  onNavigate: (page: string) => void
  notificationCount?: number
}

export function DashboardLayout({
  children,
  user,
  organization,
  onLogout,
  currentPage,
  onNavigate,
  notificationCount = 0,
}: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const permissions = rolePermissions[user.role]

  const getNavigation = () => {
    const baseNav = [{ name: "Dashboard", href: getDashboardHref(), icon: Home, show: true }]

    // Role-based navigation - specific to each role's permissions and responsibilities
    
    // PORT_OFFICER - Operations focused, no approvals or management
    if (user.role === "PORT_OFFICER") {
      baseNav.push(
        { name: "Vessels", href: "vessels", icon: Ship, show: true },
        { name: "Cargo", href: "cargo", icon: Package, show: true },
        { name: "Containers", href: "containers", icon: Package, show: true },
        { name: "Reports", href: "reports", icon: BarChart3, show: true },
      )
    }
    // PORT_MANAGER - Can approve and manage workflows
    else if (user.role === "PORT_MANAGER") {
      baseNav.push(
        { name: "Vessels", href: "vessels", icon: Ship, show: true },
        { name: "Cargo", href: "cargo", icon: Package, show: true },
        { name: "Berths", href: "berths", icon: MapPin, show: true },
        { name: "Containers", href: "containers", icon: Package, show: true },
        { name: "Customs (ICUMS)", href: "customs", icon: FileText, show: true },
        { name: "Approvals", href: "approvals", icon: FileCheck, show: true },
        { name: "Workflows", href: "workflows", icon: Workflow, show: true },
        { name: "Analytics", href: "analytics", icon: TrendingUp, show: true },
        { name: "Reports", href: "reports", icon: BarChart3, show: true },
      )
    }
    // PORT_EXEC - Executive level, approvals and analytics only
    else if (user.role === "PORT_EXEC") {
      baseNav.push(
        { name: "Approvals", href: "approvals", icon: FileCheck, show: true },
        { name: "Customs (ICUMS)", href: "customs", icon: FileText, show: true },
        { name: "Workflows", href: "workflows", icon: Workflow, show: true },
        { name: "Analytics", href: "analytics", icon: TrendingUp, show: true },
        { name: "Reports", href: "reports", icon: BarChart3, show: true },
      )
    }
    // ADMIN - Full access to everything
    else if (user.role === "ADMIN") {
      baseNav.push(
        { name: "Vessels", href: "vessels", icon: Ship, show: true },
        { name: "Cargo", href: "cargo", icon: Package, show: true },
        { name: "Berths", href: "berths", icon: MapPin, show: true },
        { name: "Containers", href: "containers", icon: Package, show: true },
        { name: "Customs (ICUMS)", href: "customs", icon: FileText, show: true },
        { name: "Approvals", href: "approvals", icon: FileCheck, show: true },
        { name: "Workflows", href: "workflows", icon: Workflow, show: true },
        { name: "Analytics", href: "analytics", icon: TrendingUp, show: true },
        { name: "Reports", href: "reports", icon: BarChart3, show: true },
        { name: "Users", href: "users", icon: Users, show: true },
        { name: "Integrations", href: "integrations", icon: Plug, show: true },
      )
    }
    // Fallback for PORT organization type (if role not specifically matched)
    else if (organization?.type === "PORT") {
      baseNav.push(
        { name: "Vessels", href: "vessels", icon: Ship, show: permissions.canCreateVessel || permissions.canApproveVessel },
        { name: "Cargo", href: "cargo", icon: Package, show: permissions.canInspectCargo },
        { name: "Berths", href: "berths", icon: MapPin, show: permissions.canCreateVessel || permissions.canApproveVessel },
        { name: "Containers", href: "containers", icon: Package, show: permissions.canInspectCargo },
        { name: "Customs (ICUMS)", href: "customs", icon: FileText, show: permissions.canAccessCustoms },
        { name: "Approvals", href: "approvals", icon: FileCheck, show: permissions.canApproveVessel },
        { name: "Workflows", href: "workflows", icon: Workflow, show: permissions.canManageWorkflows },
        { name: "Analytics", href: "analytics", icon: TrendingUp, show: permissions.canExportAnalytics },
        { name: "Reports", href: "reports", icon: BarChart3, show: permissions.canViewReports },
        { name: "Users", href: "users", icon: Users, show: permissions.canManageUsers },
        { name: "Integrations", href: "integrations", icon: Plug, show: permissions.canManageUsers },
      )
    }

    // Import Agent navigation
    if (user.role === "IMPORT_AGENT" || organization?.type === "IMPORTER") {
      baseNav.push(
        { name: "My Cargo", href: "cargo", icon: Package, show: true },
        { name: "Documents", href: "documents", icon: FileText, show: true },
        { name: "Track Status", href: "track-status", icon: TrendingUp, show: true },
        { name: "Payments", href: "payments", icon: FileCheck, show: true },
      )
    }

    // Export Agent navigation
    if (user.role === "EXPORT_AGENT" || organization?.type === "EXPORTER") {
      baseNav.push(
        { name: "My Cargo", href: "cargo", icon: Package, show: true },
        { name: "Documents", href: "documents", icon: FileText, show: true },
        { name: "Track Status", href: "track-status", icon: TrendingUp, show: true },
        { name: "Payments", href: "payments", icon: FileCheck, show: true },
      )
    }

    // Bank Agent navigation - Only verification queue, no approvals or payments processing
    if (user.role === "BANK_AGENT" || organization?.type === "BANK") {
      baseNav.push(
        { name: "Verification Queue", href: "bank-dashboard", icon: FileCheck, show: true },
      )
    }

    // Insurance Agent navigation
    if (user.role === "INSURANCE_AGENT" || organization?.type === "INSURANCE") {
      baseNav.push(
        { name: "Coverage Verification", href: "insurance-dashboard", icon: FileCheck, show: true },
        { name: "Risk Assessment", href: "insurance-dashboard", icon: BarChart3, show: true },
      )
    }

    // Shipping Agent navigation
    if (user.role === "SHIPPING_AGENT" || organization?.type === "SHIPPING") {
      baseNav.push(
        { name: "My Vessels", href: "vessels", icon: Ship, show: true },
        { name: "Manifests", href: "cargo", icon: FileText, show: true },
        { name: "Port Schedules", href: "shipping-dashboard", icon: BarChart3, show: true },
      )
    }

    // Customs Officer navigation
    if (user.role === "CUSTOMS_OFFICER" || organization?.type === "CUSTOMS") {
      baseNav.push(
        { name: "Clearance Queue", href: "customs", icon: FileCheck, show: true },
        { name: "Risk Assessment", href: "customs", icon: BarChart3, show: true },
        { name: "Reports", href: "reports", icon: FileText, show: true },
      )
    }

    // Add common navigation items for all users
    baseNav.push(
      { name: "Notifications", href: "notifications", icon: Bell, show: true },
      { name: "Settings", href: "settings", icon: Building2, show: true },
    )

    return baseNav.filter((item) => item.show)
  }

  const getDashboardHref = () => {
    const dashboardMap: Record<string, string> = {
      PORT_OFFICER: "port-officer-dashboard",
      PORT_MANAGER: "port-manager-dashboard",
      PORT_EXEC: "port-exec-dashboard",
      ADMIN: "admin-dashboard",
      IMPORT_AGENT: "importer-dashboard",
      EXPORT_AGENT: "exporter-dashboard",
      BANK_AGENT: "bank-dashboard",
      INSURANCE_AGENT: "insurance-dashboard",
      SHIPPING_AGENT: "shipping-dashboard",
      CUSTOMS_OFFICER: "customs-dashboard",
    }
    return dashboardMap[user.role] || "port-dashboard"
  }

  const navigation = getNavigation()

  return (
    <div className="min-h-screen bg-background">
      {/* Top Navigation */}
      <header className="sticky top-0 z-50 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60">
        <div className="flex h-16 items-center justify-between px-4 lg:px-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setSidebarOpen(!sidebarOpen)}>
              {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
            <div className="flex items-center gap-2">
              <div className="bg-primary/10 p-2 rounded">
                <Ship className="h-5 w-5 text-primary" />
              </div>
              <div className="hidden sm:block">
                <h1 className="font-bold text-lg">GPHA IPOAWS</h1>
                <p className="text-xs text-muted-foreground">Port Operations System</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              onClick={() => onNavigate("notifications")}
            >
              <Bell className="h-5 w-5" />
              {notificationCount > 0 && (
                <Badge
                  variant="destructive"
                  className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs"
                >
                  {notificationCount}
                </Badge>
              )}
            </Button>
            <div className="hidden md:flex flex-col items-end mr-2">
              <span className="text-sm font-medium">{user.name}</span>
              <span className="text-xs text-muted-foreground">{roleLabels[user.role]}</span>
              {organization && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Building2 className="h-3 w-3" />
                  {organization.name}
                </span>
              )}
            </div>
            <Button variant="outline" size="sm" onClick={onLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="flex relative">
        {/* Sidebar */}
        <aside
          className={`fixed top-16 bottom-0 left-0 z-40 w-64 bg-sidebar border-r transform transition-transform duration-200 ease-in-out lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <nav className="flex flex-col gap-1 p-4 pt-6 h-full overflow-y-auto">
            {organization && (
              <div className="mb-4 p-3 bg-muted/50 rounded-lg flex-shrink-0">
                <div className="flex items-center gap-2 mb-1">
                  <Building2 className="h-4 w-4 text-primary" />
                  <span className="text-xs font-semibold text-muted-foreground">
                    {orgTypeLabels[organization.type]}
                  </span>
                </div>
                <p className="text-sm font-medium truncate">{organization.name}</p>
              </div>
            )}

            <div className="flex-1 min-h-0">
            {navigation.map((item, index) => {
              const Icon = item.icon
              const isActive = currentPage === item.href
              // Use combination of name and href for unique key, fallback to index if needed
              const uniqueKey = `${item.name}-${item.href}-${index}`
              return (
                <Button
                  key={uniqueKey}
                  variant={isActive ? "default" : "ghost"}
                  className={`w-full justify-start sidebar-button-enhanced text-sidebar-foreground hover:text-sidebar-foreground ${
                    isActive ? "bg-sidebar-primary text-sidebar-primary-foreground" : "hover:bg-sidebar-accent"
                  }`}
                  data-active={isActive}
                  onClick={() => {
                    onNavigate(item.href)
                    setSidebarOpen(false)
                  }}
                >
                  <Icon className="h-4 w-4 mr-2 flex-shrink-0" />
                  <span className="truncate">{item.name}</span>
                </Button>
              )
            })}
            </div>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto lg:ml-64 transition-all duration-200">
          <div className="container mx-auto p-4 lg:p-6">{children}</div>
        </main>
      </div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}
    </div>
  )
}
