-- ============================================
-- DIAGNOSE AND FIX PROFILE ISSUE
-- Run this in Supabase SQL Editor
-- ============================================

-- Step 1: Check if user exists in auth.users
SELECT 
  '=== CHECKING AUTH.USERS ===' as step;
  
SELECT 
  id,
  email,
  created_at,
  raw_user_meta_data->>'full_name' as full_name,
  raw_user_meta_data->>'role' as role_from_metadata
FROM auth.users
WHERE email ILIKE '%admin%@%gha%ports%'
   OR email ILIKE '%admin%@%gha%sports%'
ORDER BY created_at DESC;

-- Step 2: Check if profile exists
SELECT 
  '=== CHECKING PROFILES ===' as step;
  
SELECT 
  p.id,
  p.email,
  p.full_name,
  p.role,
  p.status,
  p.organization_id
FROM profiles p
WHERE p.email ILIKE '%admin%@%gha%ports%'
   OR p.email ILIKE '%admin%@%gha%sports%';

-- Step 3: List all users to find the exact email
SELECT 
  '=== ALL USERS IN AUTH.USERS ===' as step;
  
SELECT 
  id,
  email,
  created_at
FROM auth.users
ORDER BY created_at DESC
LIMIT 10;

-- Step 4: List all profiles
SELECT 
  '=== ALL PROFILES ===' as step;
  
SELECT 
  id,
  email,
  full_name,
  role,
  status
FROM profiles
ORDER BY created_at DESC
LIMIT 10;

-- Step 5: Check organizations
SELECT 
  '=== CHECKING ORGANIZATIONS ===' as step;
  
SELECT 
  id,
  name,
  type,
  status
FROM organizations
WHERE type = 'PORT'
ORDER BY created_at ASC;

-- ============================================
-- FIX SCRIPT - Run this after checking above
-- ============================================
-- Replace 'YOUR_EXACT_EMAIL_HERE' with the exact email from Step 1 or Step 3

DO $$
DECLARE
  v_user_id UUID;
  v_user_email TEXT;
  v_org_id UUID;
  v_profile_count INTEGER;
BEGIN
  -- SET THE EXACT EMAIL HERE (copy from Step 1 or Step 3 above)
  v_user_email := 'admin@ghasports.gov.gh';  -- CHANGE THIS TO YOUR ACTUAL EMAIL
  
  -- Find the user
  SELECT id, email INTO v_user_id, v_user_email
  FROM auth.users
  WHERE email = v_user_email
  LIMIT 1;
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'User with email % not found. Check the email in Step 1 above.', v_user_email;
  END IF;
  
  RAISE NOTICE 'Found user: % (ID: %)', v_user_email, v_user_id;
  
  -- Check if profile exists
  SELECT COUNT(*) INTO v_profile_count
  FROM profiles
  WHERE id = v_user_id;
  
  IF v_profile_count > 0 THEN
    RAISE NOTICE 'Profile already exists. Updating to ADMIN...';
    
    UPDATE profiles
    SET 
      role = 'ADMIN'::user_role,
      status = 'active'::user_status,
      updated_at = NOW()
    WHERE id = v_user_id;
    
    RAISE NOTICE '✅ Profile updated!';
  ELSE
    RAISE NOTICE 'Profile does not exist. Creating...';
    
    -- Get or create PORT organization
    SELECT id INTO v_org_id
    FROM organizations
    WHERE type = 'PORT' AND status = 'active'
    ORDER BY created_at ASC
    LIMIT 1;
    
    IF v_org_id IS NULL THEN
      RAISE NOTICE 'Creating PORT organization...';
      INSERT INTO organizations (
        name, type, registration_number, status, contact_email, contact_phone
      ) VALUES (
        'Ghana Ports and Harbours Authority',
        'PORT',
        'GPHA-' || to_char(NOW(), 'YYYYMMDD') || '-' || substr(md5(random()::text), 1, 6),
        'active',
        v_user_email,
        '+233 24 123 4567'
      )
      RETURNING id INTO v_org_id;
      RAISE NOTICE 'Created organization: %', v_org_id;
    END IF;
    
    -- Create profile
    INSERT INTO profiles (
      id, email, full_name, phone, organization_id, role, status
    ) VALUES (
      v_user_id,
      v_user_email,
      'Administrator',
      NULL,
      v_org_id,
      'ADMIN'::user_role,
      'active'::user_status
    );
    
    RAISE NOTICE '✅ Profile created!';
  END IF;
  
  -- Verify
  RAISE NOTICE '';
  RAISE NOTICE '=== VERIFICATION ===';
  PERFORM (
    SELECT 
      p.id,
      p.email,
      p.full_name,
      p.role,
      p.status,
      o.name as org_name
    FROM profiles p
    LEFT JOIN organizations o ON p.organization_id = o.id
    WHERE p.id = v_user_id
  );
  
EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Error: % (Code: %)', SQLERRM, SQLSTATE;
END $$;

-- Step 6: Final verification
SELECT 
  '=== FINAL VERIFICATION ===' as step;
  
SELECT 
  p.id,
  p.email,
  p.full_name,
  p.role,
  p.status,
  p.organization_id,
  o.name as organization_name,
  au.id as auth_user_id,
  CASE 
    WHEN au.id IS NOT NULL THEN '✅ User exists in auth.users'
    ELSE '❌ User NOT in auth.users'
  END as auth_status
FROM profiles p
LEFT JOIN organizations o ON p.organization_id = o.id
LEFT JOIN auth.users au ON p.id = au.id
WHERE p.email ILIKE '%admin%@%gha%ports%'
   OR p.email ILIKE '%admin%@%gha%sports%';

