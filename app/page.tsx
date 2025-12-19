"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/components/providers/auth-provider"
import { createClient } from "@/lib/supabase/client"
import { HomePage } from "@/components/pages/home-page"
import { LoginPage } from "@/components/pages/login-page"
import { SignupPage } from "@/components/pages/signup-page"
import { DashboardLayout } from "@/components/dashboard-layout"
import { PortDashboardPage } from "@/components/pages/port-dashboard-page"
import { PortOfficerDashboard } from "@/components/pages/port-officer-dashboard"
import { PortManagerDashboard } from "@/components/pages/port-manager-dashboard"
import { PortExecDashboard } from "@/components/pages/port-exec-dashboard"
import { AdminDashboardPage } from "@/components/pages/admin-dashboard-page"
import { VesselsPage } from "@/components/pages/vessels-page"
import { CargoPage } from "@/components/pages/cargo-page"
import { BerthsPage } from "@/components/pages/berths-page"
import { ContainersPage } from "@/components/pages/containers-page"
import { ApprovalsPage } from "@/components/pages/approvals-page"
import { ReportsPage } from "@/components/pages/reports-page"
import { UsersPage } from "@/components/pages/users-page"
import { CustomsPage } from "@/components/pages/customs-page"
import { WorkflowsPage } from "@/components/pages/workflows-page"
import { AnalyticsPage } from "@/components/pages/analytics-page"
import { ImporterDashboard } from "@/components/pages/importer-dashboard"
import { ExporterDashboard } from "@/components/pages/exporter-dashboard"
import { BankDashboard } from "@/components/pages/bank-dashboard"
import { InsuranceDashboard } from "@/components/pages/insurance-dashboard"
import { ShippingDashboard } from "@/components/pages/shipping-dashboard"
import { CustomsDashboard } from "@/components/pages/customs-dashboard"
import { NotificationsPage } from "@/components/pages/notifications-page"
import { DocumentsPage } from "@/components/pages/documents-page"
import { InvoicesPage } from "@/components/pages/invoices-page"
import { PaymentsPage } from "@/components/pages/payments-page"
import { TrackStatusPage } from "@/components/pages/track-status-page"
import { SettingsPage } from "@/components/pages/settings-page"
import { GateOperationsPage } from "@/components/pages/gate-operations-page"
import { IntegrationsPage } from "@/components/pages/integrations-page"
import { getDashboardForRole, canAccessPage } from "@/lib/role-config"
import type { UserRole } from "@/lib/types"
import { useRealtimeNotifications } from "@/hooks/use-realtime"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertCircle } from "lucide-react"

function PageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, loading: authLoading } = useAuth()
  const [currentPage, setCurrentPage] = useState("home")
  const [profile, setProfile] = useState<any>(null)
  const [organization, setOrganization] = useState<any>(null)
  const [loadingProfile, setLoadingProfile] = useState(false)

  // Read page from URL on mount and when URL changes
  useEffect(() => {
    const page = searchParams.get("page") || "home"
    setCurrentPage(page)
  }, [searchParams])

  // Use realtime notifications (must be called before any early returns)
  const { notifications } = useRealtimeNotifications(user?.id)
  const unreadCount = notifications.filter((n) => !n.read).length

  // Fetch user profile and organization
  useEffect(() => {
    if (!user) {
      setProfile(null)
      setOrganization(null)
      return
    }

    const fetchProfile = async () => {
      setLoadingProfile(true)
      try {
        const supabase = createClient()
        
        // Fetch profile first (without organization join to avoid RLS issues)
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single()
        
        if (profileError) {
          throw profileError
        }
        
        if (!profileData) {
          throw new Error('Profile not found')
        }
        
        // Fetch organization separately if organization_id exists
        let organization = null
        if (profileData.organization_id) {
          const { data: orgData, error: orgError } = await supabase
            .from('organizations')
            .select('*')
            .eq('id', profileData.organization_id)
            .single()
          
          // Don't fail if organization fetch fails, just log it
          if (orgError) {
            console.warn('Could not fetch organization:', orgError)
          } else {
            organization = orgData
          }
        }
        
        // Combine profile and organization
        const data = { ...profileData, organization }
        const error = null

        if (error) {
          // Log the error before throwing - use multiple approaches to see the actual error
          const errorObj = error as any
          console.error('Supabase query error (raw):', error)
          console.error('Supabase query error (stringified):', JSON.stringify(error, null, 2))
          console.error('Supabase query error (properties):', {
            message: errorObj?.message,
            code: errorObj?.code,
            details: errorObj?.details,
            hint: errorObj?.hint,
            name: errorObj?.name,
            toString: String(error)
          })
          // Also log all enumerable properties
          const errorKeys = Object.keys(error || {})
          if (errorKeys.length > 0) {
            console.error('Supabase query error (keys):', errorKeys)
            const errorProps: Record<string, any> = {}
            errorKeys.forEach(key => {
              errorProps[key] = (error as any)[key]
            })
            console.error('Supabase query error (all properties):', errorProps)
          }
          throw error
        }

        if (!data) {
          console.error('Profile not found for user:', user.id)
          setProfile(null)
          setOrganization(null)
          return
        }

        setProfile(data)
        setOrganization(data?.organization || null)

        // Set default page based on role if no page in URL
        const pageFromUrl = searchParams.get("page")
        if (!pageFromUrl && data.role) {
          const defaultDashboard = getDashboardForRole(data.role as UserRole)
          router.push(`/?page=${defaultDashboard}`, { scroll: false })
        }
      } catch (error) {
        // Log detailed error information using multiple approaches
        console.error('Error fetching profile (raw):', error)
        console.error('Error fetching profile (stringified):', JSON.stringify(error, null, 2))
        
        if (error instanceof Error) {
          console.error('Error fetching profile (Error instance):', {
            message: error.message,
            name: error.name,
            stack: error.stack,
            cause: (error as any).cause
          })
        } else if (error && typeof error === 'object') {
          // Handle Supabase errors and other objects
          const errorObj = error as any
          const errorKeys = Object.keys(errorObj)
          console.error('Error fetching profile (object):', {
            keys: errorKeys,
            message: errorObj?.message,
            code: errorObj?.code,
            details: errorObj?.details,
            hint: errorObj?.hint,
            name: errorObj?.name,
            toString: String(error),
            allProperties: errorKeys.reduce((acc, key) => {
              acc[key] = errorObj[key]
              return acc
            }, {} as Record<string, any>)
          })
        } else {
          console.error('Error fetching profile (primitive):', error, typeof error)
        }
      } finally {
        setLoadingProfile(false)
      }
    }

    fetchProfile()
  }, [user, router])

  const handleLogout = async () => {
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.signOut()
      
      if (error) {
        console.error('Error signing out:', error)
        return
      }
      
      // Clear local state
      setProfile(null)
      setOrganization(null)
      setCurrentPage('home')
      
      // Redirect to home page
      window.location.href = '/'
    } catch (error) {
      console.error('Error during logout:', error)
    }
  }

  const handleNavigate = (page: string) => {
    setCurrentPage(page)
    // Update URL with page query parameter
    router.push(`/?page=${page}`, { scroll: false })
  }

  // Authenticated - show dashboard
  // Convert profile to mock User format for compatibility
  // This must be computed before any conditional returns to ensure hooks are called in the same order
  const mockUser = profile ? {
    id: profile.id,
    name: profile.full_name,
    email: profile.email,
    phone: profile.phone || "",
    passwordHash: "", // Not needed
    organizationId: profile.organization_id,
    role: profile.role as UserRole,
    status: profile.status,
    createdAt: profile.created_at,
    lastLogin: profile.last_login,
  } : null

  // Check if user has access to the current page (safe even if mockUser is null)
  const hasPageAccess = mockUser ? canAccessPage(mockUser.role, currentPage) : false
  
  // If user doesn't have access, redirect to their dashboard
  // This hook MUST be called before any conditional returns to maintain hook order
  useEffect(() => {
    if (mockUser && !hasPageAccess && currentPage !== getDashboardForRole(mockUser.role)) {
      const defaultDashboard = getDashboardForRole(mockUser.role)
      router.push(`/?page=${defaultDashboard}`, { scroll: false })
      setCurrentPage(defaultDashboard)
    }
  }, [hasPageAccess, currentPage, mockUser?.role, router])

  // Show loading state while checking auth
  if (authLoading || (user && loadingProfile)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  // Not authenticated - show public pages
  if (!user) {
    if (currentPage === "login") {
      return (
        <LoginPage
          onNavigateSignup={() => setCurrentPage("signup")}
          onNavigateHome={() => setCurrentPage("home")}
        />
      )
    }
    if (currentPage === "signup") {
      return (
        <SignupPage
          onNavigateLogin={() => setCurrentPage("login")}
          onNavigateHome={() => setCurrentPage("home")}
        />
      )
    }
    return (
      <HomePage
        onNavigateLogin={() => setCurrentPage("login")}
        onNavigateSignup={() => setCurrentPage("signup")}
      />
    )
  }

  if (!mockUser) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-lg">Profile not found</p>
          <button onClick={handleLogout} className="mt-4 text-primary hover:underline">
            Sign Out
          </button>
        </div>
      </div>
    )
  }

  return (
    <DashboardLayout
      user={mockUser}
      organization={organization}
      onLogout={handleLogout}
      currentPage={currentPage}
      onNavigate={handleNavigate}
      notificationCount={unreadCount}
    >
      {!hasPageAccess ? (
        <Alert className="m-4">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            You don't have permission to access this page. Redirecting to your dashboard...
          </AlertDescription>
        </Alert>
      ) : (
        <>
          {currentPage === "port-dashboard" && <PortDashboardPage user={mockUser} onNavigate={handleNavigate} />}
          {currentPage === "port-officer-dashboard" && <PortOfficerDashboard user={mockUser} onNavigate={handleNavigate} />}
          {currentPage === "port-manager-dashboard" && <PortManagerDashboard user={mockUser} onNavigate={handleNavigate} />}
          {currentPage === "port-exec-dashboard" && <PortExecDashboard user={mockUser} onNavigate={handleNavigate} />}
          {currentPage === "admin-dashboard" && <AdminDashboardPage user={mockUser} onNavigate={handleNavigate} />}
          {currentPage === "importer-dashboard" && <ImporterDashboard user={mockUser} onNavigate={handleNavigate} />}
          {currentPage === "exporter-dashboard" && <ExporterDashboard user={mockUser} onNavigate={handleNavigate} />}
          {currentPage === "bank-dashboard" && <BankDashboard user={mockUser} onNavigate={handleNavigate} />}
          {currentPage === "insurance-dashboard" && <InsuranceDashboard user={mockUser} onNavigate={handleNavigate} />}
          {currentPage === "shipping-dashboard" && <ShippingDashboard user={mockUser} onNavigate={handleNavigate} />}
          {currentPage === "customs-dashboard" && <CustomsDashboard user={mockUser} onNavigate={handleNavigate} />}
          {currentPage === "vessels" && <VesselsPage user={mockUser} />}
          {currentPage === "cargo" && <CargoPage user={mockUser} />}
          {currentPage === "berths" && <BerthsPage user={mockUser} />}
          {currentPage === "containers" && <ContainersPage user={mockUser} />}
          {currentPage === "customs" && <CustomsPage user={mockUser} />}
          {currentPage === "workflows" && <WorkflowsPage user={mockUser} />}
          {currentPage === "analytics" && <AnalyticsPage user={mockUser} />}
          {currentPage === "approvals" && <ApprovalsPage user={mockUser} />}
          {currentPage === "reports" && <ReportsPage user={mockUser} />}
          {currentPage === "users" && <UsersPage user={mockUser} />}
          {currentPage === "notifications" && <NotificationsPage user={mockUser} />}
          {currentPage === "documents" && <DocumentsPage user={mockUser} />}
          {currentPage === "invoices" && <InvoicesPage user={mockUser} />}
          {currentPage === "payments" && <PaymentsPage user={mockUser} />}
          {currentPage === "track-status" && <TrackStatusPage user={mockUser} />}
          {currentPage === "settings" && <SettingsPage user={mockUser} />}
          {currentPage === "gate-operations" && <GateOperationsPage user={mockUser} />}
          {currentPage === "gate-activity" && <GateOperationsPage user={mockUser} />}
          {currentPage === "integrations" && <IntegrationsPage user={mockUser} />}
        </>
      )}
    </DashboardLayout>
  )
}

export default function Page() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    }>
      <PageContent />
    </Suspense>
  )
}
