"use client"

import { Button } from "@/components/ui/button"
import { Ship, Anchor, Container, TrendingUp, Shield, Clock, ChevronRight } from "lucide-react"

interface HomePageProps {
  onNavigateLogin: () => void
  onNavigateSignup: () => void
}

export function HomePage({ onNavigateLogin, onNavigateSignup }: HomePageProps) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      {/* Header Navigation */}
      <header className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 p-2.5 rounded-lg">
              <Ship className="h-7 w-7 text-primary" />
            </div>
            <div>
              <h1 className="font-bold text-xl tracking-tight">GPHA IPOAWS</h1>
              <p className="text-xs text-muted-foreground">Integrated Port Operations & Approval Workflow System</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" onClick={onNavigateLogin}>
              Sign In
            </Button>
            <Button onClick={onNavigateSignup}>Get Started</Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16 md:py-24">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="inline-block">
              <span className="bg-primary/10 text-primary text-sm font-semibold px-3 py-1 rounded-full">
                Ghana Ports & Harbours Authority
              </span>
            </div>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-balance">
              Streamline Port Operations with Digital Excellence
            </h2>
            <p className="text-lg text-muted-foreground text-pretty leading-relaxed">
              Transform your port management with our integrated workflow system. Manage vessels, cargo, approvals, and
              compliance seamlessly in one powerful platform.
            </p>
            <div className="flex flex-wrap gap-3 pt-4">
              <Button size="lg" onClick={onNavigateSignup} className="group">
                Get Started
                <ChevronRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
              <Button size="lg" variant="outline" onClick={onNavigateLogin}>
                Sign In to Portal
              </Button>
            </div>
          </div>
          <div className="relative">
            <div className="aspect-[4/3] bg-gradient-to-br from-primary/20 via-primary/10 to-primary/5 rounded-2xl border shadow-2xl overflow-hidden">
              <div className="absolute inset-0 flex items-center justify-center">
                <Container className="h-32 w-32 text-primary/40" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-16 md:py-20">
        <div className="text-center mb-12">
          <h3 className="text-3xl md:text-4xl font-bold mb-4">Comprehensive Port Management Features</h3>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto text-pretty">
            Everything you need to manage port operations efficiently and transparently
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-card border rounded-lg p-6 hover:shadow-lg transition-shadow">
            <div className="bg-blue-500/10 p-3 rounded-lg w-fit mb-4">
              <Ship className="h-6 w-6 text-blue-600" />
            </div>
            <h4 className="font-semibold text-lg mb-2">Vessel Management</h4>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Track vessel arrivals, manage berth assignments, and monitor port activities in real-time with
              comprehensive vessel tracking.
            </p>
          </div>

          <div className="bg-card border rounded-lg p-6 hover:shadow-lg transition-shadow">
            <div className="bg-green-500/10 p-3 rounded-lg w-fit mb-4">
              <Container className="h-6 w-6 text-green-600" />
            </div>
            <h4 className="font-semibold text-lg mb-2">Cargo Processing</h4>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Streamline cargo inspection, documentation verification, and clearance processes with automated workflow
              management.
            </p>
          </div>

          <div className="bg-card border rounded-lg p-6 hover:shadow-lg transition-shadow">
            <div className="bg-orange-500/10 p-3 rounded-lg w-fit mb-4">
              <Clock className="h-6 w-6 text-orange-600" />
            </div>
            <h4 className="font-semibold text-lg mb-2">Approval Workflows</h4>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Multi-level approval system with automated routing, notifications, and status tracking for complete
              transparency.
            </p>
          </div>

          <div className="bg-card border rounded-lg p-6 hover:shadow-lg transition-shadow">
            <div className="bg-purple-500/10 p-3 rounded-lg w-fit mb-4">
              <Shield className="h-6 w-6 text-purple-600" />
            </div>
            <h4 className="font-semibold text-lg mb-2">Compliance & Security</h4>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Ensure regulatory compliance with built-in security checks, audit trails, and role-based access control.
            </p>
          </div>

          <div className="bg-card border rounded-lg p-6 hover:shadow-lg transition-shadow">
            <div className="bg-red-500/10 p-3 rounded-lg w-fit mb-4">
              <TrendingUp className="h-6 w-6 text-red-600" />
            </div>
            <h4 className="font-semibold text-lg mb-2">Analytics & Reports</h4>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Generate comprehensive reports and analytics on port performance, revenue, and operational efficiency.
            </p>
          </div>

          <div className="bg-card border rounded-lg p-6 hover:shadow-lg transition-shadow">
            <div className="bg-cyan-500/10 p-3 rounded-lg w-fit mb-4">
              <Anchor className="h-6 w-6 text-cyan-600" />
            </div>
            <h4 className="font-semibold text-lg mb-2">Real-Time Monitoring</h4>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Monitor all port activities in real-time with live dashboards, notifications, and status updates.
            </p>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-16 md:py-20">
        <div className="bg-primary/5 border rounded-2xl p-8 md:p-12 text-center">
          <h3 className="text-3xl md:text-4xl font-bold mb-4">Ready to modernize your port operations?</h3>
          <p className="text-muted-foreground text-lg mb-8 max-w-2xl mx-auto text-pretty">
            Join GPHA in digitizing port management for improved efficiency, transparency, and service delivery.
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Button size="lg" onClick={onNavigateSignup}>
              Create Account
            </Button>
            <Button size="lg" variant="outline" onClick={onNavigateLogin}>
              Sign In
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t mt-16">
        <div className="container mx-auto px-4 py-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <Ship className="h-5 w-5 text-primary" />
              <span className="font-semibold">GPHA IPOAWS</span>
            </div>
            <p className="text-sm text-muted-foreground text-center">
              © 2025 Ghana Ports & Harbours Authority. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
