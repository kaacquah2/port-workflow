-- ============================================
-- CREATE MISSING PROFILE FOR EXISTING USER
-- Run this in Supabase SQL Editor
-- ============================================
-- This script creates a profile for a user who exists in auth.users
-- but doesn't have a profile in the profiles table

-- Replace this email with the actual email you're using
-- Note: The user mentioned "admin@ghasports.gov.gh" - adjust if needed
DO $$
DECLARE
  v_user_id UUID;
  v_user_email TEXT;
  v_user_metadata JSONB;
  v_org_id UUID;
  v_full_name TEXT;
  v_phone TEXT;
  v_role user_role := 'ADMIN';
  v_profile_exists BOOLEAN;
BEGIN
  -- Set the email to search for
  v_user_email := 'admin@ghasports.gov.gh';
  
  -- Try to find the user in auth.users
  SELECT id, email, raw_user_meta_data
  INTO v_user_id, v_user_email, v_user_metadata
  FROM auth.users
  WHERE email = v_user_email
  LIMIT 1;
  
  -- Check if user exists
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'User with email % not found in auth.users', v_user_email;
  END IF;
  
  RAISE NOTICE 'Found user: % (ID: %)', v_user_email, v_user_id;
  
  -- Check if profile already exists
  SELECT EXISTS(SELECT 1 FROM profiles WHERE id = v_user_id) INTO v_profile_exists;
  
  IF v_profile_exists THEN
    RAISE NOTICE 'Profile already exists for user %. Updating to ADMIN...', v_user_email;
    
    -- Update existing profile to ADMIN
    UPDATE profiles
    SET 
      role = 'ADMIN',
      status = 'active',
      full_name = COALESCE(full_name, COALESCE(v_user_metadata->>'full_name', 'Administrator')),
      updated_at = NOW()
    WHERE id = v_user_id;
    
    RAISE NOTICE '✅ Profile updated successfully!';
  ELSE
    RAISE NOTICE 'Profile does not exist. Creating new profile...';
    
    -- Extract metadata
    v_full_name := COALESCE(v_user_metadata->>'full_name', 'Administrator');
    v_phone := v_user_metadata->>'phone';
    
    -- Find or create a PORT organization
    SELECT id INTO v_org_id
    FROM organizations
    WHERE type = 'PORT' AND status = 'active'
    ORDER BY created_at ASC
    LIMIT 1;
    
    -- If no PORT organization exists, create one
    IF v_org_id IS NULL THEN
      RAISE NOTICE 'No PORT organization found. Creating default PORT organization...';
      
      INSERT INTO organizations (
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
        v_user_email,
        COALESCE(v_phone, '+233 24 123 4567')
      )
      RETURNING id INTO v_org_id;
      
      RAISE NOTICE '✅ Created PORT organization: %', v_org_id;
    ELSE
      RAISE NOTICE 'Using existing PORT organization: %', v_org_id;
    END IF;
    
    -- Create the profile
    INSERT INTO profiles (
      id,
      email,
      full_name,
      phone,
      organization_id,
      role,
      status
    ) VALUES (
      v_user_id,
      v_user_email,
      v_full_name,
      v_phone,
      v_org_id,
      v_role,
      'active'
    );
    
    RAISE NOTICE '✅ Profile created successfully!';
    RAISE NOTICE '   User ID: %', v_user_id;
    RAISE NOTICE '   Email: %', v_user_email;
    RAISE NOTICE '   Name: %', v_full_name;
    RAISE NOTICE '   Role: %', v_role;
    RAISE NOTICE '   Organization ID: %', v_org_id;
  END IF;
  
  -- Verify the profile
  RAISE NOTICE '';
  RAISE NOTICE '=== PROFILE VERIFICATION ===';
  PERFORM (
    SELECT 
      p.id,
      p.email,
      p.full_name,
      p.role,
      p.status,
      p.organization_id,
      o.name as organization_name
    FROM profiles p
    LEFT JOIN organizations o ON p.organization_id = o.id
    WHERE p.id = v_user_id
  );
  
EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Error creating profile: % (SQLSTATE: %)', SQLERRM, SQLSTATE;
END $$;

-- ============================================
-- VERIFICATION QUERY
-- Run this separately to verify the profile was created
-- ============================================
SELECT 
  p.id,
  p.email,
  p.full_name,
  p.phone,
  p.role,
  p.status,
  p.organization_id,
  o.name as organization_name,
  o.type as organization_type,
  p.created_at,
  p.last_login
FROM profiles p
LEFT JOIN organizations o ON p.organization_id = o.id
WHERE p.email = 'admin@ghasports.gov.gh';

-- ============================================
-- ALTERNATIVE: If the email is different, use this version
-- ============================================
-- Just change the email in the DO block above, or use this query to find users:
-- SELECT id, email, created_at FROM auth.users ORDER BY created_at DESC LIMIT 10;

