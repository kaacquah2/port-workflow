import { type NextRequest, NextResponse } from "next/server"
import { DigitalSignatureManager, type DigitalSignature, type SignatureRequest } from "@/lib/documents/digital-signature"

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const documentId = searchParams.get("documentId")

  if (!documentId) {
    return NextResponse.json({ success: false, error: "Document ID required" }, { status: 400 })
  }

  // In production, get signatures from database
  const signatures: DigitalSignature[] = []
  const signatureRequest: SignatureRequest | null = null

  const status = DigitalSignatureManager.getDocumentSignatureStatus(signatureRequest, signatures)

  return NextResponse.json({
    success: true,
    data: {
      signatures,
      status,
      fullySigned: signatureRequest ? DigitalSignatureManager.isDocumentFullySigned(signatureRequest, signatures) : false,
    },
  })
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action, ...data } = body

    if (action === "create_request") {
      const { documentId, requestedBy, signers, expiresAt, message } = data
      const request = DigitalSignatureManager.createSignatureRequest({
        documentId,
        requestedBy,
        signers,
        expiresAt,
        message,
      })
      return NextResponse.json({ success: true, data: request })
    }

    if (action === "sign") {
      const signature = DigitalSignatureManager.signDocument(data)
      const verification = DigitalSignatureManager.verifySignature(signature)
      return NextResponse.json({ success: true, data: { signature, verification } })
    }

    return NextResponse.json({ success: false, error: "Invalid action" }, { status: 400 })
  } catch (error: any) {
    console.error("Signature error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Signature operation failed",
        details: error.message,
      },
      { status: 500 }
    )
  }
}

