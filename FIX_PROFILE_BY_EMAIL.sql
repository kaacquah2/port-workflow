-- ============================================
-- FIX PROFILE BY EMAIL - SIMPLE VERSION
-- Run this in Supabase SQL Editor
-- ============================================
-- This script will find your user by email and create/update the profile

-- Step 1: Find your user ID
SELECT 
  '=== YOUR USER INFO ===' as step,
  id as user_id,
  email,
  created_at
FROM auth.users
WHERE email = 'admin@ghasports.gov.gh'
   OR email ILIKE '%admin%@%gha%ports%'
   OR email ILIKE '%admin%@%gha%sports%'
ORDER BY created_at DESC
LIMIT 1;

-- Step 2: Ensure PORT organization exists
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

-- Step 3: Create or update profile using the email directly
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
  'ADMIN'::user_role as role,
  'active'::user_status as status
FROM auth.users au
WHERE au.email = 'admin@ghasports.gov.gh'
   OR au.email ILIKE '%admin%@%gha%ports%'
   OR au.email ILIKE '%admin%@%gha%sports%'
ON CONFLICT (id) DO UPDATE SET
  role = 'ADMIN'::user_role,
  status = 'active'::user_status,
  organization_id = COALESCE(profiles.organization_id, (SELECT id FROM organizations WHERE type = 'PORT' AND status = 'active' ORDER BY created_at ASC LIMIT 1)),
  updated_at = NOW();

-- Step 4: Verify it worked
SELECT 
  '=== VERIFICATION ===' as step,
  p.id,
  p.email,
  p.full_name,
  p.role,
  p.status,
  p.organization_id,
  o.name as organization_name,
  CASE 
    WHEN p.id IS NOT NULL THEN '✅ Profile exists!'
    ELSE '❌ Profile NOT found'
  END as result
FROM auth.users au
LEFT JOIN profiles p ON au.id = p.id
LEFT JOIN organizations o ON p.organization_id = o.id
WHERE au.email = 'admin@ghasports.gov.gh'
   OR au.email ILIKE '%admin%@%gha%ports%'
   OR au.email ILIKE '%admin%@%gha%sports%'
ORDER BY au.created_at DESC
LIMIT 1;

