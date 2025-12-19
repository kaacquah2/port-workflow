# Database Setup Guide

## Critical: Apply Database Migrations

The signup error "database error creating new user" occurs because the database trigger hasn't been updated. You need to apply the migration `003_fix_profile_trigger.sql` to your Supabase database.

## Option 1: Apply via Supabase Dashboard (Recommended)

1. Go to your Supabase Dashboard: https://supabase.com/dashboard
2. Select your project
3. Navigate to **SQL Editor**
4. Open the file: `supabase/migrations/003_fix_profile_trigger.sql`
5. Copy the entire contents
6. Paste into the SQL Editor
7. Click **Run** or press `Ctrl+Enter`

## Option 2: Apply via Supabase CLI

If you have Supabase CLI installed:

```bash
supabase db push
```

Or manually:

```bash
supabase migration up
```

## Verify the Migration

After applying, verify the trigger exists:

```sql
SELECT 
  trigger_name, 
  event_manipulation, 
  event_object_table,
  action_statement
FROM information_schema.triggers
WHERE trigger_name = 'on_auth_user_created';
```

You should see the trigger on `auth.users` table.

## Test User Creation

After applying the migration, try signing up again. The trigger should now:
- ✅ Save phone numbers
- ✅ Link users to organizations (auto-creates PORT org if needed)
- ✅ Handle all user roles correctly

## Troubleshooting

If you still get errors after applying the migration:

1. **Check if organizations table exists:**
   ```sql
   SELECT COUNT(*) FROM organizations;
   ```

2. **Check if profiles table has correct structure:**
   ```sql
   SELECT column_name, data_type, is_nullable 
   FROM information_schema.columns 
   WHERE table_name = 'profiles';
   ```

3. **Check trigger function:**
   ```sql
   SELECT proname, prosrc 
   FROM pg_proc 
   WHERE proname = 'handle_new_user';
   ```

4. **View recent errors in Supabase logs:**
   - Go to Dashboard > Logs > Postgres Logs
   - Look for errors related to `handle_new_user` or `profiles` table

## Manual Fix (If Migration Fails)

If the migration fails, you can manually update the trigger:

```sql
-- Drop existing trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Recreate with fixed function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_org_type organization_type;
  v_org_id UUID;
  v_phone TEXT;
BEGIN
  v_org_type := COALESCE((NEW.raw_user_meta_data->>'organization_type')::organization_type, 'PORT');
  v_phone := COALESCE(NEW.raw_user_meta_data->>'phone', NULL);

  SELECT id INTO v_org_id
  FROM public.organizations
  WHERE type = v_org_type AND status = 'active'
  ORDER BY created_at ASC
  LIMIT 1;

  IF v_org_id IS NULL AND v_org_type = 'PORT' THEN
    INSERT INTO public.organizations (
      name, type, registration_number, status, contact_email, contact_phone
    ) VALUES (
      'Ghana Ports and Harbours Authority',
      'PORT',
      'GPHA-' || to_char(NOW(), 'YYYYMMDD') || '-' || substr(md5(random()::text), 1, 6),
      'active',
      COALESCE(NEW.email, 'admin@ghaports.gov.gh'),
      COALESCE(v_phone, '+233 24 123 4567')
    )
    RETURNING id INTO v_org_id;
  END IF;

  INSERT INTO public.profiles (id, email, full_name, phone, organization_id, role, status)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    v_phone,
    v_org_id,
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'PORT_OFFICER'),
    'pending'
  );
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail user creation
    RAISE WARNING 'Error in handle_new_user: %', SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

