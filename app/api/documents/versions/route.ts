import { type NextRequest, NextResponse } from "next/server"
import { DocumentVersionManager, type DocumentVersion } from "@/lib/documents/document-versioning"

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const documentId = searchParams.get("documentId")

  if (!documentId) {
    return NextResponse.json({ success: false, error: "Document ID required" }, { status: 400 })
  }

  // In production, get versions from database
  // For now, return mock data
  const versions: DocumentVersion[] = []

  const history = DocumentVersionManager.getVersionHistory(versions, documentId)

  return NextResponse.json({
    success: true,
    data: history,
  })
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { documentId, fileName, fileUrl, fileSize, mimeType, uploadedBy, changeDescription, checksum, metadata } = body

    if (!documentId || !fileName || !fileUrl || !uploadedBy) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields",
        },
        { status: 400 }
      )
    }

    const version = DocumentVersionManager.createVersion({
      documentId,
      fileName,
      fileUrl,
      fileSize: fileSize || 0,
      mimeType: mimeType || "application/octet-stream",
      uploadedBy,
      changeDescription,
      checksum: checksum || "",
      metadata,
    })

    // In production, save to database
    // mockDb.createDocumentVersion(version)

    return NextResponse.json({
      success: true,
      message: "Document version created",
      data: version,
    })
  } catch (error: any) {
    console.error("Version creation error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to create document version",
        details: error.message,
      },
      { status: 500 }
    )
  }
}

