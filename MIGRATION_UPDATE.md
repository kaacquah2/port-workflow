# Migration Update: Aligning with Actual Schema

## Important Changes

The actual database schema uses **UUIDs** for all primary keys, not TEXT. This is a significant difference from the mock-data.ts structure.

### Key Differences:

1. **All IDs are UUID** (not TEXT like in mock-data.ts)
2. **Uses ENUMs** instead of CHECK constraints
3. **Different column names:**
   - `profiles.full_name` (not `name`)
   - `documents.file_url` (not `url`)
4. **Missing tables** from mock-data.ts:
   - berths, schedules, containers, yard_slots, gate_transactions, equipment, invoices

### What Needs to Be Updated:

1. **lib/db/queries.ts** - Update all queries to:
   - Use UUID types instead of TEXT
   - Map `full_name` instead of `name` for profiles
   - Map `file_url` instead of `url` for documents
   - Remove references to tables that don't exist (berths, schedules, etc.)

2. **API Routes** - Update to work with UUIDs:
   - All ID generation should use `uuid_generate_v4()` or let Supabase handle it
   - Remove references to non-existent tables

3. **Seed Script** - Update to:
   - Generate UUIDs for all IDs
   - Map mock-data structure to actual schema structure
   - Skip tables that don't exist

4. **Type Definitions** - Update `lib/mock-data.ts` types or create new ones that match the actual schema

### Next Steps:

1. ✅ Updated `001_initial_schema.sql` to match actual schema
2. ❌ Need to update `lib/db/queries.ts` for UUID types
3. ❌ Need to update API routes for UUID handling
4. ❌ Need to update seed script for UUID generation
5. ❌ Need to update type definitions

