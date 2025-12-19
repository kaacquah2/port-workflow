-- ============================================
-- FIX INFINITE RECURSION IN RLS POLICIES
-- Migration: 005_fix_infinite_recursion_rls.sql
-- ============================================
-- This fixes the "infinite recursion detected in policy for relation 'profiles'" error
-- 
-- The issue: Policies that check admin status query the profiles table,
-- which triggers RLS again, creating infinite recursion.
-- 
-- Solution: Use SECURITY DEFINER functions to bypass RLS when checking roles.

-- STEP 1: Create SECURITY DEFINER functions to check user roles
-- These functions bypass RLS, preventing infinite recursion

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

CREATE OR REPLACE FUNCTION public.has_any_role(user_id UUID, check_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = user_id AND role::TEXT = ANY(check_roles)
  );
END;
$$;

-- STEP 2: Fix profiles RLS policies
-- Remove the problematic policy that causes recursion
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;

-- Create new policy using the SECURITY DEFINER function
CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT
  USING (public.is_admin(auth.uid()));

-- STEP 3: Fix organization RLS policies
-- Remove policies that cause recursion
DROP POLICY IF EXISTS "Admins can view all organizations" ON organizations;
DROP POLICY IF EXISTS "Authenticated users with profiles can view organizations" ON organizations;
DROP POLICY IF EXISTS "Authenticated users can view organizations" ON organizations;

-- Create new policies using the SECURITY DEFINER function
CREATE POLICY "Admins can view all organizations"
  ON organizations FOR SELECT
  USING (public.is_admin(auth.uid()));

-- The "Users can view their organization" policy is fine - it doesn't check roles,
-- just matches organization_id, so it won't cause recursion

-- Replace the problematic "Authenticated users with profiles" policy with a simpler one
CREATE POLICY "Authenticated users can view organizations"
  ON organizations FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- STEP 4: Fix audit_logs policy
DROP POLICY IF EXISTS "Admins and managers can view audit logs" ON audit_logs;
CREATE POLICY "Admins and managers can view audit logs"
  ON audit_logs FOR SELECT
  USING (
    public.has_any_role(auth.uid(), ARRAY['ADMIN', 'PORT_MANAGER', 'PORT_EXEC'])
  );

-- STEP 5: Grant execute permissions on the functions to authenticated users
GRANT EXECUTE ON FUNCTION public.is_admin(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_any_role(UUID, TEXT[]) TO authenticated;

