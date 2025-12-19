-- Add RLS policies for payments INSERT, UPDATE, DELETE
-- This allows authenticated users to create payments and appropriate roles to manage them

-- Allow authenticated users to create payments
DROP POLICY IF EXISTS "Authenticated users can create payments" ON payments;
CREATE POLICY "Authenticated users can create payments"
  ON payments FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- Allow users to update their own payments or authorized roles to update any payment
DROP POLICY IF EXISTS "Users can update their payments" ON payments;
CREATE POLICY "Users can update their payments"
  ON payments FOR UPDATE
  USING (
    auth.uid() = paid_by OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('ADMIN', 'BANK_AGENT', 'PORT_EXEC', 'PORT_MANAGER')
    )
  );

-- Allow admins and authorized roles to delete payments
DROP POLICY IF EXISTS "Admins can delete payments" ON payments;
CREATE POLICY "Admins can delete payments"
  ON payments FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('ADMIN', 'PORT_EXEC')
    )
  );

