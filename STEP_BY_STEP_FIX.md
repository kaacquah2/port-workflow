# Step-by-Step Fix for Signup Error

## The Issue
You're getting "failed to create user, database error creating new user" when trying to sign up.

## Root Cause
The database trigger that creates user profiles is either:
1. Not updated with the latest code
2. Blocked by RLS (Row Level Security) policies
3. Missing required organizations

## Complete Fix (Copy & Paste)

### Step 1: Open Supabase Dashboard
1. Go to https://supabase.com/dashboard
2. Select your project
3. Click **SQL Editor** in the left sidebar

### Step 2: Run the Complete Fix
1. Open the file: `FIX_SIGNUP_NOW.sql`
2. Copy **ALL** the contents
3. Paste into Supabase SQL Editor
4. Click **Run** (or press Ctrl+Enter)

This single script will:
- ✅ Update the trigger function
- ✅ Recreate the trigger
- ✅ Fix RLS policies to allow inserts
- ✅ Create a default PORT organization if none exists
- ✅ Set proper permissions

### Step 3: Verify It Worked
After running, you should see: **"Success. No rows returned"**

Then run this verification query:

```sql
-- Check trigger exists
SELECT trigger_name FROM information_schema.triggers 
WHERE trigger_name = 'on_auth_user_created';

-- Check organizations exist
SELECT COUNT(*) as port_orgs FROM organizations WHERE type = 'PORT';

-- Check RLS policies
SELECT policyname, cmd FROM pg_policies 
WHERE tablename = 'profiles' AND cmd = 'INSERT';
```

You should see:
- ✅ Trigger: `on_auth_user_created`
- ✅ PORT organizations: At least 1
- ✅ INSERT policies: At least 2 policies

### Step 4: Test Signup
Try signing up again. It should work now!

## If It Still Doesn't Work

### Diagnostic Step 1: Check the Error
1. Go to Supabase Dashboard > Logs > Postgres Logs
2. Try signing up again
3. Look for errors related to:
   - `handle_new_user`
   - `profiles` table
   - `organizations` table

### Diagnostic Step 2: Run Diagnostics
Run the SQL in `DIAGNOSE_SIGNUP.sql` to see what's wrong.

### Common Issues:

**Issue 1: "relation 'organizations' does not exist"**
- Solution: Run migration `001_initial_schema.sql` first

**Issue 2: "permission denied for table profiles"**
- Solution: The RLS fix in `FIX_SIGNUP_NOW.sql` should fix this

**Issue 3: "null value in column violates not-null constraint"**
- Solution: Check that all required fields are being passed in signup

**Issue 4: "duplicate key value violates unique constraint"**
- Solution: User already exists, try a different email

## Still Stuck?

1. **Check Supabase Logs:**
   - Dashboard > Logs > Postgres Logs
   - Look for the exact error message

2. **Verify Environment:**
   - Make sure `.env.local` has correct Supabase credentials
   - Check that Supabase project is active

3. **Manual Test:**
   Try creating a profile manually in SQL Editor:
   ```sql
   -- This should work if RLS is fixed
   INSERT INTO profiles (id, email, full_name, role, status)
   VALUES (
     gen_random_uuid(),
     'test@example.com',
     'Test User',
     'PORT_OFFICER',
     'pending'
   );
   ```

If this fails, the RLS policies still need fixing.

