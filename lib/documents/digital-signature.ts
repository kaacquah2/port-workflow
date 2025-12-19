/**
 * Digital Signature System
 * Manages digital signatures for documents
 */

export type SignatureStatus = "unsigned" | "pending" | "signed" | "invalid" | "expired"

export interface DigitalSignature {
  id: string
  documentId: string
  documentVersion: number
  signerId: string
  signerName: string
  signerRole: string
  signatureMethod: "electronic" | "digital_certificate" | "biometric"
  signatureData: string // Base64 encoded signature or certificate
  signedAt: string
  expiresAt?: string
  ipAddress?: string
  userAgent?: string
  certificateInfo?: {
    issuer: string
    serialNumber: string
    validFrom: string
    validTo: string
  }
  verificationStatus: SignatureStatus
  verifiedAt?: string
  verifiedBy?: string
}

export interface SignatureRequest {
  id: string
  documentId: string
  requestedBy: string
  requestedAt: string
  signers: Array<{
    signerId: string
    signerName: string
    signerRole: string
    required: boolean
    signed: boolean
    signedAt?: string
  }>
  status: "pending" | "partially_signed" | "completed" | "expired" | "cancelled"
  expiresAt?: string
  message?: string
}

/**
 * Digital Signature Manager
 */
export class DigitalSignatureManager {
  /**
   * Create signature request
   */
  static createSignatureRequest(data: {
    documentId: string
    requestedBy: string
    signers: Array<{
      signerId: string
      signerName: string
      signerRole: string
      required: boolean
    }>
    expiresAt?: string
    message?: string
  }): SignatureRequest {
    return {
      id: `SIGREQ${Date.now()}`,
      documentId: data.documentId,
      requestedBy: data.requestedBy,
      requestedAt: new Date().toISOString(),
      signers: data.signers.map((s) => ({
        ...s,
        signed: false,
      })),
      status: "pending",
      expiresAt: data.expiresAt,
      message: data.message,
    }
  }

  /**
   * Sign document
   */
  static signDocument(data: {
    documentId: string
    documentVersion: number
    signerId: string
    signerName: string
    signerRole: string
    signatureMethod: "electronic" | "digital_certificate" | "biometric"
    signatureData: string
    ipAddress?: string
    userAgent?: string
    certificateInfo?: DigitalSignature["certificateInfo"]
  }): DigitalSignature {
    return {
      id: `SIG${Date.now()}`,
      documentId: data.documentId,
      documentVersion: data.documentVersion,
      signerId: data.signerId,
      signerName: data.signerName,
      signerRole: data.signerRole,
      signatureMethod: data.signatureMethod,
      signatureData: data.signatureData,
      signedAt: new Date().toISOString(),
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
      certificateInfo: data.certificateInfo,
      verificationStatus: "pending",
    }
  }

  /**
   * Verify signature
   */
  static verifySignature(signature: DigitalSignature): {
    valid: boolean
    status: SignatureStatus
    reason?: string
  } {
    // Check if signature has expired
    if (signature.expiresAt && new Date(signature.expiresAt) < new Date()) {
      return {
        valid: false,
        status: "expired",
        reason: "Signature has expired",
      }
    }

    // Check certificate validity if present
    if (signature.certificateInfo) {
      const now = new Date()
      const validFrom = new Date(signature.certificateInfo.validFrom)
      const validTo = new Date(signature.certificateInfo.validTo)

      if (now < validFrom || now > validTo) {
        return {
          valid: false,
          status: "invalid",
          reason: "Certificate is not valid for the current date",
        }
      }
    }

    // In production, verify signature against document hash
    // For now, assume valid if no errors
    return {
      valid: true,
      status: "signed",
    }
  }

  /**
   * Check if document is fully signed
   */
  static isDocumentFullySigned(
    signatureRequest: SignatureRequest,
    signatures: DigitalSignature[]
  ): boolean {
    const requiredSigners = signatureRequest.signers.filter((s) => s.required)
    const signedCount = signatures.filter((s) => {
      const signer = signatureRequest.signers.find((req) => req.signerId === s.signerId)
      return signer && signer.required
    }).length

    return requiredSigners.length > 0 && signedCount === requiredSigners.length
  }

  /**
   * Get signature status for document
   */
  static getDocumentSignatureStatus(
    signatureRequest: SignatureRequest | null,
    signatures: DigitalSignature[]
  ): SignatureStatus {
    if (!signatureRequest) {
      return "unsigned"
    }

    if (signatureRequest.status === "expired" || signatureRequest.status === "cancelled") {
      return "invalid"
    }

    if (this.isDocumentFullySigned(signatureRequest, signatures)) {
      return "signed"
    }

    if (signatures.length > 0) {
      return "pending"
    }

    return "unsigned"
  }
}

