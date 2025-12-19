-- ============================================
-- FIX INFINITE RECURSION IN RLS POLICIES
-- This fixes the "infinite recursion detected in policy for relation 'profiles'" error
-- ============================================
-- The issue: Policies that check admin status query the profiles table,
-- which triggers RLS again, creating infinite recursion.
-- Solution: Use a SECURITY DEFINER function to bypass RLS when checking admin status.

-- STEP 1: Create a SECURITY DEFINER function to check if user is admin
-- This function bypasses RLS, preventing infinite recursion
CREATE OR REPLACE FUNCTION public.is_admin(user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = user_id AND role = 'ADMIN'
  );
END;
$$;

-- STEP 2: Create a function to check if user has a specific role
CREATE OR REPLACE FUNCTION public.has_role(user_id UUID, check_role TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = user_id AND role::TEXT = check_role
  );
END;
$$;

-- STEP 3: Fix profiles RLS policies
-- Remove the problematic policy that causes recursion
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;

-- Create new policy using the SECURITY DEFINER function
CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT
  USING (public.is_admin(auth.uid()));

-- Ensure users can view their own profile (this one is fine, no recursion)
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

-- STEP 4: Fix organization RLS policies
-- Remove policies that cause recursion
DROP POLICY IF EXISTS "Admins can view all organizations" ON organizations;
DROP POLICY IF EXISTS "Users can view their organization" ON organizations;
DROP POLICY IF EXISTS "Authenticated users with profiles can view organizations" ON organizations;
DROP POLICY IF EXISTS "Authenticated users can view organizations" ON organizations;

-- Create new policies using the SECURITY DEFINER function
CREATE POLICY "Admins can view all organizations"
  ON organizations FOR SELECT
  USING (public.is_admin(auth.uid()));

CREATE POLICY "Users can view their organization"
  ON organizations FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.organization_id = organizations.id
    )
  );

-- This one also needs fixing - it queries profiles which can cause issues
-- Let's create a simpler version that doesn't query profiles in the policy
CREATE POLICY "Authenticated users can view organizations"
  ON organizations FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- STEP 5: Check for other policies that might have the same issue
-- Let's look for any other policies that query profiles to check roles
SELECT 
  '=== CHECKING FOR OTHER PROBLEMATIC POLICIES ===' as info;

SELECT 
  schemaname,
  tablename,
  policyname,
  cmd,
  qual
FROM pg_policies
WHERE qual::TEXT LIKE '%profiles%role%'
   OR qual::TEXT LIKE '%role%profiles%'
ORDER BY tablename, policyname;

-- STEP 6: Fix audit_logs policy if it exists
DROP POLICY IF EXISTS "Admins and managers can view audit logs" ON audit_logs;
CREATE POLICY "Admins and managers can view audit logs"
  ON audit_logs FOR SELECT
  USING (
    public.has_role(auth.uid(), 'ADMIN')
    OR public.has_role(auth.uid(), 'PORT_MANAGER')
    OR public.has_role(auth.uid(), 'PORT_EXEC')
  );

-- STEP 7: Verify the fix
SELECT 
  '=== VERIFIED POLICIES ===' as info;

SELECT 
  tablename,
  policyname,
  cmd,
  CASE 
    WHEN qual::TEXT LIKE '%is_admin%' OR qual::TEXT LIKE '%has_role%' THEN '✅ Using SECURITY DEFINER function'
    WHEN qual::TEXT LIKE '%profiles%role%' OR qual::TEXT LIKE '%role%profiles%' THEN '⚠️  May cause recursion'
    ELSE '✅ Safe'
  END as status
FROM pg_policies
WHERE tablename IN ('profiles', 'organizations', 'audit_logs')
ORDER BY tablename, policyname;

-- STEP 8: Grant execute permissions on the functions to authenticated users
GRANT EXECUTE ON FUNCTION public.is_admin(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(UUID, TEXT) TO authenticated;

-- STEP 9: Test that the function works
SELECT 
  '=== TESTING FUNCTIONS ===' as info;

-- This should work without recursion
-- Note: auth.uid() will be null in SQL editor, but will work in app context
SELECT 
  public.is_admin(auth.uid()) as current_user_is_admin,
  auth.uid() as current_user_id;

