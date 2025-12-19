# Database Migration Instructions

## ⚠️ IMPORTANT: Run These Migrations to Fix Payment Errors

You're seeing errors because two critical database migrations haven't been run yet:

1. **Migration 004**: Fixes UUID type issue for `reference_id` column
2. **Migration 005**: Adds RLS INSERT policies for payments table

---

## How to Run Migrations

### Option 1: Using Supabase Dashboard (Recommended)

1. **Open Supabase Dashboard**
   - Go to your Supabase project: https://supabase.com/dashboard
   - Navigate to your project

2. **Open SQL Editor**
   - Click on "SQL Editor" in the left sidebar
   - Click "New Query"

3. **Run Migration 004**
   - Copy the contents of `supabase/migrations/004_fix_payments_reference_id.sql`
   - Paste into SQL Editor
   - Click "Run" or press `Ctrl+Enter` (Windows) / `Cmd+Enter` (Mac)

4. **Run Migration 005**
   - Copy the contents of `supabase/migrations/005_add_payments_insert_policy.sql`
   - Paste into SQL Editor
   - Click "Run" or press `Ctrl+Enter` (Windows) / `Cmd+Enter` (Mac)

### Option 2: Using Supabase CLI

```bash
# Make sure you're in the project root directory
cd C:\Users\OSCARPACK\Downloads\port-workflow-webapp

# Run migrations
npx supabase db push
```

### Option 3: Manual SQL Execution

If you have direct database access, you can run the SQL files directly:

1. **Migration 004** (`supabase/migrations/004_fix_payments_reference_id.sql`):
   ```sql
   ALTER TABLE payments
   ALTER COLUMN reference_id TYPE TEXT;
   ```

2. **Migration 005** (`supabase/migrations/005_add_payments_insert_policy.sql`):
   - Run the entire file content (see the file for full SQL)

---

## Verify Migrations

After running the migrations, verify they worked:

1. **Check Migration 004**:
   ```sql
   SELECT column_name, data_type 
   FROM information_schema.columns 
   WHERE table_name = 'payments' AND column_name = 'reference_id';
   ```
   Should show: `data_type = 'text'`

2. **Check Migration 005**:
   ```sql
   SELECT policyname, cmd 
   FROM pg_policies 
   WHERE tablename = 'payments' AND cmd = 'INSERT';
   ```
   Should show at least one INSERT policy

---

## Expected Results

After running both migrations:
- ✅ Payments with non-UUID reference IDs (like "C002") will work
- ✅ Authenticated users can create payments without RLS errors
- ✅ Payment creation will return 200 status instead of 500

---

## Troubleshooting

### If Migration 004 Fails:
- Error: `column "reference_id" does not exist`
  - Check that the `payments` table exists
  - Verify column name spelling

### If Migration 005 Fails:
- Error: `policy already exists`
  - This is okay - the policy is already there
  - You can skip this migration

### If You Get Connection Errors:
- Check your Supabase project is active
- Verify your `.env` file has correct `NEXT_PUBLIC_SUPABASE_URL`
- Check your internet connection

---

## Next Steps

After running migrations:
1. Restart your Next.js dev server
2. Try creating a payment again
3. Check the terminal - errors should be gone

