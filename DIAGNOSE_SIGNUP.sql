-- ============================================
-- DIAGNOSTIC SQL FOR SIGNUP ISSUES
-- Run this in Supabase SQL Editor
-- ============================================

-- 1. Check if trigger exists
SELECT 
  trigger_name, 
  event_manipulation, 
  event_object_table,
  action_timing
FROM information_schema.triggers
WHERE trigger_name = 'on_auth_user_created';

-- 2. Check trigger function
SELECT 
  proname as function_name,
  prosrc as function_source
FROM pg_proc
WHERE proname = 'handle_new_user';

-- 3. Check organizations
SELECT 
  id, 
  name, 
  type, 
  status,
  created_at
FROM organizations
ORDER BY created_at ASC
LIMIT 10;

-- 4. Check profiles table structure
SELECT 
  column_name, 
  data_type, 
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'profiles'
ORDER BY ordinal_position;

-- 5. Check RLS policies on profiles
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'profiles';

-- 6. Check if profiles table has any data
SELECT COUNT(*) as total_profiles FROM profiles;

-- 7. Check recent profile creation attempts (if any)
SELECT 
  id,
  email,
  full_name,
  role,
  status,
  organization_id,
  created_at
FROM profiles
ORDER BY created_at DESC
LIMIT 5;

-- 8. Test if we can see organizations from trigger context
-- This simulates what the trigger sees
SELECT 
  id,
  type,
  status
FROM organizations
WHERE type = 'PORT' AND status = 'active'
LIMIT 1;

-- 9. Check for any constraints that might block inserts
SELECT
  conname as constraint_name,
  contype as constraint_type,
  pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint
WHERE conrelid = 'profiles'::regclass;

