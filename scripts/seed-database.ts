/**
 * Seed script for Supabase database
 * Run with: npx tsx scripts/seed-database.ts
 * 
 * Note: This script needs to be updated to use actual database queries from @/lib/db/queries
 * instead of mock data. Use the query functions to seed the database.
 */

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase environment variables')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

async function seedDatabase() {
  console.log('Starting database seed...')

  try {
    // Seed Organizations
    console.log('Seeding organizations...')
    // Note: mockDb removed - use actual database queries instead
    const organizations: any[] = []
    console.log('⚠ Skipping organizations - mockDb removed, use database queries instead')
    for (const org of organizations) {
      const { error } = await supabase
        .from('organizations')
        .upsert({
          id: org.id,
          name: org.name,
          type: org.type,
          registration_number: org.registrationNumber,
          status: org.status,
          contact_email: org.contactEmail,
          contact_phone: org.contactPhone,
        }, { onConflict: 'id' })
      if (error) console.error(`Error seeding organization ${org.id}:`, error)
    }
    console.log(`✓ Seeded ${organizations.length} organizations`)

    // Note: Users/Profiles require auth.users to be created first
    // This would need to be done through Supabase Auth API
    console.log('⚠ Skipping users - create them through Supabase Auth first')

    // Seed Vessels
    console.log('Seeding vessels...')
    // Note: mockDb removed - use actual database queries instead
    const vessels: any[] = []
    console.log('⚠ Skipping vessels - mockDb removed, use database queries instead')
    for (const vessel of vessels) {
      const { error } = await supabase
        .from('vessels')
        .upsert({
          id: vessel.id,
          name: vessel.name,
          imo_number: vessel.imoNumber,
          flag: vessel.flag,
          type: vessel.type,
          arrival_date: vessel.arrivalDate,
          eta: vessel.eta,
          berth_number: vessel.berthNumber,
          status: vessel.status,
        }, { onConflict: 'id' })
      if (error) console.error(`Error seeding vessel ${vessel.id}:`, error)
    }
    console.log(`✓ Seeded ${vessels.length} vessels`)

    // Seed Cargo
    console.log('Seeding cargo...')
    // Note: mockDb removed - use actual database queries instead
    const cargo: any[] = []
    console.log('⚠ Skipping cargo - mockDb removed, use database queries instead')
    for (const item of cargo) {
      const { error } = await supabase
        .from('cargo')
        .upsert({
          id: item.id,
          vessel_id: item.vesselId,
          description: item.description,
          type: item.type,
          weight: item.weight,
          container_count: item.containerCount,
          shipper: item.shipper,
          consignee: item.consignee,
          status: item.status,
          insurance_verified: item.insuranceVerified,
          bank_guarantee_verified: item.bankGuaranteeVerified,
          customs_cleared: item.customsCleared,
        }, { onConflict: 'id' })
      if (error) console.error(`Error seeding cargo ${item.id}:`, error)
    }
    console.log(`✓ Seeded ${cargo.length} cargo items`)

    // Seed Berths
    console.log('Seeding berths...')
    // Note: mockDb removed - use actual database queries instead
    const berths: any[] = []
    console.log('⚠ Skipping berths - mockDb removed, use database queries instead')
    for (const berth of berths) {
      const { error } = await supabase
        .from('berths')
        .upsert({
          id: berth.id,
          number: berth.number,
          name: berth.name,
          type: berth.type,
          length: berth.length,
          depth: berth.depth,
          status: berth.status,
          vessel_id: berth.vesselId,
          assigned_at: berth.assignedAt,
          released_at: berth.releasedAt,
          capacity: berth.capacity,
        }, { onConflict: 'id' })
      if (error) console.error(`Error seeding berth ${berth.id}:`, error)
    }
    console.log(`✓ Seeded ${berths.length} berths`)

    // Seed Schedules
    console.log('Seeding schedules...')
    // Note: mockDb removed - use actual database queries instead
    const schedules: any[] = []
    console.log('⚠ Skipping schedules - mockDb removed, use database queries instead')
    for (const schedule of schedules) {
      const { error } = await supabase
        .from('schedules')
        .upsert({
          id: schedule.id,
          vessel_id: schedule.vesselId,
          vessel_name: schedule.vesselName,
          type: schedule.type,
          scheduled_date: schedule.scheduledDate,
          actual_date: schedule.actualDate,
          berth_id: schedule.berthId,
          berth_number: schedule.berthNumber,
          status: schedule.status,
          created_by: schedule.createdBy,
          notes: schedule.notes,
        }, { onConflict: 'id' })
      if (error) console.error(`Error seeding schedule ${schedule.id}:`, error)
    }
    console.log(`✓ Seeded ${schedules.length} schedules`)

    // Seed Approvals
    console.log('Seeding approvals...')
    // Note: mockDb removed - use actual database queries instead
    const approvals: any[] = []
    console.log('⚠ Skipping approvals - mockDb removed, use database queries instead')
    for (const approval of approvals) {
      const { error } = await supabase
        .from('approvals')
        .upsert({
          id: approval.id,
          type: approval.type,
          reference_id: approval.referenceId,
          requested_by: approval.requestedBy,
          requested_at: approval.requestedAt,
          approved_by: approval.approvedBy,
          approved_at: approval.approvedAt,
          status: approval.status,
          level: approval.level,
          next_approver: approval.nextApprover,
          comments: approval.comments,
          amount: approval.amount,
        }, { onConflict: 'id' })
      if (error) console.error(`Error seeding approval ${approval.id}:`, error)
    }
    console.log(`✓ Seeded ${approvals.length} approvals`)

    // Seed Documents
    console.log('Seeding documents...')
    // Note: mockDb removed - use actual database queries instead
    const documents: any[] = []
    console.log('⚠ Skipping documents - mockDb removed, use database queries instead')
    for (const doc of documents) {
      const { error } = await supabase
        .from('documents')
        .upsert({
          id: doc.id,
          name: doc.name,
          type: doc.type,
          reference_id: doc.referenceId,
          reference_type: doc.referenceType,
          uploaded_by: doc.uploadedBy,
          uploaded_at: doc.uploadedAt,
          verified: doc.verified,
          url: doc.url,
        }, { onConflict: 'id' })
      if (error) console.error(`Error seeding document ${doc.id}:`, error)
    }
    console.log(`✓ Seeded ${documents.length} documents`)

    // Seed Customs Entries
    console.log('Seeding customs entries...')
    // Note: mockDb removed - use actual database queries instead
    const customsEntries: any[] = []
    console.log('⚠ Skipping customs entries - mockDb removed, use database queries instead')
    for (const entry of customsEntries) {
      const { error } = await supabase
        .from('customs_entries')
        .upsert({
          id: entry.id,
          cargo_id: entry.cargoId,
          declaration_type: entry.declarationType,
          hs_code: entry.hsCode,
          declaration_number: entry.declarationNumber,
          declaration_date: entry.declarationDate,
          total_value: entry.totalValue,
          currency: entry.currency,
          duty_amount: entry.dutyAmount,
          tax_amount: entry.taxAmount,
          status: entry.status,
          risk_level: entry.riskLevel,
          inspection_required: entry.inspectionRequired,
          customs_officer: entry.customsOfficer,
          clearance_date: entry.clearanceDate,
        }, { onConflict: 'id' })
      if (error) console.error(`Error seeding customs entry ${entry.id}:`, error)
    }
    console.log(`✓ Seeded ${customsEntries.length} customs entries`)

    // Seed Workflows
    console.log('Seeding workflows...')
    // Note: mockDb removed - use actual database queries instead
    const workflows: any[] = []
    console.log('⚠ Skipping workflows - mockDb removed, use database queries instead')
    for (const workflow of workflows) {
      const { error: workflowError } = await supabase
        .from('workflows')
        .upsert({
          id: workflow.id,
          type: workflow.type,
          entity_id: workflow.entityId,
          triggered_by: workflow.triggeredBy,
          status: workflow.status,
          created_at: workflow.createdAt,
          completed_at: workflow.completedAt,
        }, { onConflict: 'id' })

      if (workflowError) {
        console.error(`Error seeding workflow ${workflow.id}:`, workflowError)
        continue
      }

      // Seed workflow steps
      for (const step of workflow.steps) {
        const { error: stepError } = await supabase
          .from('workflow_steps')
          .upsert({
            id: step.id,
            workflow_id: workflow.id,
            name: step.name,
            status: step.status,
            assigned_to: step.assignedTo,
            completed_by: step.completedBy,
            started_at: step.startedAt,
            completed_at: step.completedAt,
            automated_action: step.automatedAction,
          }, { onConflict: 'id' })
        if (stepError) console.error(`Error seeding workflow step ${step.id}:`, stepError)
      }
    }
    console.log(`✓ Seeded ${workflows.length} workflows`)

    // Seed Payments
    console.log('Seeding payments...')
    // Note: mockDb removed - use actual database queries instead
    const payments: any[] = []
    console.log('⚠ Skipping payments - mockDb removed, use database queries instead')
    for (const payment of payments) {
      const { error } = await supabase
        .from('payments')
        .upsert({
          id: payment.id,
          reference_id: payment.referenceId,
          reference_type: payment.referenceType,
          type: payment.type,
          amount: payment.amount,
          currency: payment.currency,
          paid_by: payment.paidBy,
          payment_method: payment.paymentMethod,
          transaction_id: payment.transactionId,
          status: payment.status,
          paid_at: payment.paidAt,
          verified_at: payment.verifiedAt,
          verified_by: payment.verifiedBy,
        }, { onConflict: 'id' })
      if (error) console.error(`Error seeding payment ${payment.id}:`, error)
    }
    console.log(`✓ Seeded ${payments.length} payments`)

    // Seed Invoices
    console.log('Seeding invoices...')
    // Note: mockDb removed - use actual database queries instead
    const invoices: any[] = []
    console.log('⚠ Skipping invoices - mockDb removed, use database queries instead')
    for (const invoice of invoices) {
      const { error } = await supabase
        .from('invoices')
        .upsert({
          id: invoice.id,
          invoice_number: invoice.invoiceNumber,
          reference_id: invoice.referenceId,
          reference_type: invoice.referenceType,
          issued_to: invoice.issuedTo,
          issued_to_name: invoice.issuedToName,
          issued_date: invoice.issuedDate,
          due_date: invoice.dueDate,
          status: invoice.status,
          items: invoice.items,
          subtotal: invoice.subtotal,
          tax: invoice.tax,
          total: invoice.total,
          currency: invoice.currency,
          payment_terms: invoice.paymentTerms,
          notes: invoice.notes,
          paid_at: invoice.paidAt,
          paid_by: invoice.paidBy,
        }, { onConflict: 'id' })
      if (error) console.error(`Error seeding invoice ${invoice.id}:`, error)
    }
    console.log(`✓ Seeded ${invoices.length} invoices`)

    // Seed Audit Logs
    console.log('Seeding audit logs...')
    // Note: mockDb removed - use actual database queries instead
    const auditLogs: any[] = []
    console.log('⚠ Skipping audit logs - mockDb removed, use database queries instead')
    for (const log of auditLogs) {
      const { error } = await supabase
        .from('audit_logs')
        .upsert({
          id: log.id,
          user_id: log.userId,
          user_name: log.userName,
          action: log.action,
          entity_type: log.entityType,
          entity_id: log.entityId,
          details: log.details,
          timestamp: log.timestamp,
          ip_address: log.ipAddress,
        }, { onConflict: 'id' })
      if (error) console.error(`Error seeding audit log ${log.id}:`, error)
    }
    console.log(`✓ Seeded ${auditLogs.length} audit logs`)

    console.log('\n✅ Database seeding completed successfully!')
  } catch (error) {
    console.error('❌ Error seeding database:', error)
    process.exit(1)
  }
}

seedDatabase()

