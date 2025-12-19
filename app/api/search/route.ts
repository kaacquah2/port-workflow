import { type NextRequest, NextResponse } from "next/server"
import { AdvancedSearchEngine, type SearchQuery } from "@/lib/search/advanced-search"
import {
  getVessels,
  getCargo,
  getCustomsEntries,
  getPayments,
  getDocuments,
  getUsers,
  getOrganizations,
  getContainers,
  getInvoices,
} from "@/lib/db/queries"

export async function POST(request: NextRequest) {
  try {
    const body: SearchQuery = await request.json()

    // Fetch all data from Supabase
    const [vessels, cargo, customs, payments, documents, users, organizations, containers, invoices] = await Promise.all([
      getVessels(),
      getCargo(),
      getCustomsEntries(),
      getPayments(),
      getDocuments(),
      getUsers(),
      getOrganizations(),
      getContainers(),
      getInvoices(),
    ])

    const dataSource = {
      vessels,
      cargo,
      containers,
      customs,
      invoices,
      payments,
      documents,
      users,
      organizations,
    }

    const results = await AdvancedSearchEngine.search(body, dataSource)

    return NextResponse.json({
      success: true,
      data: results,
    })
  } catch (error: any) {
    console.error("Search error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Search failed",
        details: error.message,
      },
      { status: 500 }
    )
  }
}

