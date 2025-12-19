-- ============================================
-- TEST THE TRIGGER MANUALLY
-- This will help us see the exact error
-- ============================================

-- First, let's see what columns are required (NOT NULL)
SELECT 
  column_name, 
  data_type, 
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'profiles'
  AND is_nullable = 'NO'
ORDER BY ordinal_position;

-- Now let's test if we can manually insert a profile
-- (This simulates what the trigger does)
DO $$
DECLARE
  test_user_id UUID := gen_random_uuid();
  test_org_id UUID;
BEGIN
  -- Get a PORT organization
  SELECT id INTO test_org_id
  FROM organizations
  WHERE type = 'PORT' AND status = 'active'
  LIMIT 1;
  
  -- Try to insert a profile
  INSERT INTO public.profiles (
    id, 
    email, 
    full_name, 
    phone, 
    organization_id, 
    role, 
    status
  ) VALUES (
    test_user_id,
    'test-' || gen_random_uuid()::text || '@example.com',
    'Test User',
    NULL,
    test_org_id,
    'PORT_OFFICER'::user_role,
    'pending'::user_status
  );
  
  RAISE NOTICE '✅ Profile insert succeeded!';
  
  -- Clean up
  DELETE FROM profiles WHERE id = test_user_id;
  
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE '❌ Error: %', SQLERRM;
    RAISE NOTICE 'Error Code: %', SQLSTATE;
END $$;

-- Test the trigger function directly
-- (This simulates what happens when a user signs up)
DO $$
DECLARE
  test_meta_data JSONB;
  test_user_record RECORD;
BEGIN
  -- Simulate user metadata from signup
  test_meta_data := jsonb_build_object(
    'full_name', 'Test User',
    'phone', '+233 24 123 4567',
    'role', 'PORT_OFFICER',
    'organization_type', 'PORT'
  );
  
  -- Create a mock NEW record (what the trigger receives)
  -- Note: We can't fully simulate this, but we can test the function logic
  RAISE NOTICE 'Testing trigger function logic...';
  
  -- Check if organizations are accessible
  IF EXISTS (SELECT 1 FROM organizations WHERE type = 'PORT' LIMIT 1) THEN
    RAISE NOTICE '✅ Organizations table is accessible';
  ELSE
    RAISE NOTICE '❌ No PORT organizations found!';
  END IF;
  
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE '❌ Error: %', SQLERRM;
END $$;

