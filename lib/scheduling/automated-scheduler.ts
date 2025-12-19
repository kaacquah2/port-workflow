/**
 * Automated Scheduling System
 * Manages scheduled tasks, workflows, and automated operations
 */

export type ScheduleType = 
  | "one_time"
  | "daily"
  | "weekly"
  | "monthly"
  | "custom"
  | "cron"

export type ScheduleStatus = "active" | "paused" | "completed" | "failed"

export interface ScheduledTask {
  id: string
  name: string
  description?: string
  type: ScheduleType
  schedule: string // Cron expression or date/time
  taskType: "workflow" | "notification" | "report" | "cleanup" | "backup" | "custom"
  taskConfig: Record<string, any>
  status: ScheduleStatus
  lastRun?: string
  nextRun?: string
  runCount: number
  successCount: number
  failureCount: number
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface ScheduleExecution {
  id: string
  taskId: string
  startedAt: string
  completedAt?: string
  status: "running" | "completed" | "failed"
  result?: any
  error?: string
  duration?: number // milliseconds
}

/**
 * Automated Scheduler
 */
export class AutomatedScheduler {
  private static tasks: ScheduledTask[] = []
  private static executions: ScheduleExecution[] = []
  private static intervalId: NodeJS.Timeout | null = null

  /**
   * Create scheduled task
   */
  static createTask(task: Omit<ScheduledTask, "id" | "createdAt" | "updatedAt" | "runCount" | "successCount" | "failureCount">): ScheduledTask {
    const newTask: ScheduledTask = {
      ...task,
      id: `SCHED${Date.now()}`,
      runCount: 0,
      successCount: 0,
      failureCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    // Calculate next run time
    newTask.nextRun = this.calculateNextRun(newTask)

    this.tasks.push(newTask)
    this.startScheduler()
    return newTask
  }

  /**
   * Calculate next run time
   */
  private static calculateNextRun(task: ScheduledTask): string {
    const now = new Date()

    switch (task.type) {
      case "one_time":
        return task.schedule // ISO date string
      case "daily":
        const tomorrow = new Date(now)
        tomorrow.setDate(tomorrow.getDate() + 1)
        tomorrow.setHours(parseInt(task.schedule) || 0, 0, 0, 0)
        return tomorrow.toISOString()
      case "weekly":
        const nextWeek = new Date(now)
        nextWeek.setDate(nextWeek.getDate() + 7)
        return nextWeek.toISOString()
      case "monthly":
        const nextMonth = new Date(now)
        nextMonth.setMonth(nextMonth.getMonth() + 1)
        return nextMonth.toISOString()
      default:
        return new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString()
    }
  }

  /**
   * Start scheduler
   */
  static startScheduler(): void {
    if (this.intervalId) return

    // Check every minute for tasks to run
    this.intervalId = setInterval(() => {
      this.checkAndRunTasks()
    }, 60000) // 1 minute

    // Also check immediately
    this.checkAndRunTasks()
  }

  /**
   * Stop scheduler
   */
  static stopScheduler(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId)
      this.intervalId = null
    }
  }

  /**
   * Check and run tasks
   */
  private static async checkAndRunTasks(): Promise<void> {
    const now = new Date()

    for (const task of this.tasks) {
      if (task.status !== "active") continue
      if (!task.nextRun) continue

      const nextRun = new Date(task.nextRun)
      if (nextRun <= now) {
        await this.executeTask(task)
      }
    }
  }

  /**
   * Execute task
   */
  private static async executeTask(task: ScheduledTask): Promise<void> {
    const execution: ScheduleExecution = {
      id: `EXEC${Date.now()}`,
      taskId: task.id,
      startedAt: new Date().toISOString(),
      status: "running",
    }

    this.executions.push(execution)

    try {
      // Execute based on task type
      let result: any

      switch (task.taskType) {
        case "workflow":
          result = await this.executeWorkflow(task.taskConfig)
          break
        case "notification":
          result = await this.sendNotification(task.taskConfig)
          break
        case "report":
          result = await this.generateReport(task.taskConfig)
          break
        case "cleanup":
          result = await this.runCleanup(task.taskConfig)
          break
        case "backup":
          result = await this.runBackup(task.taskConfig)
          break
        default:
          result = { success: true, message: "Task executed" }
      }

      execution.status = "completed"
      execution.completedAt = new Date().toISOString()
      execution.result = result
      execution.duration = new Date(execution.completedAt).getTime() - new Date(execution.startedAt).getTime()

      task.runCount++
      task.successCount++
      task.lastRun = execution.completedAt
      task.nextRun = this.calculateNextRun(task)
      task.updatedAt = new Date().toISOString()
    } catch (error: any) {
      execution.status = "failed"
      execution.completedAt = new Date().toISOString()
      execution.error = error.message
      execution.duration = new Date(execution.completedAt).getTime() - new Date(execution.startedAt).getTime()

      task.runCount++
      task.failureCount++
      task.lastRun = execution.completedAt
      task.updatedAt = new Date().toISOString()
    }
  }

  /**
   * Execute workflow
   */
  private static async executeWorkflow(config: Record<string, any>): Promise<any> {
    // Trigger n8n workflow or internal workflow
    console.log(`[Scheduler] Executing workflow: ${config.workflowId}`)
    return { success: true, workflowId: config.workflowId }
  }

  /**
   * Send notification
   */
  private static async sendNotification(config: Record<string, any>): Promise<any> {
    console.log(`[Scheduler] Sending notification: ${config.type}`)
    return { success: true, notificationType: config.type }
  }

  /**
   * Generate report
   */
  private static async generateReport(config: Record<string, any>): Promise<any> {
    console.log(`[Scheduler] Generating report: ${config.reportType}`)
    return { success: true, reportType: config.reportType }
  }

  /**
   * Run cleanup
   */
  private static async runCleanup(config: Record<string, any>): Promise<any> {
    console.log(`[Scheduler] Running cleanup: ${config.type}`)
    return { success: true, cleanupType: config.type }
  }

  /**
   * Run backup
   */
  private static async runBackup(config: Record<string, any>): Promise<any> {
    console.log(`[Scheduler] Running backup: ${config.type}`)
    return { success: true, backupType: config.type }
  }

  /**
   * Get all tasks
   */
  static getTasks(): ScheduledTask[] {
    return this.tasks
  }

  /**
   * Get task by ID
   */
  static getTask(id: string): ScheduledTask | undefined {
    return this.tasks.find((t) => t.id === id)
  }

  /**
   * Update task
   */
  static updateTask(id: string, updates: Partial<ScheduledTask>): ScheduledTask | null {
    const task = this.tasks.find((t) => t.id === id)
    if (task) {
      Object.assign(task, updates)
      task.updatedAt = new Date().toISOString()
      if (updates.schedule || updates.type) {
        task.nextRun = this.calculateNextRun(task)
      }
      return task
    }
    return null
  }

  /**
   * Delete task
   */
  static deleteTask(id: string): boolean {
    const index = this.tasks.findIndex((t) => t.id === id)
    if (index !== -1) {
      this.tasks.splice(index, 1)
      return true
    }
    return false
  }

  /**
   * Get execution history
   */
  static getExecutionHistory(taskId?: string): ScheduleExecution[] {
    if (taskId) {
      return this.executions.filter((e) => e.taskId === taskId)
    }
    return this.executions
  }
}

