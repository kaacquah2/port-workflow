import { type NextRequest } from "next/server"

export interface PaginationParams {
  page?: number
  limit?: number
  offset?: number
}

export interface PaginationResult<T> {
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    hasPrev: boolean
  }
}

/**
 * Parse pagination parameters from request
 */
export function parsePagination(request: NextRequest): PaginationParams {
  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get("page") || "1", 10)
  const limit = parseInt(searchParams.get("limit") || "20", 10)
  const offset = (page - 1) * limit

  return {
    page: Math.max(1, page),
    limit: Math.min(100, Math.max(1, limit)), // Cap at 100, minimum 1
    offset: Math.max(0, offset),
  }
}

/**
 * Apply pagination to data array
 */
export function paginateData<T>(
  data: T[],
  params: PaginationParams
): PaginationResult<T> {
  const { page = 1, limit = 20, offset = 0 } = params
  const total = data.length
  const totalPages = Math.ceil(total / limit)
  const paginatedData = data.slice(offset, offset + limit)

  return {
    data: paginatedData,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    },
  }
}

