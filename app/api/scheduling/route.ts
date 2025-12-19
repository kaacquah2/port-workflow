import { type NextRequest, NextResponse } from "next/server"
import { AutomatedScheduler, type ScheduledTask } from "@/lib/scheduling/automated-scheduler"

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")

  if (id) {
    const task = AutomatedScheduler.getTask(id)
    if (!task) {
      return NextResponse.json({ success: false, error: "Task not found" }, { status: 404 })
    }
    return NextResponse.json({ success: true, data: task })
  }

  const tasks = AutomatedScheduler.getTasks()
  return NextResponse.json({ success: true, data: tasks })
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, description, type, schedule, taskType, taskConfig, createdBy } = body

    if (!name || !type || !schedule || !taskType || !createdBy) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields",
        },
        { status: 400 }
      )
    }

    const task = AutomatedScheduler.createTask({
      name,
      description,
      type,
      schedule,
      taskType,
      taskConfig: taskConfig || {},
      status: "active",
      createdBy,
    })

    return NextResponse.json({
      success: true,
      message: "Scheduled task created",
      data: task,
    })
  } catch (error: any) {
    console.error("Scheduling error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to create scheduled task",
        details: error.message,
      },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")
  const body = await request.json()

  if (!id) {
    return NextResponse.json({ success: false, error: "Task ID required" }, { status: 400 })
  }

  const updated = AutomatedScheduler.updateTask(id, body)
  if (!updated) {
    return NextResponse.json({ success: false, error: "Task not found" }, { status: 404 })
  }

  return NextResponse.json({ success: true, data: updated })
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")

  if (!id) {
    return NextResponse.json({ success: false, error: "Task ID required" }, { status: 400 })
  }

  const deleted = AutomatedScheduler.deleteTask(id)
  if (!deleted) {
    return NextResponse.json({ success: false, error: "Task not found" }, { status: 404 })
  }

  return NextResponse.json({ success: true, message: "Task deleted successfully" })
}

