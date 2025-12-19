-- ============================================
-- FIX WORKFLOWS RLS POLICIES
-- ============================================
-- Add INSERT, UPDATE, DELETE policies for workflows table

-- INSERT policies for workflows
DROP POLICY IF EXISTS "Admins and managers can create workflows" ON workflows;
CREATE POLICY "Admins and managers can create workflows"
  ON workflows FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('ADMIN', 'PORT_MANAGER', 'PORT_EXEC')
    )
  );

-- UPDATE policies for workflows
DROP POLICY IF EXISTS "Admins and managers can update workflows" ON workflows;
CREATE POLICY "Admins and managers can update workflows"
  ON workflows FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('ADMIN', 'PORT_MANAGER', 'PORT_EXEC')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('ADMIN', 'PORT_MANAGER', 'PORT_EXEC')
    )
  );

-- DELETE policies for workflows
DROP POLICY IF EXISTS "Admins and managers can delete workflows" ON workflows;
CREATE POLICY "Admins and managers can delete workflows"
  ON workflows FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('ADMIN', 'PORT_MANAGER')
    )
  );

-- ============================================
-- FIX WORKFLOW_STEPS RLS POLICIES
-- ============================================
-- Add INSERT, UPDATE, DELETE policies for workflow_steps table

-- INSERT policies for workflow_steps
DROP POLICY IF EXISTS "Admins and managers can create workflow steps" ON workflow_steps;
CREATE POLICY "Admins and managers can create workflow steps"
  ON workflow_steps FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('ADMIN', 'PORT_MANAGER', 'PORT_EXEC')
    )
  );

-- UPDATE policies for workflow_steps
DROP POLICY IF EXISTS "Admins and managers can update workflow steps" ON workflow_steps;
CREATE POLICY "Admins and managers can update workflow steps"
  ON workflow_steps FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('ADMIN', 'PORT_MANAGER', 'PORT_EXEC')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('ADMIN', 'PORT_MANAGER', 'PORT_EXEC')
    )
  );

-- DELETE policies for workflow_steps
DROP POLICY IF EXISTS "Admins and managers can delete workflow steps" ON workflow_steps;
CREATE POLICY "Admins and managers can delete workflow steps"
  ON workflow_steps FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('ADMIN', 'PORT_MANAGER')
    )
  );

