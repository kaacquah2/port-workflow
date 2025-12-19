import { type NextRequest, NextResponse } from "next/server"
import { getOrganization, getOrganizations, createOrganization, updateOrganization } from "@/lib/db/queries"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")
  const type = searchParams.get("type")
  const status = searchParams.get("status")

  if (id) {
    const organization = await getOrganization(id)
    if (!organization) {
      return NextResponse.json({ success: false, error: "Organization not found" }, { status: 404 })
    }
    return NextResponse.json({ success: true, data: organization })
  }

  let organizations = await getOrganizations()

  if (type) {
    organizations = organizations.filter((o) => o.type === type)
  }
  if (status) {
    organizations = organizations.filter((o) => o.status === status)
  }

  return NextResponse.json({ success: true, data: organizations })
}

export async function POST(request: NextRequest) {
  const body = await request.json()
  const { name, type, registrationNumber, contactEmail, contactPhone } = body

  if (!name || !type || !registrationNumber) {
    return NextResponse.json({ success: false, error: "Missing required fields" }, { status: 400 })
  }

    const organization = await createOrganization({
    name,
    type,
    registrationNumber,
    status: "active",
    contactEmail: contactEmail || "",
    contactPhone: contactPhone || "",
  })

  return NextResponse.json({
    success: true,
    message: "Organization created successfully",
    data: organization,
  })
}

export async function PATCH(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")
  const body = await request.json()

  if (!id) {
    return NextResponse.json({ success: false, error: "Organization ID required" }, { status: 400 })
  }

  const organization = await updateOrganization(id, body)

  if (!organization) {
    return NextResponse.json({ success: false, error: "Organization not found" }, { status: 404 })
  }

  return NextResponse.json({ success: true, message: "Organization updated successfully", data: organization })
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")

  if (!id) {
    return NextResponse.json({ success: false, error: "Organization ID required" }, { status: 400 })
  }

  const organization = await getOrganization(id)
  if (!organization) {
    return NextResponse.json({ success: false, error: "Organization not found" }, { status: 404 })
  }
  
  // Delete organization from database
  const supabase = await createClient()
  const { error } = await supabase
    .from('organizations')
    .delete()
    .eq('id', id)
  
  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true, message: "Organization deleted successfully", data: organization })
}

