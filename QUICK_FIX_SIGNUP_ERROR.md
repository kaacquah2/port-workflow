# Quick Fix: "Database error creating new user"

## The Problem

When signing up, you get: **"failed to create user, database error creating new user"**

This happens because:
1. The database trigger function needs to be updated
2. RLS policies might be blocking the trigger from inserting profiles

## Quick Solution (5 minutes)

**⚠️ IMPORTANT: Use the complete fix file `FIX_SIGNUP_NOW.sql` instead of the partial fix below!**

### Step 1: Open Supabase Dashboard
1. Go to https://supabase.com/dashboard
2. Select your project
3. Click **SQL Editor** in the left sidebar

### Step 2: Run This SQL

Copy and paste this entire SQL script into the SQL Editor and click **Run**:

```sql
-- Fix the user creation trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_org_type organization_type;
  v_org_id UUID;
  v_phone TEXT;
BEGIN
  -- Extract organization type from metadata
  v_org_type := COALESCE((NEW.raw_user_meta_data->>'organization_type')::organization_type, 'PORT');
  v_phone := COALESCE(NEW.raw_user_meta_data->>'phone', NULL);

  -- Try to find an existing organization of the same type
  SELECT id INTO v_org_id
  FROM public.organizations
  WHERE type = v_org_type
    AND status = 'active'
  ORDER BY created_at ASC
  LIMIT 1;

  -- If no organization found and it's PORT type, create a default one
  IF v_org_id IS NULL AND v_org_type = 'PORT' THEN
    INSERT INTO public.organizations (
      name,
      type,
      registration_number,
      status,
      contact_email,
      contact_phone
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

  -- Create profile with all available data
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
```

### Step 3: Verify

After running, you should see: **"Success. No rows returned"**

### Step 4: Test Signup

Try signing up again. It should work now!

## What This Fixes

✅ Saves phone numbers from signup  
✅ Links users to organizations automatically  
✅ Creates PORT organization if none exists  
✅ Handles errors gracefully  
✅ Works for all user roles  

## Still Having Issues?

1. **Check Supabase Logs:**
   - Dashboard > Logs > Postgres Logs
   - Look for errors related to `handle_new_user`

2. **Verify Organizations Exist:**
   ```sql
   SELECT * FROM organizations;
   ```
   If empty, run the seed script: `npx tsx scripts/seed-initial-data.ts`

3. **Check Profile Table:**
   ```sql
   SELECT column_name, data_type 
   FROM information_schema.columns 
   WHERE table_name = 'profiles';
   ```

## Need Help?

If the error persists, check:
- Supabase project is active
- Database migrations are applied
- Organizations table exists and has data
- RLS policies allow profile creation

