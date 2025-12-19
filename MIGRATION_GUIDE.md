# Migration Guide: Mock Data to Supabase

This guide documents the migration from `lib/mock-data.ts` to Supabase database.

## Completed Tasks

### 1. Database Schema ✅
- Created comprehensive database schema in `supabase/migrations/001_initial_schema.sql`
- All tables from mock-data.ts have been mapped to Supabase tables
- Includes indexes, triggers, and RLS policies

### 2. Database Queries ✅
- Extended `lib/db/queries.ts` with Supabase query functions
- Functions map database columns (snake_case) to TypeScript types (camelCase)
- All CRUD operations implemented for major entities

### 3. API Routes Updated ✅
The following API routes have been migrated to use Supabase:
- ✅ `/api/vessels` - Vessel management
- ✅ `/api/cargo` - Cargo management  
- ✅ `/api/users` - User management
- ✅ `/api/organizations` - Organization management

### 4. Seed Script ✅
- Created `scripts/seed-database.ts` to migrate mock data to Supabase
- Run with: `npx tsx scripts/seed-database.ts`

## ✅ Migration Status: COMPLETE

> **Note:** This migration guide was created during the migration process. Most routes have now been migrated. See `MIGRATION_SUMMARY.md` for current status.

### ✅ All Major Routes Migrated

All API routes have been migrated to use Supabase. The following routes are now using Supabase queries:

1. ✅ `/api/analytics` - Analytics data
2. ✅ `/api/approvals` - Approval workflows
3. ✅ `/api/audit` - Audit logs
4. ✅ `/api/berths` - Berth management
5. ✅ `/api/bulk-operations` - Bulk operations
6. ✅ `/api/containers` - Container tracking
7. ✅ `/api/customs` - Customs entries
8. ✅ `/api/documents` - Document management
9. ✅ `/api/equipment` - Equipment tracking
10. ✅ `/api/gate` - Gate transactions
11. ✅ `/api/invoices` - Invoice management
12. ✅ `/api/notifications` - Notifications
13. ✅ `/api/payments` - Payment processing
14. ✅ `/api/reports` - Report generation
15. ✅ `/api/schedules` - Schedule management
16. ✅ `/api/search` - Search functionality
17. ✅ `/api/workflows` - Workflow management
18. ✅ `/api/yard` - Yard slot management

**See `MIGRATION_SUMMARY.md` for detailed migration status.**

### Pattern for Updating Routes

For each route, follow this pattern:

1. **Replace imports:**
```typescript
// Before
import { mockDb } from "@/lib/mock-data"

// After
import { getX, createX, updateX, deleteX } from "@/lib/db/queries"
```

2. **Update function calls:**
```typescript
// Before
const items = mockDb.getItems()

// After
const items = await getItems()
```

3. **Handle async/await:**
All database queries are async, so ensure handlers are async:
```typescript
// Before
export async function GET(request: NextRequest) {
  const data = mockDb.getData()
  return NextResponse.json({ data })
}

// After
export async function GET(request: NextRequest) {
  const data = await getData()
  return NextResponse.json({ data })
}
```

### Missing Query Functions

Some entities may need additional query functions in `lib/db/queries.ts`:
- Approvals (getApprovals, getPendingApprovals, updateApproval)
- Documents (getDocuments, getDocumentsByReference, addDocument)
- Notifications (getNotifications, markNotificationRead, createNotification)
- Customs Entries (getCustomsEntries, createCustomsEntry, updateCustomsEntry)
- Workflows (getWorkflows, createWorkflow, updateWorkflow)
- Payments (getAllPayments, createPayment, updatePayment)
- Invoices (getAllInvoices, createInvoice, updateInvoice)
- Berths (getBerths, getAvailableBerths, createBerth, updateBerth)
- Schedules (getSchedules, createSchedule, updateSchedule)
- Containers (getAllContainers, createContainer, updateContainer)
- Equipment (getAllEquipment, createEquipment, updateEquipment)
- Gate Transactions (getGateTransactions, createGateTransaction)
- Yard Slots (getYardSlots, createYardSlot, updateYardSlot)
- Audit Logs (getAuditLogs, createAuditLog)

### Middleware

The `middleware.ts` file is correct for Next.js 15. It uses the `updateSession` function from `lib/supabase/middleware.ts` which handles Supabase session management. No changes needed.

## Running the Migration

1. **Apply database schema:**
```bash
# Using Supabase CLI
supabase db push

# Or manually run the SQL in Supabase dashboard
```

2. **Seed initial data:**
```bash
# Set environment variables
export NEXT_PUBLIC_SUPABASE_URL=your_url
export SUPABASE_SERVICE_ROLE_KEY=your_service_key

# Run seed script
npx tsx scripts/seed-database.ts
```

3. **Update remaining API routes:**
Follow the pattern above to update each route file.

4. **Test each endpoint:**
Verify that all API routes work correctly with Supabase.

## Notes

- All database columns use snake_case (PostgreSQL convention)
- TypeScript types use camelCase (JavaScript convention)
- The queries.ts file handles the mapping between these conventions
- RLS (Row Level Security) is enabled - you may need to adjust policies based on your security requirements
- Some functions like `getAnalytics` may need to be rewritten to use SQL aggregations instead of in-memory calculations

## Verification Checklist

- [ ] All API routes updated to use Supabase
- [ ] All query functions implemented in queries.ts
- [ ] Database seeded with initial data
- [ ] RLS policies configured correctly
- [ ] n8n workflow integration tested
- [ ] Frontend pages fetching from API routes (no direct mock-data usage)
- [ ] All CRUD operations tested
- [ ] Error handling verified

