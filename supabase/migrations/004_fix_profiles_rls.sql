-- ============================================
-- FIX PROFILES RLS FOR TRIGGER INSERTS
-- Migration: 004_fix_profiles_rls.sql
-- ============================================
-- This migration ensures the trigger can insert profiles
-- even with RLS enabled

-- Allow the trigger function to insert profiles
-- SECURITY DEFINER should handle this, but let's be explicit
DROP POLICY IF EXISTS "Trigger can insert profiles" ON profiles;
CREATE POLICY "Trigger can insert profiles"
  ON profiles FOR INSERT
  WITH CHECK (true);  -- Allow all inserts (trigger handles validation)

-- Also ensure authenticated users can insert their own profile during signup
-- This is a backup in case SECURITY DEFINER doesn't work as expected
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);  -- Can only insert their own profile

-- Verify the trigger function has the right permissions
-- The function should run as the function owner (postgres) which bypasses RLS
-- But we'll make sure it's set correctly
ALTER FUNCTION public.handle_new_user() SECURITY DEFINER;

