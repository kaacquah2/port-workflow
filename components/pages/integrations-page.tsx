"use client"

import type { User } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import {
  Plug,
  CheckCircle,
  XCircle,
  RefreshCw,
  AlertTriangle,
  Settings,
  TestTube,
  Trash2,
  Globe,
  CreditCard,
  Shield,
  MessageSquare,
  Mail,
  Ship,
  Building2,
} from "lucide-react"
import { useState, useEffect } from "react"
import { useToast } from "@/hooks/use-toast"

interface IntegrationConfig {
  type: string
  mode: "mock" | "real" | "hybrid"
  enabled: boolean
  mockEnabled: boolean
  realApiUrl?: string
  realApiKey?: string
  realApiSecret?: string
  lastTested?: string
  lastError?: string
}

interface IntegrationsPageProps {
  user: User
}

const integrationIcons: Record<string, any> = {
  icums: Globe,
  bank: CreditCard,
  payment_gateway: CreditCard,
  insurance: Shield,
  sms: MessageSquare,
  email: Mail,
  shipping_line: Ship,
  gpha_core: Building2,
}

const integrationLabels: Record<string, string> = {
  icums: "ICUMS (GRA Customs)",
  bank: "Bank APIs",
  payment_gateway: "Payment Gateway",
  insurance: "Insurance APIs",
  sms: "SMS Service",
  email: "Email Service",
  shipping_line: "Shipping Line APIs",
  gpha_core: "GPHA Core Systems",
}

export function IntegrationsPage({ user }: IntegrationsPageProps) {
  const [integrations, setIntegrations] = useState<IntegrationConfig[]>([])
  const [loading, setLoading] = useState(true)
  const [testing, setTesting] = useState<string | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    fetchIntegrations()
  }, [])

  const fetchIntegrations = async () => {
    try {
      const response = await fetch("/api/integrations")
      const result = await response.json()
      if (result.success) {
        setIntegrations(result.data)
      }
    } catch (error) {
      console.error("Failed to fetch integrations:", error)
    } finally {
      setLoading(false)
    }
  }

  const updateIntegration = async (type: string, updates: Partial<IntegrationConfig>) => {
    try {
      const response = await fetch("/api/integrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, ...updates }),
      })

      const result = await response.json()
      if (result.success) {
        toast({
          title: "Success",
          description: "Integration configuration updated",
        })
        fetchIntegrations()
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to update integration",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update integration",
        variant: "destructive",
      })
    }
  }

  const testIntegration = async (type: string) => {
    setTesting(type)
    try {
      const response = await fetch("/api/integrations/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type }),
      })

      const result = await response.json()
      if (result.success && result.data.success) {
        toast({
          title: "Test Successful",
          description: `Integration test passed in ${result.data.duration}ms`,
        })
      } else {
        toast({
          title: "Test Failed",
          description: result.data?.message || "Integration test failed",
          variant: "destructive",
        })
      }
      fetchIntegrations()
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to test integration",
        variant: "destructive",
      })
    } finally {
      setTesting(null)
    }
  }

  const resetMockData = async () => {
    if (!confirm("Are you sure you want to reset all mock data? This cannot be undone.")) {
      return
    }

    try {
      const response = await fetch("/api/integrations/reset", {
        method: "POST",
      })

      const result = await response.json()
      if (result.success) {
        toast({
          title: "Success",
          description: "All mock data has been reset",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to reset mock data",
        variant: "destructive",
      })
    }
  }

  if (loading) {
    return <div className="p-6">Loading integrations...</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold">Integration Management</h2>
        <p className="text-muted-foreground mt-1">
          Configure and manage external system integrations (Mock mode for development)
        </p>
      </div>

      {/* Info Banner */}
      <Card className="border-blue-200 bg-blue-50 dark:bg-blue-950">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5" />
            <div>
              <p className="font-medium text-blue-900 dark:text-blue-100">
                Development Mode: Mock Integrations Active
              </p>
              <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                All integrations are currently using mock services for development and testing.
                When you obtain API access, you can switch to real integrations using the configuration below.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Integration Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {integrations.map((integration) => {
          const Icon = integrationIcons[integration.type] || Plug
          const label = integrationLabels[integration.type] || integration.type

          return (
            <Card key={integration.type}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{label}</CardTitle>
                      <CardDescription className="mt-1">
                        {integration.mode === "mock" ? "Mock Service" : integration.mode === "real" ? "Real API" : "Hybrid Mode"}
                      </CardDescription>
                    </div>
                  </div>
                  <Badge variant={integration.enabled ? "default" : "secondary"}>
                    {integration.enabled ? "Enabled" : "Disabled"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Enable/Disable Toggle */}
                <div className="flex items-center justify-between">
                  <Label htmlFor={`enable-${integration.type}`}>Enable Integration</Label>
                  <Switch
                    id={`enable-${integration.type}`}
                    checked={integration.enabled}
                    onCheckedChange={(checked) => updateIntegration(integration.type, { enabled: checked })}
                  />
                </div>

                {/* Mode Selection */}
                <div className="space-y-2">
                  <Label>Integration Mode</Label>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant={integration.mode === "mock" ? "default" : "outline"}
                      onClick={() => updateIntegration(integration.type, { mode: "mock" })}
                    >
                      Mock
                    </Button>
                    <Button
                      size="sm"
                      variant={integration.mode === "real" ? "default" : "outline"}
                      onClick={() => updateIntegration(integration.type, { mode: "real" })}
                      disabled={!integration.realApiUrl && !integration.realApiKey}
                    >
                      Real API
                    </Button>
                  </div>
                </div>

                {/* Real API Configuration (if mode is real) */}
                {integration.mode === "real" && (
                  <div className="space-y-2 pt-2 border-t">
                    <Label>API Configuration</Label>
                    <Input
                      placeholder="API URL"
                      value={integration.realApiUrl || ""}
                      onChange={(e) => updateIntegration(integration.type, { realApiUrl: e.target.value })}
                    />
                    <Input
                      type="password"
                      placeholder="API Key"
                      value={integration.realApiKey || ""}
                      onChange={(e) => updateIntegration(integration.type, { realApiKey: e.target.value })}
                    />
                  </div>
                )}

                {/* Status */}
                <div className="flex items-center justify-between pt-2 border-t">
                  <div>
                    <p className="text-sm text-muted-foreground">Last Tested</p>
                    <p className="text-xs">
                      {integration.lastTested
                        ? new Date(integration.lastTested).toLocaleString()
                        : "Never"}
                    </p>
                  </div>
                  {integration.lastError && (
                    <div className="text-right">
                      <p className="text-sm text-destructive">Last Error</p>
                      <p className="text-xs text-destructive">{integration.lastError}</p>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex gap-2 pt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => testIntegration(integration.type)}
                    disabled={testing === integration.type || !integration.enabled}
                    className="flex-1"
                  >
                    {testing === integration.type ? (
                      <>
                        <RefreshCw className="h-3 w-3 mr-2 animate-spin" />
                        Testing...
                      </>
                    ) : (
                      <>
                        <TestTube className="h-3 w-3 mr-2" />
                        Test
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Mock Data Management</CardTitle>
          <CardDescription>Reset all mock integration data for testing</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" onClick={resetMockData}>
            <Trash2 className="h-4 w-4 mr-2" />
            Reset All Mock Data
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

