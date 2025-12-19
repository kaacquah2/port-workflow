import { type NextRequest, NextResponse } from "next/server"
import { getDocuments, getDocument, getDocumentsByReference, createDocument, verifyDocument, createAuditLog } from "@/lib/db/queries"
import { createClient } from "@/lib/supabase/server"
import { parsePagination, paginateData } from "@/lib/pagination"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const referenceId = searchParams.get("referenceId")
    const referenceType = searchParams.get("referenceType")
    const type = searchParams.get("type")
    const verified = searchParams.get("verified")
    const search = searchParams.get("search")

    let documents
    if (referenceId) {
      documents = await getDocumentsByReference(referenceId, referenceType || undefined)
    } else {
      documents = await getDocuments()
      if (referenceType) {
        documents = documents.filter((d) => d.referenceType === referenceType)
      }
    }

    // Apply additional filters
    if (type) {
      documents = documents.filter((d) => d.type === type)
    }
    if (verified !== null) {
      const isVerified = verified === "true"
      documents = documents.filter((d) => d.verified === isVerified)
    }
    if (search) {
      const searchLower = search.toLowerCase()
      documents = documents.filter(
        (d) =>
          d.name.toLowerCase().includes(searchLower) ||
          d.referenceId.toLowerCase().includes(searchLower)
      )
    }

    // Apply pagination
    const paginationParams = parsePagination(request)
    const result = paginateData(documents, paginationParams)

    return NextResponse.json({ success: true, ...result })
  } catch (error: any) {
    console.error("Error fetching documents:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, type, referenceId, referenceType, uploadedBy, url } = body

    if (!name || !referenceId || !referenceType || !uploadedBy) {
      return NextResponse.json({ success: false, error: "Missing required fields" }, { status: 400 })
    }

    const document = await createDocument({
      name,
      type: type || "pdf",
      referenceId,
      referenceType,
      uploadedBy,
      verified: false,
      url: url || `/documents/${name.replace(/\s+/g, "_").toLowerCase()}`,
    })

    // Create audit log
    await createAuditLog({
      userId: uploadedBy,
      userName: "User",
      action: "UPLOAD_DOCUMENT",
      entityType: "document",
      entityId: document.id,
      details: `Uploaded document ${name} for ${referenceType} ${referenceId}`,
      timestamp: new Date().toISOString(),
    })

    return NextResponse.json({
      success: true,
      message: "Document uploaded successfully",
      data: document,
    })
  } catch (error: any) {
    console.error("Error creating document:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")
    const body = await request.json()

    if (!id) {
      return NextResponse.json({ success: false, error: "Document ID required" }, { status: 400 })
    }

    const document = await verifyDocument(id, body.verified !== undefined ? body.verified : true)

    if (!document) {
      return NextResponse.json({ success: false, error: "Document not found" }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      message: "Document verification updated",
      data: document,
    })
  } catch (error: any) {
    console.error("Error updating document:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ success: false, error: "Document ID required" }, { status: 400 })
    }

    // Get document before deleting
    const document = await getDocument(id)

    if (!document) {
      return NextResponse.json({ success: false, error: "Document not found" }, { status: 404 })
    }

    // Delete from database
    const supabase = await createClient()
    const { error } = await supabase.from('documents').delete().eq('id', id)

    if (error) throw error

    return NextResponse.json({
      success: true,
      message: "Document deleted successfully",
      data: document,
    })
  } catch (error: any) {
    console.error("Error deleting document:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
