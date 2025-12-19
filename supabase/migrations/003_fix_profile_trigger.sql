-- ============================================
-- FIX PROFILE CREATION TRIGGER
-- Migration: 003_fix_profile_trigger.sql
-- ============================================
-- This migration fixes the handle_new_user() function to:
-- 1. Include phone number from user metadata
-- 2. Attempt to find or create organization based on organization_type
-- 3. Auto-create PORT organization if none exists for PORT users

-- Updated function to create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_org_type organization_type;
  v_org_id UUID;
  v_phone TEXT;
BEGIN
  -- Extract organization type from metadata
  v_org_type := COALESCE((NEW.raw_user_meta_data->>'organization_type')::organization_type, 'PORT');
  v_phone := COALESCE(NEW.raw_user_meta_data->>'phone', NULL);

  -- Try to find an existing organization of the same type
  -- For PORT type, try to find the main port authority organization
  -- For other types, find the first active organization of that type
  SELECT id INTO v_org_id
  FROM public.organizations
  WHERE type = v_org_type
    AND status = 'active'
  ORDER BY created_at ASC
  LIMIT 1;

  -- If no organization found and it's PORT type, create a default one
  -- For other types, leave as NULL (admin will need to link manually)
  IF v_org_id IS NULL AND v_org_type = 'PORT' THEN
    INSERT INTO public.organizations (
      name,
      type,
      registration_number,
      status,
      contact_email,
      contact_phone
    ) VALUES (
      'Ghana Ports and Harbours Authority',
      'PORT',
      'GPHA-' || to_char(NOW(), 'YYYYMMDD') || '-' || substr(md5(random()::text), 1, 6),
      'active',
      COALESCE(NEW.email, 'admin@ghaports.gov.gh'),
      COALESCE(v_phone, '+233 24 123 4567')
    )
    RETURNING id INTO v_org_id;
  END IF;

  -- Create profile with all available data
  INSERT INTO public.profiles (id, email, full_name, phone, organization_id, role, status)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    v_phone,
    v_org_id, -- Will be NULL for non-PORT types if no org exists
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'PORT_OFFICER'),
    'pending'
  );
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error for debugging but don't fail user creation
    -- This allows auth user to be created even if profile creation fails
    -- Admin can fix the profile manually later
    RAISE WARNING 'Error in handle_new_user for user %: %', NEW.email, SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- The trigger is already created in 001_initial_schema.sql, so we don't need to recreate it
-- But we'll ensure it exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

