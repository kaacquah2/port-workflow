import { type NextRequest, NextResponse } from "next/server"
import { getUser, getUsers, getUserByEmail, createUser, updateUser, deleteUser } from "@/lib/db/queries"
import { withAuth, type AuthContext } from "@/lib/api-auth"

async function getUsersHandler(request: NextRequest, context: AuthContext) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")
  const organizationId = searchParams.get("organizationId")
  const role = searchParams.get("role")
  const status = searchParams.get("status")

  if (id) {
    const user = await getUser(id)
    if (!user) {
      return NextResponse.json({ success: false, error: "User not found" }, { status: 404 })
    }
    return NextResponse.json({ success: true, data: user })
  }

  let users = await getUsers()

  if (organizationId) {
    users = users.filter((u) => u.organizationId === organizationId)
  }
  if (role) {
    users = users.filter((u) => u.role === role)
  }
  if (status) {
    users = users.filter((u) => u.status === status)
  }

  return NextResponse.json({ success: true, data: users })
}

export const GET = withAuth(getUsersHandler)

async function createUserHandler(request: NextRequest, context: AuthContext) {
  // Only admins can create users
  if (context.userRole !== 'ADMIN') {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 403 })
  }

  const body = await request.json()
  const { name, email, phone, password, organizationId, role } = body

  if (!name || !email || !password || !organizationId || !role) {
    return NextResponse.json({ success: false, error: "Missing required fields" }, { status: 400 })
  }

  if (password.length < 8) {
    return NextResponse.json({ success: false, error: "Password must be at least 8 characters long" }, { status: 400 })
  }

  // Check if user with email already exists
  const existingUser = await getUserByEmail(email)
  if (existingUser) {
    return NextResponse.json({ success: false, error: "User with this email already exists" }, { status: 409 })
  }

  const user = await createUser({
    name,
    email,
    phone: phone || "",
    password,
    organizationId,
    role,
  })

  return NextResponse.json({
    success: true,
    message: "User created successfully",
    data: user,
  })
}

export const POST = withAuth(createUserHandler, ['canManageUsers'])

async function updateUserHandler(request: NextRequest, context: AuthContext) {
  // Only admins can update users
  if (context.userRole !== 'ADMIN') {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")
  const body = await request.json()

  if (!id) {
    return NextResponse.json({ success: false, error: "User ID required" }, { status: 400 })
  }

  const user = await updateUser(id, body)

  if (!user) {
    return NextResponse.json({ success: false, error: "User not found" }, { status: 404 })
  }

  return NextResponse.json({ success: true, message: "User updated successfully", data: user })
}

export const PATCH = withAuth(updateUserHandler, ['canManageUsers'])

async function deleteUserHandler(request: NextRequest, context: AuthContext) {
  // Only admins can delete users
  if (context.userRole !== 'ADMIN') {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")

  if (!id) {
    return NextResponse.json({ success: false, error: "User ID required" }, { status: 400 })
  }

  const user = await deleteUser(id)

  if (!user) {
    return NextResponse.json({ success: false, error: "User not found" }, { status: 404 })
  }

  return NextResponse.json({ success: true, message: "User deleted successfully", data: user })
}

export const DELETE = withAuth(deleteUserHandler, ['canManageUsers'])

