"use client"

import type { User } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Workflow, CheckCircle2, Circle, AlertCircle, Play } from "lucide-react"
import { useState, useEffect } from "react"

interface WorkflowsPageProps {
  user: User
}

export function WorkflowsPage({ user }: WorkflowsPageProps) {
  const [workflows, setWorkflows] = useState<any[]>([])
  const [n8nWorkflows, setN8nWorkflows] = useState<any[]>([])
  const [n8nExecutions, setN8nExecutions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [n8nConnected, setN8nConnected] = useState(false)

  useEffect(() => {
    fetchWorkflows()
    fetchN8nWorkflows()
  }, [])

  const fetchWorkflows = async () => {
    const response = await fetch("/api/workflows")
    const result = await response.json()
    if (result.success) {
      setWorkflows(result.data)
    }
    setLoading(false)
  }

  const fetchN8nWorkflows = async () => {
    try {
      const response = await fetch("/api/n8n/workflows")
      const result = await response.json()
      if (result.success) {
        setN8nWorkflows(result.data || [])
        setN8nConnected(true)
      }
    } catch (error) {
      console.error("n8n not connected:", error)
      setN8nConnected(false)
    }

    // Fetch recent executions
    try {
      const execResponse = await fetch("/api/n8n/workflows?executions=true&limit=5")
      const execResult = await execResponse.json()
      if (execResult.success) {
        setN8nExecutions(execResult.data || [])
      }
    } catch (error) {
      console.error("Failed to fetch n8n executions:", error)
    }
  }

  const getStepIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle2 className="h-5 w-5 text-green-500" />
      case "in_progress":
        return <Play className="h-5 w-5 text-blue-500" />
      case "failed":
        return <AlertCircle className="h-5 w-5 text-destructive" />
      default:
        return <Circle className="h-5 w-5 text-muted-foreground" />
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64">Loading workflows...</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold">Automated Workflows</h2>
        <p className="text-muted-foreground mt-1">Track and manage automated port operations processes</p>
      </div>

      {/* Workflows */}
      <div className="space-y-4">
        {workflows.map((workflow) => (
          <Card key={workflow.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Workflow className="h-5 w-5 text-primary" />
                  <div>
                    <CardTitle className="text-lg capitalize">{workflow.type.replace("_", " ")}</CardTitle>
                    <p className="text-sm text-muted-foreground">Entity ID: {workflow.entityId}</p>
                  </div>
                </div>
                <Badge
                  variant={
                    workflow.status === "completed"
                      ? "default"
                      : workflow.status === "failed"
                        ? "destructive"
                        : "secondary"
                  }
                >
                  {workflow.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {workflow.steps.map((step: any, index: number) => (
                  <div key={step.id} className="flex items-start gap-3">
                    <div className="flex flex-col items-center">
                      {getStepIcon(step.status)}
                      {index < workflow.steps.length - 1 && <div className="w-0.5 h-8 bg-border mt-1" />}
                    </div>
                    <div className="flex-1 pb-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium">{step.name}</span>
                        {step.automatedAction && <Badge variant="outline">Automated</Badge>}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {step.completedBy && (
                          <span>
                            Completed by: {step.completedBy === "system" ? "Automated System" : step.completedBy}
                          </span>
                        )}
                        {step.assignedTo && !step.completedBy && <span>Assigned to: {step.assignedTo}</span>}
                      </div>
                      {step.completedAt && (
                        <div className="text-xs text-muted-foreground mt-1">
                          {new Date(step.completedAt).toLocaleString()}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {workflow.status === "completed" && workflow.completedAt && (
                <div className="mt-4 p-3 bg-green-500/10 border border-green-500/20 rounded text-sm">
                  <strong>Workflow completed</strong> on {new Date(workflow.completedAt).toLocaleString()}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* n8n Integration Status */}
      <Card className={n8nConnected ? "border-green-500/20 bg-green-500/5" : "border-yellow-500/20 bg-yellow-500/5"}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Workflow className="h-5 w-5 text-primary" />
            n8n Integration Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              {n8nConnected ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <span className="font-medium">n8n Docker Connected</span>
                  <Badge variant="default" className="ml-2">
                    {n8nWorkflows.length} Workflows Available
                  </Badge>
                </>
              ) : (
                <>
                  <AlertCircle className="h-5 w-5 text-yellow-500" />
                  <span className="font-medium">n8n Docker Not Connected</span>
                  <Badge variant="outline" className="ml-2">
                    Check Configuration
                  </Badge>
                </>
              )}
            </div>

            {n8nConnected && n8nWorkflows.length > 0 && (
              <div>
                <p className="text-sm font-medium mb-2">Available n8n Workflows:</p>
                <div className="space-y-1">
                  {n8nWorkflows.slice(0, 5).map((wf: any) => (
                    <div key={wf.id} className="text-sm text-muted-foreground flex items-center gap-2">
                      <CheckCircle2 className="h-3 w-3 text-green-500" />
                      {wf.name || wf.id}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {n8nExecutions.length > 0 && (
              <div>
                <p className="text-sm font-medium mb-2">Recent n8n Executions:</p>
                <div className="space-y-2">
                  {n8nExecutions.map((exec: any) => (
                    <div key={exec.id} className="text-xs p-2 bg-muted rounded">
                      <div className="flex items-center justify-between">
                        <span>{exec.workflowId || "Unknown Workflow"}</span>
                        <Badge variant={exec.finished ? "default" : "secondary"} className="text-xs">
                          {exec.finished ? "Completed" : "Running"}
                        </Badge>
                      </div>
                      {exec.startedAt && (
                        <p className="text-muted-foreground mt-1">
                          Started: {new Date(exec.startedAt).toLocaleString()}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!n8nConnected && (
              <div className="text-sm text-muted-foreground">
                <p className="mb-2">To connect n8n Docker:</p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Start n8n Docker: <code className="bg-muted px-1 rounded">docker-compose up -d</code></li>
                  <li>Configure environment variables in <code className="bg-muted px-1 rounded">.env.local</code></li>
                  <li>Import workflows from <code className="bg-muted px-1 rounded">n8n-workflows/</code></li>
                </ol>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Info Card */}
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Workflow className="h-5 w-5 text-primary" />
            Automated Workflow Engine
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            The system automatically executes predefined workflows for vessel clearance, cargo inspection, customs
            clearance, and payment processing. Manual steps require approval from designated roles, while automated
            steps execute instantly.
          </p>
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              <span>Automated document verification</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              <span>Intelligent berth assignment</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              <span>Real-time notification dispatch</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              <span>Auto-approval for low-risk entries</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              <span>n8n workflow automation integration</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
