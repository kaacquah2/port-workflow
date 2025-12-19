/**
 * Document Versioning System
 * Manages document versions, history, and change tracking
 */

export interface DocumentVersion {
  id: string
  documentId: string
  version: number
  fileName: string
  fileUrl: string
  fileSize: number
  mimeType: string
  uploadedBy: string
  uploadedAt: string
  changeDescription?: string
  isCurrent: boolean
  checksum: string // MD5 or SHA256 hash for integrity verification
  metadata?: Record<string, any>
}

export interface DocumentVersionHistory {
  documentId: string
  currentVersion: number
  versions: DocumentVersion[]
  totalVersions: number
}

/**
 * Document Version Manager
 */
export class DocumentVersionManager {
  /**
   * Create new document version
   */
  static createVersion(data: {
    documentId: string
    fileName: string
    fileUrl: string
    fileSize: number
    mimeType: string
    uploadedBy: string
    changeDescription?: string
    checksum: string
    metadata?: Record<string, any>
  }): DocumentVersion {
    return {
      id: `VER${Date.now()}`,
      documentId: data.documentId,
      version: 1, // Will be set by version manager
      fileName: data.fileName,
      fileUrl: data.fileUrl,
      fileSize: data.fileSize,
      mimeType: data.mimeType,
      uploadedBy: data.uploadedBy,
      uploadedAt: new Date().toISOString(),
      changeDescription: data.changeDescription,
      isCurrent: true,
      checksum: data.checksum,
      metadata: data.metadata,
    }
  }

  /**
   * Calculate file checksum (simplified - in production use crypto library)
   */
  static async calculateChecksum(file: File): Promise<string> {
    // In production, use Web Crypto API or crypto library
    // For now, return a mock checksum based on file name and size
    const buffer = await file.arrayBuffer()
    const hashBuffer = await crypto.subtle.digest("SHA-256", buffer)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("")
  }

  /**
   * Compare two document versions
   */
  static compareVersions(v1: DocumentVersion, v2: DocumentVersion): {
    changed: boolean
    differences: string[]
  } {
    const differences: string[] = []

    if (v1.fileSize !== v2.fileSize) {
      differences.push(`File size changed: ${v1.fileSize} → ${v2.fileSize} bytes`)
    }

    if (v1.checksum !== v2.checksum) {
      differences.push("File content changed (checksum mismatch)")
    }

    if (v1.fileName !== v2.fileName) {
      differences.push(`File name changed: ${v1.fileName} → ${v2.fileName}`)
    }

    return {
      changed: differences.length > 0,
      differences,
    }
  }

  /**
   * Get version history for a document
   */
  static getVersionHistory(versions: DocumentVersion[], documentId: string): DocumentVersionHistory {
    const docVersions = versions.filter((v) => v.documentId === documentId).sort((a, b) => b.version - a.version)
    const currentVersion = docVersions.find((v) => v.isCurrent)?.version || 0

    return {
      documentId,
      currentVersion,
      versions: docVersions,
      totalVersions: docVersions.length,
    }
  }

  /**
   * Restore a previous version
   */
  static restoreVersion(
    versions: DocumentVersion[],
    documentId: string,
    versionNumber: number
  ): DocumentVersion | null {
    const versionToRestore = versions.find(
      (v) => v.documentId === documentId && v.version === versionNumber
    )

    if (!versionToRestore) {
      return null
    }

    // Mark all versions as not current
    versions.forEach((v) => {
      if (v.documentId === documentId) {
        v.isCurrent = false
      }
    })

    // Create new version from restored one
    const restoredVersion: DocumentVersion = {
      ...versionToRestore,
      id: `VER${Date.now()}`,
      version: versions.filter((v) => v.documentId === documentId).length + 1,
      isCurrent: true,
      uploadedAt: new Date().toISOString(),
      changeDescription: `Restored from version ${versionNumber}`,
    }

    return restoredVersion
  }
}

