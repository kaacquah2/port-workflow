-- Fix payments table to allow TEXT reference_id instead of UUID
-- This allows reference IDs like "C002", "V001", "DEC-123456" etc.

-- First, drop the foreign key constraint if it exists (it shouldn't for reference_id)
-- Then alter the column type

ALTER TABLE payments 
  ALTER COLUMN reference_id TYPE TEXT;

-- Add a comment explaining the change
COMMENT ON COLUMN payments.reference_id IS 'Reference ID can be UUID or text identifier (e.g., C002, V001, DEC-123456)';

