-- ============================================
-- MAKE A USER AN ADMIN
-- Run this in Supabase SQL Editor
-- ============================================

-- Option 1: Make a user admin by EMAIL
-- Replace 'user@example.com' with the actual email
UPDATE profiles
SET 
  role = 'ADMIN',
  status = 'active'
WHERE email = 'user@example.com';

-- Verify the update
SELECT 
  id,
  email,
  full_name,
  role,
  status,
  organization_id
FROM profiles
WHERE email = 'user@example.com';

-- Option 2: Make a user admin by USER ID (if you know the UUID)
-- Replace 'user-id-here' with the actual user ID
-- UPDATE profiles
-- SET 
--   role = 'ADMIN',
--   status = 'active'
-- WHERE id = 'user-id-here';

-- Option 3: List all users to find the one you want
-- SELECT 
--   id,
--   email,
--   full_name,
--   role,
--   status,
--   created_at
-- FROM profiles
-- ORDER BY created_at DESC
-- LIMIT 20;

-- Option 4: Make the most recently created user an admin
-- UPDATE profiles
-- SET 
--   role = 'ADMIN',
--   status = 'active'
-- WHERE id = (
--   SELECT id 
--   FROM profiles 
--   ORDER BY created_at DESC 
--   LIMIT 1
-- );

