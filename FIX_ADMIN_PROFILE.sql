-- ============================================
-- QUICK FIX: Create Profile for admin@ghasports.gov.gh
-- Run this in Supabase SQL Editor
-- ============================================
-- Note: If your email is different (e.g., admin@ghaports.gov.gh), 
-- change it in all three places below

-- Step 0: Check if user exists and what email they have
SELECT 
  id,
  email,
  created_at,
  raw_user_meta_data->>'full_name' as full_name
FROM auth.users
WHERE email ILIKE '%admin%@%gha%ports%'
ORDER BY created_at DESC;

-- Step 1: Ensure a PORT organization exists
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

-- Step 2: Find the user and create their profile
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
  AND NOT EXISTS (
    SELECT 1 FROM profiles WHERE profiles.id = au.id
  )
ON CONFLICT (id) DO UPDATE SET
  role = 'ADMIN'::user_role,
  status = 'active'::user_status,
  organization_id = COALESCE(profiles.organization_id, (SELECT id FROM organizations WHERE type = 'PORT' AND status = 'active' ORDER BY created_at ASC LIMIT 1)),
  updated_at = NOW();

-- Step 2: If no PORT organization exists, create one first
-- (Run this if you get an error about organization_id)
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
)
ON CONFLICT DO NOTHING;

-- Step 3: Verify the profile was created
SELECT 
  p.id,
  p.email,
  p.full_name,
  p.role,
  p.status,
  o.name as organization_name
FROM profiles p
LEFT JOIN organizations o ON p.organization_id = o.id
WHERE p.email = 'admin@ghasports.gov.gh';

