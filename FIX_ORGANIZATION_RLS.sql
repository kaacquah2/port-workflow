-- ============================================
-- FIX ORGANIZATION RLS POLICIES
-- This ensures admins can view organizations
-- ============================================

-- Check current organization policies
SELECT 
  '=== CURRENT ORGANIZATION POLICIES ===' as info;

SELECT 
  policyname,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'organizations'
ORDER BY cmd, policyname;

-- Fix organization RLS policies
-- Ensure admins can view all organizations
DROP POLICY IF EXISTS "Admins can view all organizations" ON organizations;
CREATE POLICY "Admins can view all organizations"
  ON organizations FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'ADMIN'
    )
  );

-- Ensure users can view their own organization
DROP POLICY IF EXISTS "Users can view their organization" ON organizations;
CREATE POLICY "Users can view their organization"
  ON organizations FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.organization_id = organizations.id
    )
  );

-- Also add a policy that allows authenticated users to view organizations
-- if they have a profile (helps with joins)
DROP POLICY IF EXISTS "Authenticated users with profiles can view organizations" ON organizations;
CREATE POLICY "Authenticated users with profiles can view organizations"
  ON organizations FOR SELECT
  USING (
    auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM profiles WHERE id = auth.uid()
    )
  );

-- Verify the policies
SELECT 
  '=== UPDATED POLICIES ===' as info;

SELECT 
  policyname,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'organizations'
ORDER BY cmd, policyname;

