"use client"

import type React from "react"
import { useState } from "react"
import { signUp } from "@/app/auth/actions"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Ship, ArrowLeft, AlertCircle, Eye, EyeOff, CheckCircle2, XCircle, Check } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { roleLabels, orgTypeLabels } from "@/lib/role-config"
import type { UserRole, OrganizationType } from "@/lib/types"

interface SignupPageProps {
  onNavigateLogin: () => void
  onNavigateHome: () => void
}

export function SignupPage({ onNavigateLogin, onNavigateHome }: SignupPageProps) {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [role, setRole] = useState<UserRole>("PORT_OFFICER")
  const [orgType, setOrgType] = useState<OrganizationType>("PORT")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const passwordRequirements = {
    minLength: password.length >= 8,
    hasUpperCase: /[A-Z]/.test(password),
    hasLowerCase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
  }

  const isPasswordValid = Object.values(passwordRequirements).every(Boolean)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    if (!isPasswordValid) {
      setError("Please meet all password requirements")
      setLoading(false)
      return
    }

    try {
      const result = await signUp({
        email,
        password,
        fullName: name,
        phone,
        role,
        organizationType: orgType,
      })

      if (result.error) {
        setError(result.error)
      } else {
        setSuccess(true)
        // Optionally redirect to login or show success message
      }
    } catch (err) {
      setError("An unexpected error occurred. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const roleOptions: { value: UserRole; label: string; orgType: OrganizationType }[] = [
    { value: "PORT_OFFICER", label: roleLabels.PORT_OFFICER, orgType: "PORT" },
    { value: "PORT_MANAGER", label: roleLabels.PORT_MANAGER, orgType: "PORT" },
    { value: "IMPORT_AGENT", label: roleLabels.IMPORT_AGENT, orgType: "IMPORTER" },
    { value: "EXPORT_AGENT", label: roleLabels.EXPORT_AGENT, orgType: "EXPORTER" },
    { value: "BANK_AGENT", label: roleLabels.BANK_AGENT, orgType: "BANK" },
    { value: "INSURANCE_AGENT", label: roleLabels.INSURANCE_AGENT, orgType: "INSURANCE" },
    { value: "SHIPPING_AGENT", label: roleLabels.SHIPPING_AGENT, orgType: "SHIPPING" },
    { value: "CUSTOMS_OFFICER", label: roleLabels.CUSTOMS_OFFICER, orgType: "CUSTOMS" },
  ]

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background flex items-center justify-center p-4">
        <Card className="border-2 shadow-xl max-w-md">
          <CardHeader className="text-center space-y-4">
            <div className="flex justify-center">
              <div className="bg-green-500/10 p-4 rounded-full">
                <Check className="h-12 w-12 text-green-600" />
              </div>
            </div>
            <CardTitle className="text-2xl">Account Created!</CardTitle>
            <CardDescription>
              Please check your email to verify your account before signing in.
            </CardDescription>
          </CardHeader>
          <CardFooter className="flex flex-col gap-4">
            <Button onClick={onNavigateLogin} className="w-full">
              Go to Sign In
            </Button>
          </CardFooter>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Button variant="ghost" onClick={onNavigateHome} className="mb-6">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Home
        </Button>

        <Card className="border-2 shadow-xl">
          <CardHeader className="space-y-4 pb-6">
            <div className="flex justify-center">
              <div className="bg-primary/10 p-4 rounded-xl">
                <Ship className="h-10 w-10 text-primary" />
              </div>
            </div>
            <div className="text-center space-y-2">
              <CardTitle className="text-2xl font-bold">Request Access</CardTitle>
              <CardDescription className="text-base">Apply for GPHA IPOAWS Portal Access</CardDescription>
            </div>
          </CardHeader>

          <CardContent>
            <Alert className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-xs">
                Account registration is controlled. Your organization administrator will review and activate your
                account after submission.
              </AlertDescription>
            </Alert>

            {error && (
              <Alert variant="destructive" className="mb-4">
                <XCircle className="h-4 w-4" />
                <AlertDescription className="text-xs">{error}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="John Mensah"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  autoComplete="name"
                  className="h-11"
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="your.email@organization.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  className="h-11"
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number (Optional)</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="+233 24 123 4567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoComplete="tel"
                  className="h-11"
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">Role</Label>
                <Select
                  value={role}
                  onValueChange={(value) => {
                    setRole(value as UserRole)
                    const selectedRole = roleOptions.find((r) => r.value === value)
                    if (selectedRole) {
                      setOrgType(selectedRole.orgType)
                    }
                  }}
                  disabled={loading}
                >
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="Select your role" />
                  </SelectTrigger>
                  <SelectContent>
                    {roleOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Organization Type</Label>
                <div className="h-11 flex items-center px-3 bg-muted rounded-md text-sm">{orgTypeLabels[orgType]}</div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Create a strong password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="new-password"
                    className="h-11 pr-10"
                    disabled={loading}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-11 px-3 hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={loading}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <Eye className="h-4 w-4 text-muted-foreground" />
                    )}
                  </Button>
                </div>

                {password && (
                  <div className="space-y-1 text-xs mt-2">
                    <div className="flex items-center gap-2">
                      {passwordRequirements.minLength ? (
                        <CheckCircle2 className="h-3 w-3 text-green-600" />
                      ) : (
                        <XCircle className="h-3 w-3 text-muted-foreground" />
                      )}
                      <span className={passwordRequirements.minLength ? "text-green-600" : "text-muted-foreground"}>
                        At least 8 characters
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {passwordRequirements.hasUpperCase ? (
                        <CheckCircle2 className="h-3 w-3 text-green-600" />
                      ) : (
                        <XCircle className="h-3 w-3 text-muted-foreground" />
                      )}
                      <span className={passwordRequirements.hasUpperCase ? "text-green-600" : "text-muted-foreground"}>
                        One uppercase letter
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {passwordRequirements.hasLowerCase ? (
                        <CheckCircle2 className="h-3 w-3 text-green-600" />
                      ) : (
                        <XCircle className="h-3 w-3 text-muted-foreground" />
                      )}
                      <span className={passwordRequirements.hasLowerCase ? "text-green-600" : "text-muted-foreground"}>
                        One lowercase letter
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {passwordRequirements.hasNumber ? (
                        <CheckCircle2 className="h-3 w-3 text-green-600" />
                      ) : (
                        <XCircle className="h-3 w-3 text-muted-foreground" />
                      )}
                      <span className={passwordRequirements.hasNumber ? "text-green-600" : "text-muted-foreground"}>
                        One number
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <Button type="submit" className="w-full h-11 text-base" size="lg" disabled={!isPasswordValid || loading}>
                {loading ? "Creating Account..." : "Submit Access Request"}
              </Button>
            </form>

            <div className="mt-6 p-4 bg-muted/50 rounded-lg">
              <p className="text-sm text-muted-foreground mb-2 font-medium">Enterprise Registration:</p>
              <div className="space-y-1 text-xs text-muted-foreground">
                <p>• Accounts are created by organization administrators</p>
                <p>• New organizations must be onboarded by GPHA admin</p>
                <p>• Contact your organization admin for account access</p>
              </div>
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-4 border-t pt-6">
            <p className="text-sm text-muted-foreground text-center">
              Already have an account?{" "}
              <button onClick={onNavigateLogin} className="text-primary font-semibold hover:underline">
                Sign in
              </button>
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}
