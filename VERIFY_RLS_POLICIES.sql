-- ============================================
-- VERIFY RLS POLICIES FOR PROFILE ACCESS
-- Run this to check if RLS is blocking profile access
-- ============================================

-- Check current RLS policies on profiles
SELECT 
  '=== RLS POLICIES ON PROFILES ===' as info;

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
WHERE tablename = 'profiles'
ORDER BY cmd, policyname;

-- Test if the user can see their own profile (simulate)
SELECT 
  '=== TESTING PROFILE ACCESS ===' as info;

-- This simulates what happens when the user queries their profile
SELECT 
  p.id,
  p.email,
  p.role,
  p.status,
  'Can see profile' as access_status
FROM profiles p
WHERE p.id = '98165e96-1c50-4805-8a6b-49dc02e4572f';

-- Ensure the "Users can view own profile" policy exists and is correct
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

-- Also ensure admins can view all profiles
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'ADMIN'
    )
  );

-- Verify RLS is enabled
SELECT 
  '=== RLS STATUS ===' as info,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public' AND tablename = 'profiles';

-- Final check: List all policies again
SELECT 
  '=== UPDATED POLICIES ===' as info;

SELECT 
  policyname,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'profiles'
ORDER BY cmd, policyname;

