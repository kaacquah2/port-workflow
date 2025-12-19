-- ============================================
-- COMPLETE FIX FOR SIGNUP ISSUE
-- Run this in Supabase SQL Editor
-- ============================================

-- Step 1: Ensure trigger function exists and is correct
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
    RAISE WARNING 'Error in handle_new_user for user %: %', NEW.email, SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 2: Ensure trigger exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Step 3: Fix RLS policies to allow trigger inserts
-- The trigger runs with SECURITY DEFINER, but let's add explicit policies

-- Allow trigger to insert (SECURITY DEFINER should handle this, but backup policy)
DROP POLICY IF EXISTS "Trigger can insert profiles" ON profiles;
CREATE POLICY "Trigger can insert profiles"
  ON profiles FOR INSERT
  WITH CHECK (true);

-- Allow users to insert their own profile during signup
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Step 4: Ensure function owner has proper permissions
-- This ensures SECURITY DEFINER works correctly
ALTER FUNCTION public.handle_new_user() OWNER TO postgres;
ALTER FUNCTION public.handle_new_user() SECURITY DEFINER;

-- Step 5: Verify organizations exist (if not, create at least one PORT org)
DO $$
DECLARE
  port_org_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO port_org_count
  FROM organizations
  WHERE type = 'PORT' AND status = 'active';
  
  IF port_org_count = 0 THEN
    INSERT INTO organizations (
      name,
      type,
      registration_number,
      status,
      contact_email,
      contact_phone
    ) VALUES (
      'Ghana Ports and Harbours Authority',
      'PORT',
      'GPHA-DEFAULT-001',
      'active',
      'admin@ghaports.gov.gh',
      '+233 24 123 4567'
    );
    RAISE NOTICE 'Created default PORT organization';
  END IF;
END $$;

-- Verification queries (run these separately to check)
-- SELECT trigger_name FROM information_schema.triggers WHERE trigger_name = 'on_auth_user_created';
-- SELECT COUNT(*) FROM organizations WHERE type = 'PORT';
-- SELECT policyname FROM pg_policies WHERE tablename = 'profiles' AND cmd = 'INSERT';

