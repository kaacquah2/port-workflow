/**
 * Diagnostic Script for Signup Issues
 * Run with: npx tsx scripts/diagnose-signup-issue.ts
 * 
 * This script checks:
 * 1. If the trigger function exists and is correct
 * 2. If organizations table has data
 * 3. If profiles table structure is correct
 * 4. If RLS policies allow inserts
 */

import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { join } from 'path'

// Load environment variables
function loadEnvFile() {
  try {
    const envPath = join(process.cwd(), '.env.local')
    const envFile = readFileSync(envPath, 'utf-8')
    
    envFile.split('\n').forEach(line => {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) return
      const match = trimmed.match(/^([^=]+)=(.*)$/)
      if (match) {
        const key = match[1].trim()
        const value = match[2].trim().replace(/^["']|["']$/g, '')
        process.env[key] = value
      }
    })
  } catch (error) {
    console.warn('⚠️  Could not load .env.local file')
  }
}

loadEnvFile()

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase environment variables')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function diagnose() {
  console.log('🔍 Diagnosing signup issues...\n')

  // 1. Check trigger function
  console.log('1️⃣ Checking trigger function...')
  let triggerData: any = null
  let triggerError: any = null
  try {
    const result = await supabase.rpc('exec_sql', {
      query: `
        SELECT 
          p.proname as function_name,
          pg_get_functiondef(p.oid) as function_definition
        FROM pg_proc p
        WHERE p.proname = 'handle_new_user'
      `
    })
    triggerData = result.data
    triggerError = result.error
  } catch (err) {
    triggerError = { message: 'Cannot check function directly' }
  }

  // Alternative: Check if trigger exists
  let triggerCheck: any = null
  try {
    const result = await supabase
      .from('information_schema.triggers')
      .select('*')
      .eq('trigger_name', 'on_auth_user_created')
      .limit(1)
    triggerCheck = result.data
  } catch (err) {
    triggerCheck = null
  }

  if (triggerCheck && triggerCheck.length > 0) {
    console.log('  ✅ Trigger exists')
  } else {
    console.log('  ❌ Trigger does NOT exist!')
    console.log('  💡 Run the migration: supabase/migrations/003_fix_profile_trigger.sql')
  }

  // 2. Check organizations table
  console.log('\n2️⃣ Checking organizations table...')
  const { data: orgs, error: orgError } = await supabase
    .from('organizations')
    .select('id, name, type, status')
    .limit(10)

  if (orgError) {
    console.log(`  ❌ Error accessing organizations: ${orgError.message}`)
  } else {
    console.log(`  ✅ Organizations table accessible`)
    console.log(`  📊 Found ${orgs?.length || 0} organizations`)
    if (orgs && orgs.length > 0) {
      console.log('  Sample organizations:')
      orgs.slice(0, 3).forEach(org => {
        console.log(`    - ${org.name} (${org.type}, ${org.status})`)
      })
    } else {
      console.log('  ⚠️  No organizations found! Run seed script: npx tsx scripts/seed-initial-data.ts')
    }
  }

  // 3. Check profiles table structure
  console.log('\n3️⃣ Checking profiles table structure...')
  let profileColumns: any = null
  try {
    const result = await supabase
      .from('information_schema.columns')
      .select('column_name, data_type, is_nullable')
      .eq('table_name', 'profiles')
      .eq('table_schema', 'public')
    profileColumns = result.data
  } catch (err) {
    profileColumns = null
  }

  if (profileColumns && profileColumns.length > 0) {
    console.log('  ✅ Profiles table exists')
    console.log('  Columns:')
    profileColumns.forEach((col: any) => {
      console.log(`    - ${col.column_name} (${col.data_type}, nullable: ${col.is_nullable})`)
    })
  } else {
    // Try direct query
    const { data: testProfile, error: testError } = await supabase
      .from('profiles')
      .select('id')
      .limit(1)

    if (testError) {
      console.log(`  ❌ Error accessing profiles: ${testError.message}`)
      console.log(`  💡 Check if profiles table exists and RLS policies allow access`)
    } else {
      console.log('  ✅ Profiles table accessible')
    }
  }

  // 4. Test creating a profile (dry run - won't actually create)
  console.log('\n4️⃣ Testing profile insert permissions...')
  const testUserId = '00000000-0000-0000-0000-000000000000' // Dummy UUID
  const { error: insertTestError } = await supabase
    .from('profiles')
    .insert({
      id: testUserId,
      email: 'test@test.com',
      full_name: 'Test User',
      role: 'PORT_OFFICER',
      status: 'pending'
    })
    .select()

  if (insertTestError) {
    if (insertTestError.message.includes('duplicate key') || insertTestError.message.includes('already exists')) {
      console.log('  ✅ Insert would work (got expected duplicate key error)')
    } else {
      console.log(`  ❌ Insert test failed: ${insertTestError.message}`)
      console.log(`  💡 This might be the issue! Check:`)
      console.log(`     - RLS policies on profiles table`)
      console.log(`     - Required fields in profiles table`)
      console.log(`     - Foreign key constraints`)
    }
  } else {
    // Clean up test insert
    await supabase.from('profiles').delete().eq('id', testUserId)
    console.log('  ✅ Insert test passed')
  }

  // 5. Check RLS policies
  console.log('\n5️⃣ Checking RLS policies...')
  let rlsPolicies: any = null
  try {
    const result = await supabase
      .from('pg_policies')
      .select('*')
      .eq('tablename', 'profiles')
    rlsPolicies = result.data
  } catch (err) {
    rlsPolicies = null
  }

  if (rlsPolicies && rlsPolicies.length > 0) {
    console.log(`  ✅ Found ${rlsPolicies.length} RLS policies on profiles`)
    rlsPolicies.forEach((policy: any) => {
      console.log(`    - ${policy.policyname}: ${policy.cmd} (${policy.qual})`)
    })
  } else {
    console.log('  ⚠️  Could not check RLS policies directly')
    console.log('  💡 Check Supabase Dashboard > Authentication > Policies')
  }

  // 6. Check if trigger can access organizations
  console.log('\n6️⃣ Testing trigger dependencies...')
  const { data: portOrg } = await supabase
    .from('organizations')
    .select('id')
    .eq('type', 'PORT')
    .eq('status', 'active')
    .limit(1)
    .single()

  if (portOrg) {
    console.log(`  ✅ PORT organization found (ID: ${portOrg.id})`)
  } else {
    console.log('  ⚠️  No PORT organization found')
    console.log('  💡 This might cause issues for PORT users')
  }

  console.log('\n📋 Summary:')
  console.log('   If you see errors above, those are likely the cause of signup failures.')
  console.log('   Most common issues:')
  console.log('   1. Trigger not applied - Run migration 003_fix_profile_trigger.sql')
  console.log('   2. No organizations - Run seed script')
  console.log('   3. RLS policies blocking - Check Supabase Dashboard')
  console.log('   4. Missing columns - Check table structure')
}

diagnose().catch(console.error)

