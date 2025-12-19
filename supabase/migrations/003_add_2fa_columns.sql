-- Add Two-Factor Authentication (2FA) columns to profiles table
-- Optional feature for enhanced security

ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS two_factor_enabled BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS two_factor_secret TEXT,
ADD COLUMN IF NOT EXISTS two_factor_verified_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS two_factor_backup_codes TEXT;

-- Add index for faster 2FA lookups
CREATE INDEX IF NOT EXISTS idx_profiles_2fa_enabled ON profiles(two_factor_enabled) WHERE two_factor_enabled = TRUE;

-- Add comment
COMMENT ON COLUMN profiles.two_factor_enabled IS 'Whether two-factor authentication is enabled for this user';
COMMENT ON COLUMN profiles.two_factor_secret IS 'Encrypted TOTP secret for 2FA (should be encrypted in production)';
COMMENT ON COLUMN profiles.two_factor_verified_at IS 'Timestamp when 2FA was first verified and enabled';
COMMENT ON COLUMN profiles.two_factor_backup_codes IS 'Comma-separated list of backup codes (should be hashed in production)';

