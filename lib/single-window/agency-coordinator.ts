/**
 * Single Window / Multi-Agency Coordination Module
 * Coordinates with multiple government agencies for trade facilitation
 */

export type AgencyType = 
  | "customs"
  | "port_authority"
  | "immigration"
  | "health"
  | "agriculture"
  | "standards"
  | "police"
  | "other"

export interface Agency {
  id: string
  name: string
  type: AgencyType
  apiEndpoint?: string
  contactEmail?: string
  contactPhone?: string
  status: "active" | "inactive"
}

export interface AgencyRequest {
  id: string
  referenceId: string
  referenceType: "vessel" | "cargo" | "customs"
  agencyId: string
  agencyName: string
  requestType: "clearance" | "inspection" | "verification" | "approval"
  status: "pending" | "submitted" | "approved" | "rejected" | "under_review"
  submittedAt?: string
  respondedAt?: string
  response?: string
  documents?: string[]
  notes?: string
}

export interface SingleWindowSubmission {
  id: string
  referenceId: string
  referenceType: "vessel" | "cargo" | "customs"
  agencies: string[] // Agency IDs
  status: "draft" | "submitted" | "processing" | "completed" | "rejected"
  submittedAt?: string
  completedAt?: string
  responses: Record<string, AgencyRequest> // Agency ID -> Response
}

/**
 * Single Window Coordinator
 */
export class SingleWindowCoordinator {
  private static agencies: Agency[] = [
    {
      id: "AGY001",
      name: "Ghana Revenue Authority - Customs",
      type: "customs",
      status: "active",
    },
    {
      id: "AGY002",
      name: "Ghana Ports and Harbours Authority",
      type: "port_authority",
      status: "active",
    },
    {
      id: "AGY003",
      name: "Ghana Immigration Service",
      type: "immigration",
      status: "active",
    },
    {
      id: "AGY004",
      name: "Ghana Standards Authority",
      type: "standards",
      status: "active",
    },
    {
      id: "AGY005",
      name: "Ministry of Food and Agriculture",
      type: "agriculture",
      status: "active",
    },
  ]

  /**
   * Submit to single window (multiple agencies)
   */
  static submitToSingleWindow(data: {
    referenceId: string
    referenceType: SingleWindowSubmission["referenceType"]
    agencies: string[]
    documents?: string[]
  }): SingleWindowSubmission {
    const submission: SingleWindowSubmission = {
      id: `SW${Date.now()}`,
      referenceId: data.referenceId,
      referenceType: data.referenceType,
      agencies: data.agencies,
      status: "submitted",
      submittedAt: new Date().toISOString(),
      responses: {},
    }

    // Create agency requests
    data.agencies.forEach((agencyId) => {
      const agency = this.agencies.find((a) => a.id === agencyId)
      if (agency) {
        const request: AgencyRequest = {
          id: `REQ${Date.now()}-${agencyId}`,
          referenceId: data.referenceId,
          referenceType: data.referenceType,
          agencyId: agency.id,
          agencyName: agency.name,
          requestType: this.determineRequestType(agency.type, data.referenceType),
          status: "submitted",
          submittedAt: new Date().toISOString(),
          documents: data.documents,
        }
        submission.responses[agencyId] = request
      }
    })

    return submission
  }

  /**
   * Determine request type based on agency and reference type
   */
  private static determineRequestType(
    agencyType: AgencyType,
    referenceType: SingleWindowSubmission["referenceType"]
  ): AgencyRequest["requestType"] {
    if (agencyType === "customs") return "clearance"
    if (agencyType === "standards" || agencyType === "health" || agencyType === "agriculture") return "inspection"
    if (agencyType === "immigration") return "verification"
    return "approval"
  }

  /**
   * Get all agencies
   */
  static getAgencies(): Agency[] {
    return this.agencies
  }

  /**
   * Get agency by type
   */
  static getAgencyByType(type: AgencyType): Agency | undefined {
    return this.agencies.find((a) => a.type === type && a.status === "active")
  }

  /**
   * Update agency request status
   */
  static updateAgencyRequest(
    submission: SingleWindowSubmission,
    agencyId: string,
    status: AgencyRequest["status"],
    response?: string
  ): SingleWindowSubmission {
    const request = submission.responses[agencyId]
    if (request) {
      request.status = status
      request.respondedAt = new Date().toISOString()
      if (response) {
        request.response = response
      }
    }

    // Update overall submission status
    const allResponses = Object.values(submission.responses)
    if (allResponses.every((r) => r.status === "approved")) {
      submission.status = "completed"
      submission.completedAt = new Date().toISOString()
    } else if (allResponses.some((r) => r.status === "rejected")) {
      submission.status = "rejected"
    } else if (allResponses.some((r) => r.status === "under_review" || r.status === "submitted")) {
      submission.status = "processing"
    }

    return submission
  }
}

