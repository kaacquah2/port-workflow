-- ============================================
-- COMPLETE FIX FOR PROFILE NOT FOUND
-- Run this ENTIRE script in Supabase SQL Editor
-- ============================================

-- PART 1: DIAGNOSE - Find the exact user email
SELECT '=== STEP 1: Finding your user ===' as info;

SELECT 
  id,
  email,
  created_at,
  raw_user_meta_data
FROM auth.users
WHERE email ILIKE '%admin%'
ORDER BY created_at DESC;

-- PART 2: Check current profiles
SELECT '=== STEP 2: Current profiles ===' as info;

SELECT 
  id,
  email,
  full_name,
  role,
  status
FROM profiles
ORDER BY created_at DESC
LIMIT 5;

-- PART 3: Ensure PORT organization exists
SELECT '=== STEP 3: Ensuring PORT organization exists ===' as info;

INSERT INTO organizations (
  name,
  type,
  registration_number,
  status,
  contact_email,
  contact_phone
)
SELECT 
  'Ghana Ports and Harbours Authority',
  'PORT',
  'GPHA-' || to_char(NOW(), 'YYYYMMDD') || '-' || substr(md5(random()::text), 1, 6),
  'active',
  'admin@ghasports.gov.gh',
  '+233 24 123 4567'
WHERE NOT EXISTS (
  SELECT 1 FROM organizations WHERE type = 'PORT' AND status = 'active'
);

-- PART 4: Create profile for ALL admin users that don't have one
SELECT '=== STEP 4: Creating missing profiles ===' as info;

-- This will create profiles for any user in auth.users that doesn't have a profile
INSERT INTO profiles (
  id,
  email,
  full_name,
  phone,
  organization_id,
  role,
  status
)
SELECT 
  au.id,
  au.email,
  COALESCE(au.raw_user_meta_data->>'full_name', 'Administrator') as full_name,
  au.raw_user_meta_data->>'phone' as phone,
  (SELECT id FROM organizations WHERE type = 'PORT' AND status = 'active' ORDER BY created_at ASC LIMIT 1) as organization_id,
  COALESCE((au.raw_user_meta_data->>'role')::user_role, 'ADMIN'::user_role) as role,
  'active'::user_status as status
FROM auth.users au
WHERE au.email ILIKE '%admin%@%gha%ports%'
   OR au.email ILIKE '%admin%@%gha%sports%'
   OR au.email ILIKE '%admin%'
  AND NOT EXISTS (
    SELECT 1 FROM profiles WHERE profiles.id = au.id
  )
ON CONFLICT (id) DO UPDATE SET
  role = 'ADMIN'::user_role,
  status = 'active'::user_status,
  organization_id = COALESCE(profiles.organization_id, (SELECT id FROM organizations WHERE type = 'PORT' AND status = 'active' ORDER BY created_at ASC LIMIT 1)),
  updated_at = NOW();

-- PART 5: Verify RLS policies allow users to read their own profile
SELECT '=== STEP 5: Verifying RLS policies ===' as info;

-- Ensure the policy exists
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

-- Also ensure admins can view all profiles (helps with debugging)
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'ADMIN'
    )
  );

-- PART 6: Final verification
SELECT '=== STEP 6: Verification ===' as info;

SELECT 
  p.id as profile_id,
  p.email,
  p.full_name,
  p.role,
  p.status,
  p.organization_id,
  o.name as organization_name,
  au.id as auth_user_id,
  CASE 
    WHEN au.id IS NOT NULL AND p.id IS NOT NULL THEN '✅ Profile exists and user exists'
    WHEN au.id IS NOT NULL AND p.id IS NULL THEN '❌ User exists but NO PROFILE'
    WHEN au.id IS NULL THEN '❌ User does not exist in auth.users'
    ELSE '❓ Unknown state'
  END as status_check
FROM auth.users au
LEFT JOIN profiles p ON au.id = p.id
LEFT JOIN organizations o ON p.organization_id = o.id
WHERE au.email ILIKE '%admin%@%gha%ports%'
   OR au.email ILIKE '%admin%@%gha%sports%'
   OR au.email ILIKE '%admin%'
ORDER BY au.created_at DESC;

-- PART 7: If still not working, try this manual fix
-- Replace 'YOUR_USER_ID_HERE' with the actual UUID from Step 1
SELECT '=== STEP 7: Manual fix (if needed) ===' as info;
SELECT 'If profile still not found, run this with your actual user ID:' as instruction;
SELECT 'UPDATE profiles SET role = ''ADMIN'', status = ''active'' WHERE id = ''YOUR_USER_ID_HERE'';' as sql_command;

