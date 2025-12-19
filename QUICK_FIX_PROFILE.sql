-- ============================================
-- QUICK FIX: Auto-create profile for admin user
-- Run this ENTIRE script in Supabase SQL Editor
-- ============================================

-- This script automatically finds your user and creates the profile
-- No need to manually find user IDs!

DO $$
DECLARE
  v_user_id UUID;
  v_user_email TEXT;
  v_org_id UUID;
BEGIN
  -- Find the admin user (tries multiple email variations)
  SELECT id, email INTO v_user_id, v_user_email
  FROM auth.users
  WHERE email = 'admin@ghasports.gov.gh'
     OR email ILIKE 'admin@%gha%ports%'
     OR email ILIKE 'admin@%gha%sports%'
  ORDER BY created_at DESC
  LIMIT 1;
  
  -- If not found, try any admin email
  IF v_user_id IS NULL THEN
    SELECT id, email INTO v_user_id, v_user_email
    FROM auth.users
    WHERE email ILIKE '%admin%'
    ORDER BY created_at DESC
    LIMIT 1;
  END IF;
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'No admin user found. Please check your email in auth.users table.';
  END IF;
  
  RAISE NOTICE 'Found user: % (ID: %)', v_user_email, v_user_id;
  
  -- Get or create PORT organization
  SELECT id INTO v_org_id
  FROM organizations
  WHERE type = 'PORT' AND status = 'active'
  ORDER BY created_at ASC
  LIMIT 1;
  
  IF v_org_id IS NULL THEN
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
    RAISE NOTICE 'Created PORT organization: %', v_org_id;
  END IF;
  
  -- Create or update profile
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
  )
  ON CONFLICT (id) DO UPDATE SET
    role = 'ADMIN'::user_role,
    status = 'active'::user_status,
    organization_id = COALESCE(profiles.organization_id, v_org_id),
    updated_at = NOW();
  
  RAISE NOTICE '✅ Profile created/updated successfully!';
  RAISE NOTICE 'User ID: %', v_user_id;
  RAISE NOTICE 'Email: %', v_user_email;
  RAISE NOTICE 'Role: ADMIN';
  RAISE NOTICE 'Status: active';
  
EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Error: % (Code: %)', SQLERRM, SQLSTATE;
END $$;

-- Final verification query
SELECT 
  '=== FINAL VERIFICATION ===' as info,
  p.id,
  p.email,
  p.full_name,
  p.role,
  p.status,
  o.name as organization_name,
  CASE 
    WHEN p.id IS NOT NULL THEN '✅ SUCCESS - Profile exists!'
    ELSE '❌ FAILED - Profile not found'
  END as result
FROM auth.users au
LEFT JOIN profiles p ON au.id = p.id
LEFT JOIN organizations o ON p.organization_id = o.id
WHERE au.email ILIKE '%admin%@%gha%ports%'
   OR au.email ILIKE '%admin%@%gha%sports%'
   OR au.email ILIKE '%admin%'
ORDER BY au.created_at DESC
LIMIT 1;

