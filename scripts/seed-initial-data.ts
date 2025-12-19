/**
 * Seed Initial Data Script
 * Run with: npx tsx scripts/seed-initial-data.ts
 * 
 * This script creates:
 * 1. Organizations of each type
 * 2. An admin user (you'll need to set password manually in Supabase)
 */

import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { join } from 'path'

// Load environment variables from .env.local
function loadEnvFile() {
  try {
    const envPath = join(process.cwd(), '.env.local')
    const envFile = readFileSync(envPath, 'utf-8')
    const envVars: Record<string, string> = {}
    
    envFile.split('\n').forEach(line => {
      const trimmed = line.trim()
      // Skip comments and empty lines
      if (!trimmed || trimmed.startsWith('#')) return
      
      const match = trimmed.match(/^([^=]+)=(.*)$/)
      if (match) {
        const key = match[1].trim()
        const value = match[2].trim().replace(/^["']|["']$/g, '') // Remove quotes
        envVars[key] = value
        process.env[key] = value
      }
    })
    
    return envVars
  } catch (error) {
    console.warn('⚠️  Could not load .env.local file, using process.env')
    return {}
  }
}

// Load .env.local if it exists
loadEnvFile()

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase environment variables')
  console.error('Required: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function seedInitialData() {
  console.log('🌱 Starting initial data seed...\n')

  try {
    // 1. Create Organizations
    console.log('📦 Creating organizations...')
    
    const organizations = [
      {
        name: 'Ghana Ports and Harbours Authority',
        type: 'PORT',
        registrationNumber: 'GPHA-001',
        status: 'active',
        contactEmail: 'admin@ghaports.gov.gh',
        contactPhone: '+233 24 123 4567',
      },
      {
        name: 'Sample Import Company Ltd',
        type: 'IMPORTER',
        registrationNumber: 'IMP-001',
        status: 'active',
        contactEmail: 'contact@sampleimport.com',
        contactPhone: '+233 24 234 5678',
      },
      {
        name: 'Sample Export Company Ltd',
        type: 'EXPORTER',
        registrationNumber: 'EXP-001',
        status: 'active',
        contactEmail: 'contact@sampleexport.com',
        contactPhone: '+233 24 345 6789',
      },
      {
        name: 'Sample Bank Ltd',
        type: 'BANK',
        registrationNumber: 'BNK-001',
        status: 'active',
        contactEmail: 'contact@samplebank.com',
        contactPhone: '+233 24 456 7890',
      },
      {
        name: 'Sample Insurance Company Ltd',
        type: 'INSURANCE',
        registrationNumber: 'INS-001',
        status: 'active',
        contactEmail: 'contact@sampleinsurance.com',
        contactPhone: '+233 24 567 8901',
      },
      {
        name: 'Sample Shipping Company Ltd',
        type: 'SHIPPING',
        registrationNumber: 'SHP-001',
        status: 'active',
        contactEmail: 'contact@sampleshipping.com',
        contactPhone: '+233 24 678 9012',
      },
      {
        name: 'Ghana Customs Authority',
        type: 'CUSTOMS',
        registrationNumber: 'CST-001',
        status: 'active',
        contactEmail: 'admin@customs.gov.gh',
        contactPhone: '+233 24 789 0123',
      },
    ]

    const createdOrgs: any[] = []
    for (const org of organizations) {
      // Check if organization already exists
      const { data: existing } = await supabase
        .from('organizations')
        .select('id, name, type')
        .eq('registration_number', org.registrationNumber)
        .single()

      if (existing) {
        console.log(`  ⏭️  Organization ${org.name} already exists`)
        createdOrgs.push(existing)
        continue
      }

      const { data, error } = await supabase
        .from('organizations')
        .insert({
          name: org.name,
          type: org.type,
          registration_number: org.registrationNumber,
          status: org.status,
          contact_email: org.contactEmail,
          contact_phone: org.contactPhone,
        })
        .select()
        .single()

      if (error) {
        console.error(`  ❌ Error creating ${org.name}:`, error.message)
      } else {
        console.log(`  ✅ Created organization: ${org.name}`)
        createdOrgs.push(data)
      }
    }

    console.log(`\n✅ Created/verified ${createdOrgs.length} organizations\n`)

    // 2. Create Admin User
    console.log('👤 Creating admin user...')
    
    const adminEmail = 'admin@ghaports.gov.gh'
    const adminPassword = 'Admin@1234' // Change this after first login!
    const adminName = 'System Administrator'

    // Check if admin user already exists by checking profiles table
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('id, email, status, organization_id')
      .eq('email', adminEmail)
      .maybeSingle()
    
    if (existingProfile) {
      console.log(`  ⏭️  Admin user ${adminEmail} already exists`)
      
      // Update profile to ensure it's active and linked to PORT org
      let portOrg = createdOrgs.find(o => o.type === 'PORT')
      if (!portOrg) {
        const { data: portOrgData } = await supabase
          .from('organizations')
          .select('id, name, type')
          .eq('type', 'PORT')
          .eq('status', 'active')
          .limit(1)
          .maybeSingle()
        if (portOrgData) portOrg = portOrgData
      }
      
      if (portOrg && (!existingProfile.organization_id || existingProfile.status !== 'active')) {
        const { error: updateError } = await supabase
          .from('profiles')
          .update({
            organization_id: portOrg.id,
            status: 'active',
            role: 'ADMIN',
          })
          .eq('id', existingProfile.id)
        
        if (updateError) {
          console.error(`  ⚠️  Warning: Could not update admin profile:`, updateError.message)
        } else {
          console.log(`  ✅ Updated admin profile to active status`)
        }
      }
      
      console.log(`  📝 To reset password, use Supabase Dashboard`)
    } else {
      // Find PORT organization for admin (fetch from DB if not in createdOrgs)
      let portOrg = createdOrgs.find(o => o.type === 'PORT')
      if (!portOrg) {
        const { data: portOrgData } = await supabase
          .from('organizations')
          .select('id, name, type')
          .eq('type', 'PORT')
          .eq('status', 'active')
          .limit(1)
          .maybeSingle()
        
        if (portOrgData) {
          portOrg = portOrgData
        } else {
          throw new Error('PORT organization not found. Cannot create admin user.')
        }
      }

      // Create auth user using admin API
      // Note: This requires proper Supabase admin API setup
      try {
        const { data: authData, error: authError } = await supabase.auth.admin.createUser({
          email: adminEmail,
          password: adminPassword,
          email_confirm: true,
          user_metadata: {
            full_name: adminName,
            role: 'ADMIN',
            organization_type: 'PORT',
          },
        })

        if (authError) {
          // If user already exists in auth, try to get it
          if (authError.message.includes('already registered') || authError.message.includes('already exists')) {
            console.log(`  ⚠️  User exists in auth but not in profiles. Checking...`)
            // The trigger should have created the profile, let's check again
            const { data: newProfile } = await supabase
              .from('profiles')
              .select('id, email')
              .eq('email', adminEmail)
              .maybeSingle()
            
            if (newProfile) {
              // Update the newly created profile
              const { error: updateError } = await supabase
                .from('profiles')
                .update({
                  organization_id: portOrg.id,
                  status: 'active',
                  role: 'ADMIN',
                })
                .eq('id', newProfile.id)
              
              if (updateError) {
                console.error(`  ❌ Error updating profile:`, updateError.message)
              } else {
                console.log(`  ✅ Admin user profile updated`)
              }
            }
          } else {
            // For other errors, provide manual instructions
            console.log(`  ⚠️  Could not create admin user via API: ${authError.message}`)
            console.log(`  📝 Manual Setup Required:`)
            console.log(`     1. Go to Supabase Dashboard > Authentication > Users`)
            console.log(`     2. Click "Add User" > "Create new user"`)
            console.log(`     3. Email: ${adminEmail}`)
            console.log(`     4. Password: ${adminPassword}`)
            console.log(`     5. Auto Confirm User: Yes`)
            console.log(`     6. After creation, update the profile in the database:`)
            console.log(`        - Set role to 'ADMIN'`)
            console.log(`        - Set status to 'active'`)
            console.log(`        - Link to PORT organization (ID: ${portOrg.id})`)
            return // Don't throw, just skip admin creation
          }
        } else if (authData?.user) {
          // Update profile with organization and active status
          const { error: profileError } = await supabase
            .from('profiles')
            .update({
              organization_id: portOrg.id,
              status: 'active',
              role: 'ADMIN',
            })
            .eq('id', authData.user.id)

          if (profileError) {
            console.error(`  ❌ Error updating admin profile:`, profileError.message)
            console.log(`  💡 You may need to update the profile manually in Supabase Dashboard`)
          } else {
            console.log(`  ✅ Created admin user: ${adminEmail}`)
            console.log(`  🔑 Password: ${adminPassword}`)
            console.log(`  ⚠️  IMPORTANT: Change this password after first login!`)
          }
        }
      } catch (error: any) {
        console.log(`  ⚠️  Could not create admin user automatically`)
        console.log(`  📝 Manual Setup Instructions:`)
        console.log(`     1. Sign up at: http://localhost:3000 (or your app URL)`)
        console.log(`     2. Email: ${adminEmail}`)
        console.log(`     3. Password: ${adminPassword}`)
        console.log(`     4. Role: Select ADMIN (if available) or PORT_MANAGER`)
        console.log(`     5. After signup, update in Supabase Dashboard:`)
        console.log(`        - Set role to 'ADMIN' in profiles table`)
        console.log(`        - Set status to 'active'`)
        console.log(`        - Link to PORT organization`)
        // Don't throw - allow script to complete
      }
    }

    console.log('\n✅ Initial data seeding completed!')
    console.log('\n📋 Summary:')
    console.log(`   ✅ Organizations: ${createdOrgs.length} created/verified`)
    if (existingProfile) {
      console.log(`   ✅ Admin User: ${adminEmail} (already exists)`)
    } else {
      console.log(`   ⚠️  Admin User: ${adminEmail} (manual setup required - see instructions above)`)
    }
    console.log(`\n🚀 Next steps:`)
    if (!existingProfile) {
      console.log(`   1. Create admin user manually (see instructions above)`)
      console.log(`   2. OR sign up at your app URL and update role to ADMIN in Supabase`)
    }
    console.log(`   ${existingProfile ? '1' : '3'}. Login with admin credentials`)
    console.log(`   ${existingProfile ? '2' : '4'}. Change admin password`)
    console.log(`   ${existingProfile ? '3' : '5'}. Review and activate pending users`)
    console.log(`   ${existingProfile ? '4' : '6'}. Link users to organizations if needed`)

  } catch (error: any) {
    console.error('\n❌ Error seeding initial data:', error.message)
    process.exit(1)
  }
}

seedInitialData()

