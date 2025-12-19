import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createDocument, createAuditLog } from "@/lib/db/queries"

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get("file") as File
    const referenceId = formData.get("referenceId") as string
    const referenceType = formData.get("referenceType") as string
    const uploadedBy = formData.get("uploadedBy") as string
    const documentType = formData.get("documentType") as string

    if (!file || !referenceId || !referenceType || !uploadedBy) {
      return NextResponse.json(
        { success: false, error: "Missing required fields" },
        { status: 400 }
      )
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { success: false, error: "File size exceeds 10MB limit" },
        { status: 400 }
      )
    }

    // Validate file type
    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/jpg",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ]
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { success: false, error: "File type not allowed" },
        { status: 400 }
      )
    }

    const supabase = await createClient()

    // Generate unique file name
    const timestamp = Date.now()
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_")
    const fileName = `${referenceType}/${referenceId}/${timestamp}_${sanitizedName}`

    // Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from("documents")
      .upload(fileName, file, {
        cacheControl: "3600",
        upsert: false,
      })

    if (uploadError) {
      console.error("Upload error:", uploadError)
      return NextResponse.json(
        { success: false, error: "Failed to upload file", details: uploadError.message },
        { status: 500 }
      )
    }

    // Get public URL
    const { data: urlData } = supabase.storage.from("documents").getPublicUrl(fileName)

    // Create document record in database
    const document = await createDocument({
      name: file.name,
      type: documentType || file.type.split("/")[1] || "pdf",
      referenceId,
      referenceType: referenceType as "vessel" | "cargo" | "approval",
      uploadedBy,
      url: urlData.publicUrl,
      verified: false,
    })

    // Create audit log
    await createAuditLog({
      userId: uploadedBy,
      userName: "User",
      action: "UPLOAD_DOCUMENT",
      entityType: "document",
      timestamp: new Date().toISOString(),
      entityId: document.id,
      details: `Uploaded document ${file.name} for ${referenceType} ${referenceId}`,
    })

    return NextResponse.json({
      success: true,
      message: "File uploaded successfully",
      data: {
        ...document,
        fileSize: file.size,
        fileType: file.type,
      },
    })
  } catch (error: any) {
    console.error("File upload error:", error)
    return NextResponse.json(
      { success: false, error: "File upload failed", details: error.message },
      { status: 500 }
    )
  }
}

// GET endpoint to retrieve file
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const fileName = searchParams.get("fileName")

  if (!fileName) {
    return NextResponse.json({ success: false, error: "File name required" }, { status: 400 })
  }

  try {
    const supabase = await createClient()
    const { data, error } = await supabase.storage.from("documents").download(fileName)

    if (error) {
      return NextResponse.json({ success: false, error: "File not found" }, { status: 404 })
    }

    const blob = await data.arrayBuffer()
    return new NextResponse(blob, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${fileName}"`,
      },
    })
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: "Failed to retrieve file", details: error.message },
      { status: 500 }
    )
  }
}

