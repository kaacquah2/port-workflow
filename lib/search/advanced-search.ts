/**
 * Advanced Search and Filtering System
 * Provides unified search across all entities with filters
 */

export type SearchEntityType = 
  | "vessel"
  | "cargo"
  | "container"
  | "customs"
  | "invoice"
  | "payment"
  | "document"
  | "user"
  | "organization"
  | "all"

export interface SearchFilter {
  field: string
  operator: "equals" | "contains" | "startsWith" | "endsWith" | "greaterThan" | "lessThan" | "between" | "in"
  value: any
  value2?: any // For "between" operator
}

export interface SearchQuery {
  query?: string // Full-text search
  entityTypes?: SearchEntityType[]
  filters?: SearchFilter[]
  dateRange?: {
    field: string
    from: string
    to: string
  }
  sortBy?: string
  sortOrder?: "asc" | "desc"
  limit?: number
  offset?: number
}

export interface SearchResult {
  entityType: SearchEntityType
  entityId: string
  title: string
  description: string
  metadata: Record<string, any>
  relevanceScore: number
  highlights?: string[]
}

export interface SearchResponse {
  results: SearchResult[]
  total: number
  page: number
  pageSize: number
  facets?: Record<string, Array<{ value: string; count: number }>>
}

/**
 * Advanced Search Engine
 */
export class AdvancedSearchEngine {
  /**
   * Perform unified search across all entities
   */
  static async search(
    query: SearchQuery,
    dataSource: {
      vessels: any[]
      cargo: any[]
      containers: any[]
      customs: any[]
      invoices: any[]
      payments: any[]
      documents: any[]
      users: any[]
      organizations: any[]
    }
  ): Promise<SearchResponse> {
    const results: SearchResult[] = []
    const entityTypes = query.entityTypes || ["all"]
    const searchAll = entityTypes.includes("all")

    // Search vessels
    if (searchAll || entityTypes.includes("vessel")) {
      const vesselResults = this.searchVessels(query, dataSource.vessels)
      results.push(...vesselResults)
    }

    // Search cargo
    if (searchAll || entityTypes.includes("cargo")) {
      const cargoResults = this.searchCargo(query, dataSource.cargo)
      results.push(...cargoResults)
    }

    // Search containers
    if (searchAll || entityTypes.includes("container")) {
      const containerResults = this.searchContainers(query, dataSource.containers)
      results.push(...containerResults)
    }

    // Search customs
    if (searchAll || entityTypes.includes("customs")) {
      const customsResults = this.searchCustoms(query, dataSource.customs)
      results.push(...customsResults)
    }

    // Search invoices
    if (searchAll || entityTypes.includes("invoice")) {
      const invoiceResults = this.searchInvoices(query, dataSource.invoices)
      results.push(...invoiceResults)
    }

    // Search documents
    if (searchAll || entityTypes.includes("document")) {
      const documentResults = this.searchDocuments(query, dataSource.documents)
      results.push(...documentResults)
    }

    // Apply filters
    const filteredResults = this.applyFilters(results, query.filters || [])

    // Sort results
    const sortedResults = this.sortResults(filteredResults, query.sortBy, query.sortOrder)

    // Paginate
    const limit = query.limit || 20
    const offset = query.offset || 0
    const paginatedResults = sortedResults.slice(offset, offset + limit)

    // Generate facets
    const facets = this.generateFacets(filteredResults)

    return {
      results: paginatedResults,
      total: sortedResults.length,
      page: Math.floor(offset / limit) + 1,
      pageSize: limit,
      facets,
    }
  }

  /**
   * Search vessels
   */
  private static searchVessels(query: SearchQuery, vessels: any[]): SearchResult[] {
    const results: SearchResult[] = []

    for (const vessel of vessels) {
      const searchText = `${vessel.name} ${vessel.imoNumber} ${vessel.flag} ${vessel.type}`.toLowerCase()
      const queryText = (query.query || "").toLowerCase()

      if (!query.query || searchText.includes(queryText)) {
        results.push({
          entityType: "vessel",
          entityId: vessel.id,
          title: vessel.name,
          description: `IMO: ${vessel.imoNumber} | Flag: ${vessel.flag} | Type: ${vessel.type}`,
          metadata: vessel,
          relevanceScore: this.calculateRelevance(searchText, queryText),
        })
      }
    }

    return results
  }

  /**
   * Search cargo
   */
  private static searchCargo(query: SearchQuery, cargo: any[]): SearchResult[] {
    const results: SearchResult[] = []

    for (const item of cargo) {
      const searchText = `${item.description} ${item.type} ${item.shipper} ${item.consignee}`.toLowerCase()
      const queryText = (query.query || "").toLowerCase()

      if (!query.query || searchText.includes(queryText)) {
        results.push({
          entityType: "cargo",
          entityId: item.id,
          title: item.description,
          description: `Type: ${item.type} | Weight: ${item.weight}kg | Status: ${item.status}`,
          metadata: item,
          relevanceScore: this.calculateRelevance(searchText, queryText),
        })
      }
    }

    return results
  }

  /**
   * Search containers
   */
  private static searchContainers(query: SearchQuery, containers: any[]): SearchResult[] {
    const results: SearchResult[] = []

    for (const container of containers) {
      const searchText = `${container.containerNumber} ${container.type} ${container.status} ${container.location}`.toLowerCase()
      const queryText = (query.query || "").toLowerCase()

      if (!query.query || searchText.includes(queryText)) {
        results.push({
          entityType: "container",
          entityId: container.id,
          title: container.containerNumber,
          description: `Type: ${container.type} | Status: ${container.status} | Location: ${container.location}`,
          metadata: container,
          relevanceScore: this.calculateRelevance(searchText, queryText),
        })
      }
    }

    return results
  }

  /**
   * Search customs entries
   */
  private static searchCustoms(query: SearchQuery, customs: any[]): SearchResult[] {
    const results: SearchResult[] = []

    for (const entry of customs) {
      const searchText = `${entry.declarationNumber} ${entry.hsCode} ${entry.declarationType}`.toLowerCase()
      const queryText = (query.query || "").toLowerCase()

      if (!query.query || searchText.includes(queryText)) {
        results.push({
          entityType: "customs",
          entityId: entry.id,
          title: entry.declarationNumber,
          description: `Type: ${entry.declarationType} | HS Code: ${entry.hsCode} | Value: ${entry.totalValue}`,
          metadata: entry,
          relevanceScore: this.calculateRelevance(searchText, queryText),
        })
      }
    }

    return results
  }

  /**
   * Search invoices
   */
  private static searchInvoices(query: SearchQuery, invoices: any[]): SearchResult[] {
    const results: SearchResult[] = []

    for (const invoice of invoices) {
      const searchText = `${invoice.invoiceNumber} ${invoice.issuedToName} ${invoice.status}`.toLowerCase()
      const queryText = (query.query || "").toLowerCase()

      if (!query.query || searchText.includes(queryText)) {
        results.push({
          entityType: "invoice",
          entityId: invoice.id,
          title: invoice.invoiceNumber,
          description: `Issued to: ${invoice.issuedToName} | Amount: ${invoice.total} ${invoice.currency} | Status: ${invoice.status}`,
          metadata: invoice,
          relevanceScore: this.calculateRelevance(searchText, queryText),
        })
      }
    }

    return results
  }

  /**
   * Search documents
   */
  private static searchDocuments(query: SearchQuery, documents: any[]): SearchResult[] {
    const results: SearchResult[] = []

    for (const doc of documents) {
      const searchText = `${doc.name} ${doc.type} ${doc.referenceType}`.toLowerCase()
      const queryText = (query.query || "").toLowerCase()

      if (!query.query || searchText.includes(queryText)) {
        results.push({
          entityType: "document",
          entityId: doc.id,
          title: doc.name,
          description: `Type: ${doc.type} | Reference: ${doc.referenceType} ${doc.referenceId}`,
          metadata: doc,
          relevanceScore: this.calculateRelevance(searchText, queryText),
        })
      }
    }

    return results
  }

  /**
   * Apply filters to results
   */
  private static applyFilters(results: SearchResult[], filters: SearchFilter[]): SearchResult[] {
    if (filters.length === 0) return results

    return results.filter((result) => {
      return filters.every((filter) => {
        const value = result.metadata[filter.field]

        switch (filter.operator) {
          case "equals":
            return value === filter.value
          case "contains":
            return String(value).toLowerCase().includes(String(filter.value).toLowerCase())
          case "startsWith":
            return String(value).toLowerCase().startsWith(String(filter.value).toLowerCase())
          case "endsWith":
            return String(value).toLowerCase().endsWith(String(filter.value).toLowerCase())
          case "greaterThan":
            return Number(value) > Number(filter.value)
          case "lessThan":
            return Number(value) < Number(filter.value)
          case "between":
            return Number(value) >= Number(filter.value) && Number(value) <= Number(filter.value2)
          case "in":
            return Array.isArray(filter.value) && filter.value.includes(value)
          default:
            return true
        }
      })
    })
  }

  /**
   * Sort results
   */
  private static sortResults(
    results: SearchResult[],
    sortBy?: string,
    sortOrder: "asc" | "desc" = "desc"
  ): SearchResult[] {
    if (!sortBy) {
      // Default: sort by relevance score
      return results.sort((a, b) => b.relevanceScore - a.relevanceScore)
    }

    return results.sort((a, b) => {
      const aValue = a.metadata[sortBy]
      const bValue = b.metadata[sortBy]

      if (aValue === bValue) return 0

      const comparison = aValue > bValue ? 1 : -1
      return sortOrder === "asc" ? comparison : -comparison
    })
  }

  /**
   * Calculate relevance score
   */
  private static calculateRelevance(text: string, query: string): number {
    if (!query) return 1

    const queryWords = query.split(" ").filter((w) => w.length > 0)
    let score = 0

    for (const word of queryWords) {
      if (text.includes(word)) {
        score += 1
        // Bonus for exact match at start
        if (text.startsWith(word)) {
          score += 2
        }
      }
    }

    return score / queryWords.length
  }

  /**
   * Generate facets for filtering
   */
  private static generateFacets(results: SearchResult[]): Record<string, Array<{ value: string; count: number }>> {
    const facets: Record<string, Array<{ value: string; count: number }>> = {}

    // Entity type facet
    const entityTypeCounts: Record<string, number> = {}
    results.forEach((r) => {
      entityTypeCounts[r.entityType] = (entityTypeCounts[r.entityType] || 0) + 1
    })
    facets.entityType = Object.entries(entityTypeCounts).map(([value, count]) => ({ value, count }))

    return facets
  }
}

