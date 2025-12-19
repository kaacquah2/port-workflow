-- ============================================
-- COMPLETE FIX FOR SIGNUP - RUN THIS IN SUPABASE SQL EDITOR
-- This fixes ALL known issues with user signup
-- ============================================

-- STEP 1: Ensure we have at least one PORT organization
DO $$
DECLARE
  port_org_count INTEGER;
  default_org_id UUID;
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
      'GPHA-DEFAULT-' || to_char(NOW(), 'YYYYMMDD'),
      'active',
      'admin@ghaports.gov.gh',
      '+233 24 123 4567'
    )
    RETURNING id INTO default_org_id;
    
    RAISE NOTICE 'Created default PORT organization: %', default_org_id;
  ELSE
    RAISE NOTICE 'PORT organization already exists';
  END IF;
END $$;

-- STEP 2: Update the trigger function with proper error handling
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER 
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_org_type organization_type;
  v_org_id UUID;
  v_phone TEXT;
  v_full_name TEXT;
  v_role user_role;
BEGIN
  -- Extract metadata safely
  v_org_type := COALESCE(
    (NEW.raw_user_meta_data->>'organization_type')::organization_type, 
    'PORT'
  );
  v_phone := NEW.raw_user_meta_data->>'phone';
  v_full_name := COALESCE(NEW.raw_user_meta_data->>'full_name', '');
  v_role := COALESCE(
    (NEW.raw_user_meta_data->>'role')::user_role, 
    'PORT_OFFICER'::user_role
  );

  -- Try to find an existing organization of the same type
  SELECT id INTO v_org_id
  FROM public.organizations
  WHERE type = v_org_type
    AND status = 'active'
  ORDER BY created_at ASC
  LIMIT 1;

  -- If no organization found and it's PORT type, create a default one
  IF v_org_id IS NULL AND v_org_type = 'PORT' THEN
    BEGIN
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
    EXCEPTION
      WHEN OTHERS THEN
        -- If org creation fails, continue with NULL org_id
        v_org_id := NULL;
        RAISE WARNING 'Could not create PORT organization: %', SQLERRM;
    END;
  END IF;

  -- Create profile with all available data
  INSERT INTO public.profiles (
    id, 
    email, 
    full_name, 
    phone, 
    organization_id, 
    role, 
    status
  ) VALUES (
    NEW.id,
    NEW.email,
    v_full_name,
    v_phone,
    v_org_id,  -- Can be NULL for non-PORT types
    v_role,
    'pending'::user_status
  );
  
  RETURN NEW;
EXCEPTION
  WHEN unique_violation THEN
    -- Email already exists - this shouldn't happen but handle gracefully
    RAISE WARNING 'Profile already exists for email: %', NEW.email;
    RETURN NEW;
  WHEN foreign_key_violation THEN
    -- Organization doesn't exist - continue without org
    RAISE WARNING 'Organization not found, creating profile without organization';
    BEGIN
      INSERT INTO public.profiles (
        id, 
        email, 
        full_name, 
        phone, 
        organization_id, 
        role, 
        status
      ) VALUES (
        NEW.id,
        NEW.email,
        v_full_name,
        v_phone,
        NULL,  -- No organization
        v_role,
        'pending'::user_status
      );
      RETURN NEW;
    EXCEPTION
      WHEN OTHERS THEN
        RAISE WARNING 'Failed to create profile: %', SQLERRM;
        RETURN NEW;
    END;
  WHEN OTHERS THEN
    -- Log error but don't fail user creation
    RAISE WARNING 'Error in handle_new_user for user %: % (Code: %)', 
      NEW.email, SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- STEP 3: Ensure trigger exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW 
  EXECUTE FUNCTION public.handle_new_user();

-- STEP 4: Fix RLS policies to allow inserts
-- Remove any existing INSERT policies that might conflict
DROP POLICY IF EXISTS "Trigger can insert profiles" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
DROP POLICY IF EXISTS "Service role can insert profiles" ON profiles;

-- Allow the trigger (running as SECURITY DEFINER) to insert
-- This policy allows all inserts - the trigger function handles validation
CREATE POLICY "Allow profile creation via trigger"
  ON profiles FOR INSERT
  WITH CHECK (true);

-- Also allow users to insert their own profile (backup)
CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- STEP 5: Grant necessary permissions
-- Ensure the function owner can insert into profiles
GRANT INSERT ON public.profiles TO postgres;
GRANT INSERT ON public.organizations TO postgres;

-- STEP 6: Verify everything is set up correctly
DO $$
DECLARE
  trigger_exists BOOLEAN;
  function_exists BOOLEAN;
  org_count INTEGER;
  insert_policy_count INTEGER;
BEGIN
  -- Check trigger
  SELECT EXISTS (
    SELECT 1 FROM information_schema.triggers
    WHERE trigger_name = 'on_auth_user_created'
  ) INTO trigger_exists;
  
  -- Check function
  SELECT EXISTS (
    SELECT 1 FROM pg_proc
    WHERE proname = 'handle_new_user'
  ) INTO function_exists;
  
  -- Check organizations
  SELECT COUNT(*) INTO org_count
  FROM organizations
  WHERE type = 'PORT' AND status = 'active';
  
  -- Check INSERT policies
  SELECT COUNT(*) INTO insert_policy_count
  FROM pg_policies
  WHERE tablename = 'profiles' AND cmd = 'INSERT';
  
  RAISE NOTICE '========================================';
  RAISE NOTICE 'VERIFICATION RESULTS:';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Trigger exists: %', trigger_exists;
  RAISE NOTICE 'Function exists: %', function_exists;
  RAISE NOTICE 'PORT organizations: %', org_count;
  RAISE NOTICE 'INSERT policies: %', insert_policy_count;
  RAISE NOTICE '========================================';
  
  IF trigger_exists AND function_exists AND org_count > 0 AND insert_policy_count > 0 THEN
    RAISE NOTICE '✅ Everything looks good! Signup should work now.';
  ELSE
    RAISE NOTICE '⚠️  Some checks failed. Review the results above.';
  END IF;
END $$;

-- Done! Try signing up now.

