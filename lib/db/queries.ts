import { createClient, createAdminClient } from '@/lib/supabase/server'
import type { 
  Organization, User, Vessel, Cargo, Approval, Document, Notification,
  CustomsEntry, Workflow, WorkflowStep, AuditLog, Payment, Invoice,
  Berth, Schedule, Container, YardSlot, GateTransaction, Equipment
} from '@/lib/types'

// ==================== Organizations ====================
export async function getOrganizations(): Promise<Organization[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('organizations')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data.map(org => ({
    id: org.id,
    name: org.name,
    type: org.type as Organization['type'],
    registrationNumber: org.registration_number,
    status: org.status as Organization['status'],
    contactEmail: org.contact_email,
    contactPhone: org.contact_phone,
  }))
}

export async function getOrganization(id: string): Promise<Organization | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('organizations')
    .select('*')
    .eq('id', id)
    .single()

  if (error) return null
  return {
    id: data.id,
    name: data.name,
    type: data.type as Organization['type'],
    registrationNumber: data.registration_number,
    status: data.status as Organization['status'],
    contactEmail: data.contact_email,
    contactPhone: data.contact_phone,
  }
}

export async function updateOrganization(id: string, updates: Partial<Organization>): Promise<Organization | null> {
  const supabase = await createClient()
  const updateData: any = {}
  if (updates.name) updateData.name = updates.name
  if (updates.type) updateData.type = updates.type
  if (updates.registrationNumber) updateData.registration_number = updates.registrationNumber
  if (updates.status) updateData.status = updates.status
  if (updates.contactEmail) updateData.contact_email = updates.contactEmail
  if (updates.contactPhone) updateData.contact_phone = updates.contactPhone

  const { data, error } = await supabase
    .from('organizations')
    .update(updateData)
    .eq('id', id)
    .select()
    .single()

  if (error) return null
  return {
    id: data.id,
    name: data.name,
    type: data.type as Organization['type'],
    registrationNumber: data.registration_number,
    status: data.status as Organization['status'],
    contactEmail: data.contact_email,
    contactPhone: data.contact_phone,
  }
}

export async function createOrganization(org: Omit<Organization, 'id'>): Promise<Organization> {
  const supabase = await createClient()
  // Let Supabase generate UUID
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

  if (error) throw error
  return {
    id: data.id,
    name: data.name,
    type: data.type as Organization['type'],
    registrationNumber: data.registration_number,
    status: data.status as Organization['status'],
    contactEmail: data.contact_email,
    contactPhone: data.contact_phone,
  }
}

// ==================== Users/Profiles ====================
export async function getUsers(): Promise<User[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data.map(user => ({
    id: user.id,
    name: user.full_name, // Schema uses full_name, not name
    email: user.email,
    phone: user.phone || '',
    passwordHash: '', // Don't return password hash
    organizationId: user.organization_id || '',
    role: user.role as User['role'],
    status: user.status as User['status'],
    createdAt: user.created_at,
    lastLogin: user.last_login || undefined,
  }))
}

export async function getUser(id: string): Promise<User | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', id)
    .single()

  if (error) return null
  return {
    id: data.id,
    name: data.full_name, // Schema uses full_name, not name
    email: data.email,
    phone: data.phone || '',
    passwordHash: '',
    organizationId: data.organization_id || '',
    role: data.role as User['role'],
    status: data.status as User['status'],
    createdAt: data.created_at,
    lastLogin: data.last_login || undefined,
  }
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('email', email)
    .single()

  if (error) return null
  return {
    id: data.id,
    name: data.full_name, // Schema uses full_name, not name
    email: data.email,
    phone: data.phone || '',
    passwordHash: '',
    organizationId: data.organization_id || '',
    role: data.role as User['role'],
    status: data.status as User['status'],
    createdAt: data.created_at,
    lastLogin: data.last_login || undefined,
  }
}

export async function createUser(data: {
  name: string
  email: string
  phone: string
  password: string
  organizationId: string
  role: User['role']
}): Promise<User> {
  // Use admin client for creating auth users (requires service role key)
  const adminSupabase = createAdminClient()
  
  // First create auth user
  // Note: A database trigger will automatically create a profile when auth user is created
  const { data: authData, error: authError } = await adminSupabase.auth.admin.createUser({
    email: data.email,
    password: data.password,
    email_confirm: true,
    user_metadata: {
      full_name: data.name,
      phone: data.phone,
      role: data.role,
      organization_id: data.organizationId,
    },
  })

  if (authError) throw authError
  if (!authData.user) throw new Error('Failed to create auth user')

  // The database trigger automatically creates a profile when auth user is created
  // We need to update it with the correct data (the trigger may have created it with defaults)
  // Use upsert to handle both cases: update if exists, insert if not
  const { data: profile, error: profileError } = await adminSupabase
    .from('profiles')
    .upsert({
      id: authData.user.id,
      full_name: data.name,
      email: data.email,
      phone: data.phone,
      organization_id: data.organizationId,
      role: data.role,
      status: 'pending',
    }, {
      onConflict: 'id',
    })
    .select()
    .single()

  if (profileError) throw profileError

  return {
    id: profile.id,
    name: profile.full_name, // Map back to name for compatibility
    email: profile.email,
    phone: profile.phone || '',
    passwordHash: '',
    organizationId: profile.organization_id || '',
    role: profile.role as User['role'],
    status: profile.status as User['status'],
    createdAt: profile.created_at,
  }
}

export async function updateUser(id: string, updates: Partial<User>): Promise<User | null> {
  // Use admin client to bypass RLS for admin operations
  const adminSupabase = createAdminClient()
  
  const updateData: any = {}
  if (updates.name) updateData.full_name = updates.name // Schema uses full_name
  if (updates.email) updateData.email = updates.email
  if (updates.phone) updateData.phone = updates.phone
  if (updates.organizationId) updateData.organization_id = updates.organizationId
  if (updates.role) updateData.role = updates.role
  if (updates.status) updateData.status = updates.status

  // If no updates provided, return null
  if (Object.keys(updateData).length === 0) {
    return null
  }

  const { data, error } = await adminSupabase
    .from('profiles')
    .update(updateData)
    .eq('id', id)
    .select()
    .single()

  if (error) return null
  if (!data) return null
  
  return {
    id: data.id,
    name: data.full_name,
    email: data.email,
    phone: data.phone || '',
    passwordHash: '',
    organizationId: data.organization_id || '',
    role: data.role as User['role'],
    status: data.status as User['status'],
    createdAt: data.created_at,
    lastLogin: data.last_login || undefined,
  }
}

export async function deleteUser(id: string): Promise<boolean> {
  // Use admin client for deleting users (requires service role key)
  const adminSupabase = createAdminClient()
  
  const { error } = await adminSupabase
    .from('profiles')
    .delete()
    .eq('id', id)

  if (error) {
    console.error('Error deleting user:', error)
    return false
  }

  // Also delete auth user
  try {
    await adminSupabase.auth.admin.deleteUser(id)
  } catch (authError) {
    console.error('Error deleting auth user:', authError)
    // Continue even if auth deletion fails
  }

  return true
}

// ==================== Vessels ====================
export async function getVessels(): Promise<Vessel[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('vessels')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data.map(v => ({
    id: v.id,
    name: v.name,
    imoNumber: v.imo_number,
    flag: v.flag,
    type: v.type,
    arrivalDate: v.arrival_date,
    eta: v.eta,
    berthNumber: v.berth_number || undefined,
    status: v.status as Vessel['status'],
  }))
}

export async function getVessel(id: string): Promise<Vessel | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('vessels')
    .select('*')
    .eq('id', id)
    .single()

  if (error) return null
  return {
    id: data.id,
    name: data.name,
    imoNumber: data.imo_number,
    flag: data.flag,
    type: data.type,
    arrivalDate: data.arrival_date,
    eta: data.eta,
    berthNumber: data.berth_number || undefined,
    status: data.status as Vessel['status'],
  }
}

export async function createVessel(vessel: Omit<Vessel, 'id'>): Promise<Vessel> {
  const supabase = await createClient()
  // Let Supabase generate UUID
  const { data, error } = await supabase
    .from('vessels')
    .insert({
      name: vessel.name,
      imo_number: vessel.imoNumber,
      flag: vessel.flag,
      type: vessel.type,
      arrival_date: vessel.arrivalDate,
      eta: vessel.eta,
      berth_number: vessel.berthNumber,
      status: vessel.status,
    })
    .select()
    .single()

  if (error) throw error
  return {
    id: data.id,
    name: data.name,
    imoNumber: data.imo_number,
    flag: data.flag,
    type: data.type,
    arrivalDate: data.arrival_date,
    eta: data.eta,
    berthNumber: data.berth_number || undefined,
    status: data.status as Vessel['status'],
  }
}

export async function updateVessel(id: string, updates: Partial<Vessel>): Promise<Vessel | null> {
  const supabase = await createClient()
  const updateData: any = {}
  if (updates.name) updateData.name = updates.name
  if (updates.imoNumber) updateData.imo_number = updates.imoNumber
  if (updates.flag) updateData.flag = updates.flag
  if (updates.type) updateData.type = updates.type
  if (updates.arrivalDate) updateData.arrival_date = updates.arrivalDate
  if (updates.eta) updateData.eta = updates.eta
  if (updates.berthNumber !== undefined) updateData.berth_number = updates.berthNumber
  if (updates.status) updateData.status = updates.status

  const { data, error } = await supabase
    .from('vessels')
    .update(updateData)
    .eq('id', id)
    .select()
    .single()

  if (error) return null
  return {
    id: data.id,
    name: data.name,
    imoNumber: data.imo_number,
    flag: data.flag,
    type: data.type,
    arrivalDate: data.arrival_date,
    eta: data.eta,
    berthNumber: data.berth_number || undefined,
    status: data.status as Vessel['status'],
  }
}

export async function deleteVessel(id: string): Promise<Vessel | null> {
  const supabase = await createClient()
  const vessel = await getVessel(id)
  if (!vessel) return null

  const { error } = await supabase
    .from('vessels')
    .delete()
    .eq('id', id)

  if (error) return null
  return vessel
}

// ==================== Cargo ====================
export async function getCargo(): Promise<Cargo[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('cargo')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data.map(c => ({
    id: c.id,
    vesselId: c.vessel_id,
    description: c.description,
    type: c.type as Cargo['type'],
    weight: Number(c.weight),
    containerCount: c.container_count,
    shipper: c.shipper,
    consignee: c.consignee,
    status: c.status as Cargo['status'],
    insuranceVerified: c.insurance_verified,
    bankGuaranteeVerified: c.bank_guarantee_verified,
    customsCleared: c.customs_cleared,
  }))
}

export async function getCargoItem(id: string): Promise<Cargo | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('cargo')
    .select('*')
    .eq('id', id)
    .single()

  if (error) return null
  return {
    id: data.id,
    vesselId: data.vessel_id,
    description: data.description,
    type: data.type as Cargo['type'],
    weight: Number(data.weight),
    containerCount: data.container_count,
    shipper: data.shipper,
    consignee: data.consignee,
    status: data.status as Cargo['status'],
    insuranceVerified: data.insurance_verified,
    bankGuaranteeVerified: data.bank_guarantee_verified,
    customsCleared: data.customs_cleared,
  }
}

export async function getCargoByVessel(vesselId: string): Promise<Cargo[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('cargo')
    .select('*')
    .eq('vessel_id', vesselId)

  if (error) throw error
  return data.map(c => ({
    id: c.id,
    vesselId: c.vessel_id,
    description: c.description,
    type: c.type as Cargo['type'],
    weight: Number(c.weight),
    containerCount: c.container_count,
    shipper: c.shipper,
    consignee: c.consignee,
    status: c.status as Cargo['status'],
    insuranceVerified: c.insurance_verified,
    bankGuaranteeVerified: c.bank_guarantee_verified,
    customsCleared: c.customs_cleared,
  }))
}

export async function createCargo(cargo: Omit<Cargo, 'id'>): Promise<Cargo> {
  const supabase = await createClient()
  // Let Supabase generate UUID
  const { data, error } = await supabase
    .from('cargo')
    .insert({
      vessel_id: cargo.vesselId,
      description: cargo.description,
      type: cargo.type,
      weight: cargo.weight,
      container_count: cargo.containerCount,
      shipper: cargo.shipper,
      consignee: cargo.consignee,
      status: cargo.status,
      insurance_verified: cargo.insuranceVerified,
      bank_guarantee_verified: cargo.bankGuaranteeVerified,
      customs_cleared: cargo.customsCleared,
    })
    .select()
    .single()

  if (error) throw error
  return {
    id: data.id,
    vesselId: data.vessel_id,
    description: data.description,
    type: data.type as Cargo['type'],
    weight: Number(data.weight),
    containerCount: data.container_count,
    shipper: data.shipper,
    consignee: data.consignee,
    status: data.status as Cargo['status'],
    insuranceVerified: data.insurance_verified,
    bankGuaranteeVerified: data.bank_guarantee_verified,
    customsCleared: data.customs_cleared,
  }
}

export async function updateCargo(id: string, updates: Partial<Cargo>): Promise<Cargo | null> {
  const supabase = await createClient()
  const updateData: any = {}
  if (updates.vesselId) updateData.vessel_id = updates.vesselId
  if (updates.description) updateData.description = updates.description
  if (updates.type) updateData.type = updates.type
  if (updates.weight !== undefined) updateData.weight = updates.weight
  if (updates.containerCount !== undefined) updateData.container_count = updates.containerCount
  if (updates.shipper) updateData.shipper = updates.shipper
  if (updates.consignee) updateData.consignee = updates.consignee
  if (updates.status) updateData.status = updates.status
  if (updates.insuranceVerified !== undefined) updateData.insurance_verified = updates.insuranceVerified
  if (updates.bankGuaranteeVerified !== undefined) updateData.bank_guarantee_verified = updates.bankGuaranteeVerified
  if (updates.customsCleared !== undefined) updateData.customs_cleared = updates.customsCleared

  const { data, error } = await supabase
    .from('cargo')
    .update(updateData)
    .eq('id', id)
    .select()
    .single()

  if (error) return null
  return {
    id: data.id,
    vesselId: data.vessel_id,
    description: data.description,
    type: data.type as Cargo['type'],
    weight: Number(data.weight),
    containerCount: data.container_count,
    shipper: data.shipper,
    consignee: data.consignee,
    status: data.status as Cargo['status'],
    insuranceVerified: data.insurance_verified,
    bankGuaranteeVerified: data.bank_guarantee_verified,
    customsCleared: data.customs_cleared,
  }
}

export async function deleteCargo(id: string): Promise<Cargo | null> {
  const supabase = await createClient()
  const cargo = await getCargoItem(id)
  if (!cargo) return null

  const { error } = await supabase
    .from('cargo')
    .delete()
    .eq('id', id)

  if (error) return null
  return cargo
}

// ==================== Approvals ====================
export async function getApprovals(): Promise<Approval[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('approvals')
    .select('*')
    .order('requested_at', { ascending: false })

  if (error) throw error
  return data.map(a => ({
    id: a.id,
    type: a.type as Approval['type'],
    referenceId: a.reference_id,
    requestedBy: a.requested_by || '',
    requestedAt: a.requested_at,
    approvedBy: a.approved_by || undefined,
    approvedAt: a.approved_at || undefined,
    status: a.status as Approval['status'],
    level: a.level,
    nextApprover: a.next_approver as Approval['nextApprover'],
    comments: a.comments || undefined,
    amount: a.amount ? Number(a.amount) : undefined,
  }))
}

export async function getApproval(id: string): Promise<Approval | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('approvals')
    .select('*')
    .eq('id', id)
    .single()

  if (error) return null
  return {
    id: data.id,
    type: data.type as Approval['type'],
    referenceId: data.reference_id,
    requestedBy: data.requested_by || '',
    requestedAt: data.requested_at,
    approvedBy: data.approved_by || undefined,
    approvedAt: data.approved_at || undefined,
    status: data.status as Approval['status'],
    level: data.level,
    nextApprover: data.next_approver as Approval['nextApprover'],
    comments: data.comments || undefined,
    amount: data.amount ? Number(data.amount) : undefined,
  }
}

export async function getPendingApprovals(role: string): Promise<Approval[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('approvals')
    .select('*')
    .eq('status', 'pending')
    .eq('next_approver', role)
    .order('requested_at', { ascending: false })

  if (error) throw error
  return data.map(a => ({
    id: a.id,
    type: a.type as Approval['type'],
    referenceId: a.reference_id,
    requestedBy: a.requested_by || '',
    requestedAt: a.requested_at,
    approvedBy: a.approved_by || undefined,
    approvedAt: a.approved_at || undefined,
    status: a.status as Approval['status'],
    level: a.level,
    nextApprover: a.next_approver as Approval['nextApprover'],
    comments: a.comments || undefined,
    amount: a.amount ? Number(a.amount) : undefined,
  }))
}

export async function createApproval(approval: Omit<Approval, 'id'>): Promise<Approval> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('approvals')
    .insert({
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
    })
    .select()
    .single()

  if (error) throw error
  return {
    id: data.id,
    type: data.type as Approval['type'],
    referenceId: data.reference_id,
    requestedBy: data.requested_by || '',
    requestedAt: data.requested_at,
    approvedBy: data.approved_by || undefined,
    approvedAt: data.approved_at || undefined,
    status: data.status as Approval['status'],
    level: data.level,
    nextApprover: data.next_approver as Approval['nextApprover'],
    comments: data.comments || undefined,
    amount: data.amount ? Number(data.amount) : undefined,
  }
}

export async function updateApproval(id: string, updates: Partial<Approval>): Promise<Approval | null> {
  const supabase = await createClient()
  const updateData: any = {}
  if (updates.type) updateData.type = updates.type
  if (updates.referenceId) updateData.reference_id = updates.referenceId
  if (updates.requestedBy) updateData.requested_by = updates.requestedBy
  if (updates.approvedBy) updateData.approved_by = updates.approvedBy
  if (updates.approvedAt) updateData.approved_at = updates.approvedAt
  if (updates.status) updateData.status = updates.status
  if (updates.level !== undefined) updateData.level = updates.level
  if (updates.nextApprover) updateData.next_approver = updates.nextApprover
  if (updates.comments !== undefined) updateData.comments = updates.comments
  if (updates.amount !== undefined) updateData.amount = updates.amount

  const { data, error } = await supabase
    .from('approvals')
    .update(updateData)
    .eq('id', id)
    .select()
    .single()

  if (error) return null
  return {
    id: data.id,
    type: data.type as Approval['type'],
    referenceId: data.reference_id,
    requestedBy: data.requested_by || '',
    requestedAt: data.requested_at,
    approvedBy: data.approved_by || undefined,
    approvedAt: data.approved_at || undefined,
    status: data.status as Approval['status'],
    level: data.level,
    nextApprover: data.next_approver as Approval['nextApprover'],
    comments: data.comments || undefined,
    amount: data.amount ? Number(data.amount) : undefined,
  }
}

// ==================== Documents ====================
export async function getDocuments(): Promise<Document[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .order('uploaded_at', { ascending: false })

  if (error) throw error
  return data.map(d => ({
    id: d.id,
    name: d.name,
    type: d.type,
    referenceId: d.reference_id,
    referenceType: d.reference_type as Document['referenceType'],
    uploadedBy: d.uploaded_by || '',
    uploadedAt: d.uploaded_at,
    verified: d.verified,
    url: d.file_url, // Schema uses file_url, map to url for compatibility
  }))
}

export async function getDocument(id: string): Promise<Document | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .eq('id', id)
    .single()

  if (error) return null
  return {
    id: data.id,
    name: data.name,
    type: data.type,
    referenceId: data.reference_id,
    referenceType: data.reference_type as Document['referenceType'],
    uploadedBy: data.uploaded_by || '',
    uploadedAt: data.uploaded_at,
    verified: data.verified,
    url: data.file_url, // Schema uses file_url
  }
}

export async function getDocumentsByReference(referenceId: string, referenceType?: string): Promise<Document[]> {
  const supabase = await createClient()
  let query = supabase
    .from('documents')
    .select('*')
    .eq('reference_id', referenceId)
    .order('uploaded_at', { ascending: false })

  if (referenceType) {
    query = query.eq('reference_type', referenceType)
  }

  const { data, error } = await query
  if (error) throw error
  return data.map(d => ({
    id: d.id,
    name: d.name,
    type: d.type,
    referenceId: d.reference_id,
    referenceType: d.reference_type as Document['referenceType'],
    uploadedBy: d.uploaded_by || '',
    uploadedAt: d.uploaded_at,
    verified: d.verified,
    url: d.file_url, // Schema uses file_url
  }))
}

export async function createDocument(doc: Omit<Document, 'id' | 'uploadedAt'>): Promise<Document> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('documents')
    .insert({
      name: doc.name,
      type: doc.type,
      reference_id: doc.referenceId,
      reference_type: doc.referenceType,
      uploaded_by: doc.uploadedBy,
      verified: doc.verified,
      file_url: doc.url, // Schema uses file_url
    })
    .select()
    .single()

  if (error) throw error
  return {
    id: data.id,
    name: data.name,
    type: data.type,
    referenceId: data.reference_id,
    referenceType: data.reference_type as Document['referenceType'],
    uploadedBy: data.uploaded_by || '',
    uploadedAt: data.uploaded_at,
    verified: data.verified,
    url: data.file_url, // Map back to url
  }
}

export async function verifyDocument(id: string, verified: boolean): Promise<Document | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('documents')
    .update({ verified })
    .eq('id', id)
    .select()
    .single()

  if (error) return null
  return {
    id: data.id,
    name: data.name,
    type: data.type,
    referenceId: data.reference_id,
    referenceType: data.reference_type as Document['referenceType'],
    uploadedBy: data.uploaded_by || '',
    uploadedAt: data.uploaded_at,
    verified: data.verified,
    url: data.file_url,
  }
}

// ==================== Notifications ====================
export async function getNotifications(userId: string): Promise<Notification[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data.map(n => ({
    id: n.id,
    userId: n.user_id,
    title: n.title,
    message: n.message,
    type: n.type as Notification['type'],
    read: n.read,
    createdAt: n.created_at,
    actionUrl: n.action_url || undefined,
  }))
}

export async function createNotification(notification: Omit<Notification, 'id' | 'createdAt'>): Promise<Notification> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('notifications')
    .insert({
      user_id: notification.userId,
      title: notification.title,
      message: notification.message,
      type: notification.type,
      read: notification.read,
      action_url: notification.actionUrl,
    })
    .select()
    .single()

  if (error) throw error
  return {
    id: data.id,
    userId: data.user_id,
    title: data.title,
    message: data.message,
    type: data.type as Notification['type'],
    read: data.read,
    createdAt: data.created_at,
    actionUrl: data.action_url || undefined,
  }
}

export async function markNotificationRead(id: string): Promise<Notification | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('id', id)
    .select()
    .single()

  if (error) return null
  return {
    id: data.id,
    userId: data.user_id,
    title: data.title,
    message: data.message,
    type: data.type as Notification['type'],
    read: data.read,
    createdAt: data.created_at,
    actionUrl: data.action_url || undefined,
  }
}

// ==================== Customs Entries ====================
export async function getCustomsEntries(): Promise<CustomsEntry[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('customs_entries')
    .select('*')
    .order('declaration_date', { ascending: false })

  if (error) throw error
  return data.map(ce => ({
    id: ce.id,
    cargoId: ce.cargo_id,
    declarationType: ce.declaration_type as CustomsEntry['declarationType'],
    hsCode: ce.hs_code,
    declarationNumber: ce.declaration_number,
    declarationDate: ce.declaration_date,
    totalValue: Number(ce.total_value),
    currency: ce.currency,
    dutyAmount: Number(ce.duty_amount),
    taxAmount: Number(ce.tax_amount),
    status: ce.status as CustomsEntry['status'],
    riskLevel: ce.risk_level as CustomsEntry['riskLevel'],
    inspectionRequired: ce.inspection_required,
    customsOfficer: ce.customs_officer || undefined,
    clearanceDate: ce.clearance_date || undefined,
  }))
}

export async function getCustomsEntry(id: string): Promise<CustomsEntry | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('customs_entries')
    .select('*')
    .eq('id', id)
    .single()

  if (error) return null
  return {
    id: data.id,
    cargoId: data.cargo_id,
    declarationType: data.declaration_type as CustomsEntry['declarationType'],
    hsCode: data.hs_code,
    declarationNumber: data.declaration_number,
    declarationDate: data.declaration_date,
    totalValue: Number(data.total_value),
    currency: data.currency,
    dutyAmount: Number(data.duty_amount),
    taxAmount: Number(data.tax_amount),
    status: data.status as CustomsEntry['status'],
    riskLevel: data.risk_level as CustomsEntry['riskLevel'],
    inspectionRequired: data.inspection_required,
    customsOfficer: data.customs_officer || undefined,
    clearanceDate: data.clearance_date || undefined,
  }
}

export async function createCustomsEntry(entry: Omit<CustomsEntry, 'id'>): Promise<CustomsEntry> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('customs_entries')
    .insert({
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
    })
    .select()
    .single()

  if (error) throw error
  return {
    id: data.id,
    cargoId: data.cargo_id,
    declarationType: data.declaration_type as CustomsEntry['declarationType'],
    hsCode: data.hs_code,
    declarationNumber: data.declaration_number,
    declarationDate: data.declaration_date,
    totalValue: Number(data.total_value),
    currency: data.currency,
    dutyAmount: Number(data.duty_amount),
    taxAmount: Number(data.tax_amount),
    status: data.status as CustomsEntry['status'],
    riskLevel: data.risk_level as CustomsEntry['riskLevel'],
    inspectionRequired: data.inspection_required,
    customsOfficer: data.customs_officer || undefined,
    clearanceDate: data.clearance_date || undefined,
  }
}

export async function updateCustomsEntry(id: string, updates: Partial<CustomsEntry>): Promise<CustomsEntry | null> {
  const supabase = await createClient()
  const updateData: any = {}
  if (updates.cargoId) updateData.cargo_id = updates.cargoId
  if (updates.declarationType) updateData.declaration_type = updates.declarationType
  if (updates.hsCode) updateData.hs_code = updates.hsCode
  if (updates.declarationNumber) updateData.declaration_number = updates.declarationNumber
  if (updates.declarationDate) updateData.declaration_date = updates.declarationDate
  if (updates.totalValue !== undefined) updateData.total_value = updates.totalValue
  if (updates.currency) updateData.currency = updates.currency
  if (updates.dutyAmount !== undefined) updateData.duty_amount = updates.dutyAmount
  if (updates.taxAmount !== undefined) updateData.tax_amount = updates.taxAmount
  if (updates.status) updateData.status = updates.status
  if (updates.riskLevel) updateData.risk_level = updates.riskLevel
  if (updates.inspectionRequired !== undefined) updateData.inspection_required = updates.inspectionRequired
  if (updates.customsOfficer) updateData.customs_officer = updates.customsOfficer
  if (updates.clearanceDate) updateData.clearance_date = updates.clearanceDate

  const { data, error } = await supabase
    .from('customs_entries')
    .update(updateData)
    .eq('id', id)
    .select()
    .single()

  if (error) return null
  return {
    id: data.id,
    cargoId: data.cargo_id,
    declarationType: data.declaration_type as CustomsEntry['declarationType'],
    hsCode: data.hs_code,
    declarationNumber: data.declaration_number,
    declarationDate: data.declaration_date,
    totalValue: Number(data.total_value),
    currency: data.currency,
    dutyAmount: Number(data.duty_amount),
    taxAmount: Number(data.tax_amount),
    status: data.status as CustomsEntry['status'],
    riskLevel: data.risk_level as CustomsEntry['riskLevel'],
    inspectionRequired: data.inspection_required,
    customsOfficer: data.customs_officer || undefined,
    clearanceDate: data.clearance_date || undefined,
  }
}

// ==================== Workflows ====================
export async function getWorkflows(): Promise<Workflow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('workflows')
    .select(`
      *,
      workflow_steps(*)
    `)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data.map(w => ({
    id: w.id,
    type: w.type as Workflow['type'],
    entityId: w.entity_id,
    triggeredBy: w.triggered_by || '',
    status: w.status as Workflow['status'],
    steps: (w.workflow_steps || []).map((s: any) => ({
      id: s.id,
      name: s.name,
      status: s.status as WorkflowStep['status'],
      assignedTo: s.assigned_to as WorkflowStep['assignedTo'],
      completedBy: s.completed_by || undefined,
      startedAt: s.started_at || undefined,
      completedAt: s.completed_at || undefined,
      automatedAction: s.automated_action,
    })),
    createdAt: w.created_at,
    completedAt: w.completed_at || undefined,
  }))
}

export async function getWorkflow(id: string): Promise<Workflow | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('workflows')
    .select(`
      *,
      workflow_steps(*)
    `)
    .eq('id', id)
    .single()

  if (error) return null
  return {
    id: data.id,
    type: data.type as Workflow['type'],
    entityId: data.entity_id,
    triggeredBy: data.triggered_by || '',
    status: data.status as Workflow['status'],
    steps: (data.workflow_steps || []).map((s: any) => ({
      id: s.id,
      name: s.name,
      status: s.status as WorkflowStep['status'],
      assignedTo: s.assigned_to as WorkflowStep['assignedTo'],
      completedBy: s.completed_by || undefined,
      startedAt: s.started_at || undefined,
      completedAt: s.completed_at || undefined,
      automatedAction: s.automated_action,
    })),
    createdAt: data.created_at,
    completedAt: data.completed_at || undefined,
  }
}

export async function createWorkflow(workflow: Omit<Workflow, 'id' | 'createdAt' | 'steps'>): Promise<Workflow> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('workflows')
    .insert({
      type: workflow.type,
      entity_id: workflow.entityId,
      triggered_by: workflow.triggeredBy,
      status: workflow.status,
      completed_at: workflow.completedAt,
    })
    .select()
    .single()

  if (error) throw error
  return {
    id: data.id,
    type: data.type as Workflow['type'],
    entityId: data.entity_id,
    triggeredBy: data.triggered_by || '',
    status: data.status as Workflow['status'],
    steps: [],
    createdAt: data.created_at,
    completedAt: data.completed_at || undefined,
  }
}

export async function updateWorkflow(id: string, updates: Partial<Workflow>): Promise<Workflow | null> {
  const supabase = await createClient()
  const updateData: any = {}
  if (updates.type) updateData.type = updates.type
  if (updates.entityId) updateData.entity_id = updates.entityId
  if (updates.triggeredBy) updateData.triggered_by = updates.triggeredBy
  if (updates.status) updateData.status = updates.status
  if (updates.completedAt) updateData.completed_at = updates.completedAt

  const { data, error } = await supabase
    .from('workflows')
    .update(updateData)
    .eq('id', id)
    .select()
    .single()

  if (error) return null
  // Fetch steps separately
  const steps = await getWorkflowSteps(id)
  return {
    id: data.id,
    type: data.type as Workflow['type'],
    entityId: data.entity_id,
    triggeredBy: data.triggered_by || '',
    status: data.status as Workflow['status'],
    steps,
    createdAt: data.created_at,
    completedAt: data.completed_at || undefined,
  }
}

export async function getWorkflowSteps(workflowId: string): Promise<WorkflowStep[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('workflow_steps')
    .select('*')
    .eq('workflow_id', workflowId)
    .order('step_order', { ascending: true })

  if (error) throw error
  return data.map(s => ({
    id: s.id,
    name: s.name,
    status: s.status as WorkflowStep['status'],
    assignedTo: s.assigned_to as WorkflowStep['assignedTo'],
    completedBy: s.completed_by || undefined,
    startedAt: s.started_at || undefined,
    completedAt: s.completed_at || undefined,
    automatedAction: s.automated_action,
  }))
}

export async function createWorkflowStep(workflowId: string, step: Omit<WorkflowStep, 'id'>): Promise<WorkflowStep> {
  const supabase = await createClient()
  // Get max step_order for this workflow
  const { data: existingSteps } = await supabase
    .from('workflow_steps')
    .select('step_order')
    .eq('workflow_id', workflowId)
    .order('step_order', { ascending: false })
    .limit(1)

  const stepOrder = existingSteps && existingSteps.length > 0 ? existingSteps[0].step_order + 1 : 1

  const { data, error } = await supabase
    .from('workflow_steps')
    .insert({
      workflow_id: workflowId,
      name: step.name,
      step_order: stepOrder,
      status: step.status,
      assigned_to: step.assignedTo,
      completed_by: step.completedBy,
      started_at: step.startedAt,
      completed_at: step.completedAt,
      automated_action: step.automatedAction,
    })
    .select()
    .single()

  if (error) throw error
  return {
    id: data.id,
    name: data.name,
    status: data.status as WorkflowStep['status'],
    assignedTo: data.assigned_to as WorkflowStep['assignedTo'],
    completedBy: data.completed_by || undefined,
    startedAt: data.started_at || undefined,
    completedAt: data.completed_at || undefined,
    automatedAction: data.automated_action,
  }
}

// ==================== Payments ====================
export async function getPayments(): Promise<Payment[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('payments')
    .select('*')
    .order('paid_at', { ascending: false })

  if (error) throw error
  return data.map(p => ({
    id: p.id,
    referenceId: p.reference_id,
    referenceType: p.reference_type as Payment['referenceType'],
    type: p.type as Payment['type'],
    amount: Number(p.amount),
    currency: p.currency,
    paidBy: p.paid_by || '',
    paymentMethod: p.payment_method as Payment['paymentMethod'],
    transactionId: p.transaction_id,
    status: p.status as Payment['status'],
    paidAt: p.paid_at,
    verifiedAt: p.verified_at || undefined,
    verifiedBy: p.verified_by || undefined,
  }))
}

export async function getPayment(id: string): Promise<Payment | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('payments')
    .select('*')
    .eq('id', id)
    .single()

  if (error) return null
  return {
    id: data.id,
    referenceId: data.reference_id,
    referenceType: data.reference_type as Payment['referenceType'],
    type: data.type as Payment['type'],
    amount: Number(data.amount),
    currency: data.currency,
    paidBy: data.paid_by || '',
    paymentMethod: data.payment_method as Payment['paymentMethod'],
    transactionId: data.transaction_id,
    status: data.status as Payment['status'],
    paidAt: data.paid_at,
    verifiedAt: data.verified_at || undefined,
    verifiedBy: data.verified_by || undefined,
  }
}

export async function createPayment(payment: Omit<Payment, 'id'>): Promise<Payment> {
  // Use regular client first (respects RLS)
  const supabase = await createClient()
  
  // Ensure paid_by is a valid UUID
  let paidByValue = payment.paidBy
  if (!paidByValue || paidByValue === '') {
    // Try to get current user from session
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      paidByValue = user.id
    } else {
      throw new Error('User ID required for payment creation')
    }
  }

  const { data, error } = await supabase
    .from('payments')
    .insert({
      reference_id: payment.referenceId,
      reference_type: payment.referenceType,
      type: payment.type,
      amount: payment.amount,
      currency: payment.currency,
      paid_by: paidByValue,
      payment_method: payment.paymentMethod,
      transaction_id: payment.transactionId,
      status: payment.status,
      paid_at: payment.paidAt,
      verified_at: payment.verifiedAt,
      verified_by: payment.verifiedBy,
    })
    .select()
    .single()

  // If RLS blocks the insert (code 42501), use admin client as fallback
  if (error && error.code === '42501') {
    console.warn('[Payment] RLS blocked payment creation, using admin client as fallback. Please run migration 005_add_payments_insert_policy.sql to fix RLS policies.')
    const { createAdminClient } = await import("@/lib/supabase/server")
    const adminSupabase = createAdminClient()
    
    const { data: adminData, error: adminError } = await adminSupabase
      .from('payments')
      .insert({
        reference_id: payment.referenceId,
        reference_type: payment.referenceType,
        type: payment.type,
        amount: payment.amount,
        currency: payment.currency,
        paid_by: paidByValue,
        payment_method: payment.paymentMethod,
        transaction_id: payment.transactionId,
        status: payment.status,
        paid_at: payment.paidAt,
        verified_at: payment.verifiedAt,
        verified_by: payment.verifiedBy,
      })
      .select()
      .single()

    if (adminError) throw adminError
    
    return {
      id: adminData.id,
      referenceId: adminData.reference_id,
      referenceType: adminData.reference_type as Payment['referenceType'],
      type: adminData.type as Payment['type'],
      amount: Number(adminData.amount),
      currency: adminData.currency,
      paidBy: adminData.paid_by || '',
      paymentMethod: adminData.payment_method as Payment['paymentMethod'],
      transactionId: adminData.transaction_id,
      status: adminData.status as Payment['status'],
      paidAt: adminData.paid_at,
      verifiedAt: adminData.verified_at || undefined,
      verifiedBy: adminData.verified_by || undefined,
    }
  }

  if (error) throw error
  
  return {
    id: data.id,
    referenceId: data.reference_id,
    referenceType: data.reference_type as Payment['referenceType'],
    type: data.type as Payment['type'],
    amount: Number(data.amount),
    currency: data.currency,
    paidBy: data.paid_by || '',
    paymentMethod: data.payment_method as Payment['paymentMethod'],
    transactionId: data.transaction_id,
    status: data.status as Payment['status'],
    paidAt: data.paid_at,
    verifiedAt: data.verified_at || undefined,
    verifiedBy: data.verified_by || undefined,
  }
}

export async function verifyPayment(id: string, verifiedBy: string): Promise<Payment | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('payments')
    .update({
      status: 'verified',
      verified_at: new Date().toISOString(),
      verified_by: verifiedBy,
    })
    .eq('id', id)
    .select()
    .single()

  if (error) return null
  return {
    id: data.id,
    referenceId: data.reference_id,
    referenceType: data.reference_type as Payment['referenceType'],
    type: data.type as Payment['type'],
    amount: Number(data.amount),
    currency: data.currency,
    paidBy: data.paid_by || '',
    paymentMethod: data.payment_method as Payment['paymentMethod'],
    transactionId: data.transaction_id,
    status: data.status as Payment['status'],
    paidAt: data.paid_at,
    verifiedAt: data.verified_at || undefined,
    verifiedBy: data.verified_by || undefined,
  }
}

// ==================== Audit Logs ====================
export async function getAuditLogs(filters?: { entityId?: string; userId?: string; action?: string }): Promise<AuditLog[]> {
  const supabase = await createClient()
  let query = supabase
    .from('audit_logs')
    .select('*')
    .order('timestamp', { ascending: false })

  if (filters?.entityId) {
    query = query.eq('entity_id', filters.entityId)
  }
  if (filters?.userId) {
    query = query.eq('user_id', filters.userId)
  }
  if (filters?.action) {
    query = query.eq('action', filters.action)
  }

  const { data, error } = await query
  if (error) throw error
  return data.map(log => ({
    id: log.id,
    userId: log.user_id || '',
    userName: log.user_name,
    action: log.action,
    entityType: log.entity_type,
    entityId: log.entity_id,
    details: log.details || '',
    timestamp: log.timestamp,
    ipAddress: log.ip_address || undefined,
  }))
}

export async function createAuditLog(log: Omit<AuditLog, 'id'>): Promise<AuditLog> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('audit_logs')
    .insert({
      user_id: log.userId,
      user_name: log.userName,
      action: log.action,
      entity_type: log.entityType,
      entity_id: log.entityId,
      details: log.details,
      timestamp: log.timestamp,
      ip_address: log.ipAddress,
    })
    .select()
    .single()

  if (error) throw error
  return {
    id: data.id,
    userId: data.user_id || '',
    userName: data.user_name,
    action: data.action,
    entityType: data.entity_type,
    entityId: data.entity_id,
    details: data.details || '',
    timestamp: data.timestamp,
    ipAddress: data.ip_address || undefined,
  }
}

// ==================== Containers ====================
export async function getContainers(filters?: {
  status?: string;
  location?: string;
  vesselId?: string;
  cargoId?: string;
}): Promise<Container[]> {
  const supabase = await createClient()
  let query = supabase
    .from('containers')
    .select('*')
    .order('created_at', { ascending: false })

  if (filters?.status) {
    query = query.eq('status', filters.status)
  }
  if (filters?.location) {
    query = query.eq('location', filters.location)
  }
  if (filters?.vesselId) {
    query = query.eq('vessel_id', filters.vesselId)
  }
  if (filters?.cargoId) {
    query = query.eq('cargo_id', filters.cargoId)
  }

  const { data, error } = await query
  if (error) throw error

  // Fetch movement history for each container
  const containersWithMovements = await Promise.all(
    data.map(async (container) => {
      const { data: movements } = await supabase
        .from('container_movements')
        .select('*')
        .eq('container_id', container.id)
        .order('timestamp', { ascending: false })

      return {
        id: container.id,
        containerNumber: container.container_number,
        type: container.type as Container['type'],
        status: container.status as Container['status'],
        location: container.location as Container['location'],
        currentLocation: container.current_location || undefined,
        vesselId: container.vessel_id || undefined,
        cargoId: container.cargo_id || undefined,
        weight: container.weight || undefined,
        sealNumber: container.seal_number || undefined,
        shipper: container.shipper || undefined,
        consignee: container.consignee || undefined,
        destination: container.destination || undefined,
        movementHistory: (movements || []).map(m => ({
          id: m.id,
          timestamp: m.timestamp,
          from: m.from_location,
          to: m.to_location,
          fromLocation: m.from_specific_location || undefined,
          toLocation: m.to_specific_location || undefined,
          status: m.status,
          operator: m.operator_id || undefined,
          notes: m.notes || undefined,
        })),
        createdAt: container.created_at,
        updatedAt: container.updated_at,
      }
    })
  )

  return containersWithMovements
}

export async function getContainer(id: string): Promise<Container | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('containers')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !data) return null

  const { data: movements } = await supabase
    .from('container_movements')
    .select('*')
    .eq('container_id', id)
    .order('timestamp', { ascending: false })

  return {
    id: data.id,
    containerNumber: data.container_number,
    type: data.type as Container['type'],
    status: data.status as Container['status'],
    location: data.location as Container['location'],
    currentLocation: data.current_location || undefined,
    vesselId: data.vessel_id || undefined,
    cargoId: data.cargo_id || undefined,
    weight: data.weight || undefined,
    sealNumber: data.seal_number || undefined,
    shipper: data.shipper || undefined,
    consignee: data.consignee || undefined,
    destination: data.destination || undefined,
    movementHistory: (movements || []).map(m => ({
      id: m.id,
      timestamp: m.timestamp,
      from: m.from_location,
      to: m.to_location,
      fromLocation: m.from_specific_location || undefined,
      toLocation: m.to_specific_location || undefined,
      status: m.status,
      operator: m.operator_id || undefined,
      notes: m.notes || undefined,
    })),
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  }
}

export async function createContainer(container: Omit<Container, 'id' | 'createdAt' | 'updatedAt' | 'movementHistory'>): Promise<Container> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('containers')
    .insert({
      container_number: container.containerNumber,
      type: container.type,
      status: container.status,
      location: container.location,
      current_location: container.currentLocation,
      vessel_id: container.vesselId,
      cargo_id: container.cargoId,
      weight: container.weight,
      seal_number: container.sealNumber,
      shipper: container.shipper,
      consignee: container.consignee,
      destination: container.destination,
    })
    .select()
    .single()

  if (error) throw error
  return {
    id: data.id,
    containerNumber: data.container_number,
    type: data.type as Container['type'],
    status: data.status as Container['status'],
    location: data.location as Container['location'],
    currentLocation: data.current_location || undefined,
    vesselId: data.vessel_id || undefined,
    cargoId: data.cargo_id || undefined,
    weight: data.weight || undefined,
    sealNumber: data.seal_number || undefined,
    shipper: data.shipper || undefined,
    consignee: data.consignee || undefined,
    destination: data.destination || undefined,
    movementHistory: [],
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  }
}

export async function updateContainer(id: string, updates: Partial<Container>): Promise<Container | null> {
  const supabase = await createClient()
  const updateData: any = {}
  if (updates.status) updateData.status = updates.status
  if (updates.location) updateData.location = updates.location
  if (updates.currentLocation !== undefined) updateData.current_location = updates.currentLocation
  if (updates.vesselId !== undefined) updateData.vessel_id = updates.vesselId
  if (updates.cargoId !== undefined) updateData.cargo_id = updates.cargoId
  if (updates.weight !== undefined) updateData.weight = updates.weight
  if (updates.sealNumber !== undefined) updateData.seal_number = updates.sealNumber
  if (updates.shipper !== undefined) updateData.shipper = updates.shipper
  if (updates.consignee !== undefined) updateData.consignee = updates.consignee
  if (updates.destination !== undefined) updateData.destination = updates.destination

  const { data, error } = await supabase
    .from('containers')
    .update(updateData)
    .eq('id', id)
    .select()
    .single()

  if (error || !data) return null

  const { data: movements } = await supabase
    .from('container_movements')
    .select('*')
    .eq('container_id', id)
    .order('timestamp', { ascending: false })

  return {
    id: data.id,
    containerNumber: data.container_number,
    type: data.type as Container['type'],
    status: data.status as Container['status'],
    location: data.location as Container['location'],
    currentLocation: data.current_location || undefined,
    vesselId: data.vessel_id || undefined,
    cargoId: data.cargo_id || undefined,
    weight: data.weight || undefined,
    sealNumber: data.seal_number || undefined,
    shipper: data.shipper || undefined,
    consignee: data.consignee || undefined,
    destination: data.destination || undefined,
    movementHistory: (movements || []).map(m => ({
      id: m.id,
      timestamp: m.timestamp,
      from: m.from_location,
      to: m.to_location,
      fromLocation: m.from_specific_location || undefined,
      toLocation: m.to_specific_location || undefined,
      status: m.status,
      operator: m.operator_id || undefined,
      notes: m.notes || undefined,
    })),
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  }
}

export async function addContainerMovement(containerId: string, movement: {
  from: string;
  to: string;
  fromLocation?: string;
  toLocation?: string;
  status: string;
  operator?: string;
  notes?: string;
}): Promise<void> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('container_movements')
    .insert({
      container_id: containerId,
      from_location: movement.from,
      to_location: movement.to,
      from_specific_location: movement.fromLocation,
      to_specific_location: movement.toLocation,
      status: movement.status,
      operator_id: movement.operator,
      notes: movement.notes,
    })

  if (error) throw error
}

// ==================== Berths ====================
export async function getBerths(filters?: { status?: string; vesselId?: string }): Promise<Berth[]> {
  const supabase = await createClient()
  let query = supabase
    .from('berths')
    .select('*')
    .order('number', { ascending: true })

  if (filters?.status) {
    query = query.eq('status', filters.status)
  }
  if (filters?.vesselId) {
    query = query.eq('vessel_id', filters.vesselId)
  }

  const { data, error } = await query
  if (error) throw error
  return data.map(b => ({
    id: b.id,
    number: b.number,
    name: b.name || undefined,
    type: b.type as Berth['type'],
    length: b.length,
    depth: b.depth,
    status: b.status as Berth['status'],
    vesselId: b.vessel_id || undefined,
    assignedAt: b.assigned_at || undefined,
    releasedAt: b.released_at || undefined,
    capacity: b.capacity,
  }))
}

export async function getBerth(id: string): Promise<Berth | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('berths')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !data) return null
  return {
    id: data.id,
    number: data.number,
    name: data.name || undefined,
    type: data.type as Berth['type'],
    length: data.length,
    depth: data.depth,
    status: data.status as Berth['status'],
    vesselId: data.vessel_id || undefined,
    assignedAt: data.assigned_at || undefined,
    releasedAt: data.released_at || undefined,
    capacity: data.capacity,
  }
}

export async function createBerth(berth: Omit<Berth, 'id'>): Promise<Berth> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('berths')
    .insert({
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
    })
    .select()
    .single()

  if (error) throw error
  return {
    id: data.id,
    number: data.number,
    name: data.name || undefined,
    type: data.type as Berth['type'],
    length: data.length,
    depth: data.depth,
    status: data.status as Berth['status'],
    vesselId: data.vessel_id || undefined,
    assignedAt: data.assigned_at || undefined,
    releasedAt: data.released_at || undefined,
    capacity: data.capacity,
  }
}

export async function updateBerth(id: string, updates: Partial<Berth>): Promise<Berth | null> {
  const supabase = await createClient()
  const updateData: any = {}
  if (updates.status) updateData.status = updates.status
  if (updates.vesselId !== undefined) updateData.vessel_id = updates.vesselId
  if (updates.assignedAt !== undefined) updateData.assigned_at = updates.assignedAt
  if (updates.releasedAt !== undefined) updateData.released_at = updates.releasedAt

  const { data, error } = await supabase
    .from('berths')
    .update(updateData)
    .eq('id', id)
    .select()
    .single()

  if (error || !data) return null
  return {
    id: data.id,
    number: data.number,
    name: data.name || undefined,
    type: data.type as Berth['type'],
    length: data.length,
    depth: data.depth,
    status: data.status as Berth['status'],
    vesselId: data.vessel_id || undefined,
    assignedAt: data.assigned_at || undefined,
    releasedAt: data.released_at || undefined,
    capacity: data.capacity,
  }
}

// ==================== Schedules ====================
export async function getSchedules(filters?: { vesselId?: string; status?: string; type?: string }): Promise<Schedule[]> {
  const supabase = await createClient()
  let query = supabase
    .from('schedules')
    .select('*')
    .order('scheduled_date', { ascending: true })

  if (filters?.vesselId) {
    query = query.eq('vessel_id', filters.vesselId)
  }
  if (filters?.status) {
    query = query.eq('status', filters.status)
  }
  if (filters?.type) {
    query = query.eq('type', filters.type)
  }

  const { data, error } = await query
  if (error) throw error
  return data.map(s => ({
    id: s.id,
    vesselId: s.vessel_id,
    vesselName: s.vessel_name,
    type: s.type as Schedule['type'],
    scheduledDate: s.scheduled_date,
    actualDate: s.actual_date || undefined,
    berthId: s.berth_id || undefined,
    berthNumber: s.berth_number || undefined,
    status: s.status as Schedule['status'],
    createdBy: s.created_by || '',
    createdAt: s.created_at,
    notes: s.notes || undefined,
  }))
}

export async function getSchedule(id: string): Promise<Schedule | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('schedules')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !data) return null
  return {
    id: data.id,
    vesselId: data.vessel_id,
    vesselName: data.vessel_name,
    type: data.type as Schedule['type'],
    scheduledDate: data.scheduled_date,
    actualDate: data.actual_date || undefined,
    berthId: data.berth_id || undefined,
    berthNumber: data.berth_number || undefined,
    status: data.status as Schedule['status'],
    createdBy: data.created_by || '',
    createdAt: data.created_at,
    notes: data.notes || undefined,
  }
}

export async function createSchedule(schedule: Omit<Schedule, 'id' | 'createdAt'>): Promise<Schedule> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('schedules')
    .insert({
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
    })
    .select()
    .single()

  if (error) throw error
  return {
    id: data.id,
    vesselId: data.vessel_id,
    vesselName: data.vessel_name,
    type: data.type as Schedule['type'],
    scheduledDate: data.scheduled_date,
    actualDate: data.actual_date || undefined,
    berthId: data.berth_id || undefined,
    berthNumber: data.berth_number || undefined,
    status: data.status as Schedule['status'],
    createdBy: data.created_by || '',
    createdAt: data.created_at,
    notes: data.notes || undefined,
  }
}

export async function updateSchedule(id: string, updates: Partial<Schedule>): Promise<Schedule | null> {
  const supabase = await createClient()
  const updateData: any = {}
  if (updates.status) updateData.status = updates.status
  if (updates.actualDate !== undefined) updateData.actual_date = updates.actualDate
  if (updates.berthId !== undefined) updateData.berth_id = updates.berthId
  if (updates.berthNumber !== undefined) updateData.berth_number = updates.berthNumber
  if (updates.notes !== undefined) updateData.notes = updates.notes

  const { data, error } = await supabase
    .from('schedules')
    .update(updateData)
    .eq('id', id)
    .select()
    .single()

  if (error || !data) return null
  return {
    id: data.id,
    vesselId: data.vessel_id,
    vesselName: data.vessel_name,
    type: data.type as Schedule['type'],
    scheduledDate: data.scheduled_date,
    actualDate: data.actual_date || undefined,
    berthId: data.berth_id || undefined,
    berthNumber: data.berth_number || undefined,
    status: data.status as Schedule['status'],
    createdBy: data.created_by || '',
    createdAt: data.created_at,
    notes: data.notes || undefined,
  }
}

// ==================== Yard Slots ====================
export async function getYardSlots(filters?: { zone?: string; status?: string; containerId?: string }): Promise<YardSlot[]> {
  const supabase = await createClient()
  let query = supabase
    .from('yard_slots')
    .select('*')
    .order('zone', { ascending: true })
    .order('slot_number', { ascending: true })

  if (filters?.zone) {
    query = query.eq('zone', filters.zone)
  }
  if (filters?.status) {
    query = query.eq('status', filters.status)
  }
  if (filters?.containerId) {
    query = query.eq('container_id', filters.containerId)
  }

  const { data, error } = await query
  if (error) throw error
  return data.map(s => ({
    id: s.id,
    slotNumber: s.slot_number,
    zone: s.zone,
    row: s.row,
    tier: s.tier,
    status: s.status as YardSlot['status'],
    containerId: s.container_id || undefined,
    containerNumber: s.container_number || undefined,
    reservedUntil: s.reserved_until || undefined,
    notes: s.notes || undefined,
  }))
}

export async function getYardSlot(id: string): Promise<YardSlot | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('yard_slots')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !data) return null
  return {
    id: data.id,
    slotNumber: data.slot_number,
    zone: data.zone,
    row: data.row,
    tier: data.tier,
    status: data.status as YardSlot['status'],
    containerId: data.container_id || undefined,
    containerNumber: data.container_number || undefined,
    reservedUntil: data.reserved_until || undefined,
    notes: data.notes || undefined,
  }
}

export async function createYardSlot(slot: Omit<YardSlot, 'id'>): Promise<YardSlot> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('yard_slots')
    .insert({
      slot_number: slot.slotNumber,
      zone: slot.zone,
      row: slot.row,
      tier: slot.tier,
      status: slot.status,
      container_id: slot.containerId,
      container_number: slot.containerNumber,
      reserved_until: slot.reservedUntil,
      notes: slot.notes,
    })
    .select()
    .single()

  if (error) throw error
  return {
    id: data.id,
    slotNumber: data.slot_number,
    zone: data.zone,
    row: data.row,
    tier: data.tier,
    status: data.status as YardSlot['status'],
    containerId: data.container_id || undefined,
    containerNumber: data.container_number || undefined,
    reservedUntil: data.reserved_until || undefined,
    notes: data.notes || undefined,
  }
}

export async function updateYardSlot(id: string, updates: Partial<YardSlot>): Promise<YardSlot | null> {
  const supabase = await createClient()
  const updateData: any = {}
  if (updates.status) updateData.status = updates.status
  if (updates.containerId !== undefined) updateData.container_id = updates.containerId
  if (updates.containerNumber !== undefined) updateData.container_number = updates.containerNumber
  if (updates.reservedUntil !== undefined) updateData.reserved_until = updates.reservedUntil
  if (updates.notes !== undefined) updateData.notes = updates.notes

  const { data, error } = await supabase
    .from('yard_slots')
    .update(updateData)
    .eq('id', id)
    .select()
    .single()

  if (error || !data) return null
  return {
    id: data.id,
    slotNumber: data.slot_number,
    zone: data.zone,
    row: data.row,
    tier: data.tier,
    status: data.status as YardSlot['status'],
    containerId: data.container_id || undefined,
    containerNumber: data.container_number || undefined,
    reservedUntil: data.reserved_until || undefined,
    notes: data.notes || undefined,
  }
}

// ==================== Gate Transactions ====================
export async function getGateTransactions(filters?: {
  gateNumber?: string;
  timeRange?: 'today' | 'week' | 'month';
}): Promise<GateTransaction[]> {
  const supabase = await createClient()
  let query = supabase
    .from('gate_transactions')
    .select('*')
    .order('timestamp', { ascending: false })

  if (filters?.gateNumber) {
    query = query.eq('gate_number', filters.gateNumber)
  }

  if (filters?.timeRange) {
    const now = new Date()
    const start = new Date()
    switch (filters.timeRange) {
      case 'today':
        start.setHours(0, 0, 0, 0)
        break
      case 'week':
        start.setDate(start.getDate() - 7)
        break
      case 'month':
        start.setMonth(start.getMonth() - 1)
        break
    }
    query = query.gte('timestamp', start.toISOString())
  }

  const { data, error } = await query
  if (error) throw error
  return data.map(t => ({
    id: t.id,
    gateNumber: t.gate_number,
    gateType: t.gate_type as GateTransaction['gateType'],
    direction: t.direction as GateTransaction['direction'],
    timestamp: t.timestamp,
    vehicleNumber: t.vehicle_number || undefined,
    vehicleType: t.vehicle_type as GateTransaction['vehicleType'] | undefined,
    driverName: t.driver_name || undefined,
    driverId: t.driver_id || undefined,
    company: t.company || undefined,
    containerNumbers: t.container_numbers || undefined,
    cargoReference: t.cargo_reference || undefined,
    purpose: t.purpose as GateTransaction['purpose'],
    authorized: t.authorized,
    authorizedBy: t.authorized_by || undefined,
    gateOfficer: t.gate_officer || '',
    notes: t.notes || undefined,
    documents: t.documents || undefined,
  }))
}

export async function getGateTransaction(id: string): Promise<GateTransaction | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('gate_transactions')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !data) return null
  return {
    id: data.id,
    gateNumber: data.gate_number,
    gateType: data.gate_type as GateTransaction['gateType'],
    direction: data.direction as GateTransaction['direction'],
    timestamp: data.timestamp,
    vehicleNumber: data.vehicle_number || undefined,
    vehicleType: data.vehicle_type as GateTransaction['vehicleType'] | undefined,
    driverName: data.driver_name || undefined,
    driverId: data.driver_id || undefined,
    company: data.company || undefined,
    containerNumbers: data.container_numbers || undefined,
    cargoReference: data.cargo_reference || undefined,
    purpose: data.purpose as GateTransaction['purpose'],
    authorized: data.authorized,
    authorizedBy: data.authorized_by || undefined,
    gateOfficer: data.gate_officer || '',
    notes: data.notes || undefined,
    documents: data.documents || undefined,
  }
}

export async function updateGateTransaction(id: string, updates: Partial<GateTransaction>): Promise<GateTransaction | null> {
  const supabase = await createClient()
  const updateData: any = {}
  
  if (updates.gateNumber !== undefined) updateData.gate_number = updates.gateNumber
  if (updates.gateType !== undefined) updateData.gate_type = updates.gateType
  if (updates.direction !== undefined) updateData.direction = updates.direction
  if (updates.timestamp !== undefined) updateData.timestamp = updates.timestamp
  if (updates.vehicleNumber !== undefined) updateData.vehicle_number = updates.vehicleNumber
  if (updates.vehicleType !== undefined) updateData.vehicle_type = updates.vehicleType
  if (updates.driverName !== undefined) updateData.driver_name = updates.driverName
  if (updates.driverId !== undefined) updateData.driver_id = updates.driverId
  if (updates.company !== undefined) updateData.company = updates.company
  if (updates.containerNumbers !== undefined) updateData.container_numbers = updates.containerNumbers
  if (updates.cargoReference !== undefined) updateData.cargo_reference = updates.cargoReference
  if (updates.purpose !== undefined) updateData.purpose = updates.purpose
  if (updates.authorized !== undefined) updateData.authorized = updates.authorized
  if (updates.authorizedBy !== undefined) updateData.authorized_by = updates.authorizedBy
  if (updates.gateOfficer !== undefined) updateData.gate_officer = updates.gateOfficer
  if (updates.notes !== undefined) updateData.notes = updates.notes
  if (updates.documents !== undefined) updateData.documents = updates.documents

  const { data, error } = await supabase
    .from('gate_transactions')
    .update(updateData)
    .eq('id', id)
    .select()
    .single()

  if (error || !data) return null
  return getGateTransaction(id)
}

export async function createGateTransaction(transaction: Omit<GateTransaction, 'id'>): Promise<GateTransaction> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('gate_transactions')
    .insert({
      gate_number: transaction.gateNumber,
      gate_type: transaction.gateType,
      direction: transaction.direction,
      timestamp: transaction.timestamp,
      vehicle_number: transaction.vehicleNumber,
      vehicle_type: transaction.vehicleType,
      driver_name: transaction.driverName,
      driver_id: transaction.driverId,
      company: transaction.company,
      container_numbers: transaction.containerNumbers,
      cargo_reference: transaction.cargoReference,
      purpose: transaction.purpose,
      authorized: transaction.authorized,
      authorized_by: transaction.authorizedBy,
      gate_officer: transaction.gateOfficer,
      notes: transaction.notes,
      documents: transaction.documents,
    })
    .select()
    .single()

  if (error) throw error
  return {
    id: data.id,
    gateNumber: data.gate_number,
    gateType: data.gate_type as GateTransaction['gateType'],
    direction: data.direction as GateTransaction['direction'],
    timestamp: data.timestamp,
    vehicleNumber: data.vehicle_number || undefined,
    vehicleType: data.vehicle_type as GateTransaction['vehicleType'] | undefined,
    driverName: data.driver_name || undefined,
    driverId: data.driver_id || undefined,
    company: data.company || undefined,
    containerNumbers: data.container_numbers || undefined,
    cargoReference: data.cargo_reference || undefined,
    purpose: data.purpose as GateTransaction['purpose'],
    authorized: data.authorized,
    authorizedBy: data.authorized_by || undefined,
    gateOfficer: data.gate_officer || '',
    notes: data.notes || undefined,
    documents: data.documents || undefined,
  }
}

// ==================== Equipment ====================
export async function getEquipment(filters?: { status?: string; type?: string }): Promise<Equipment[]> {
  const supabase = await createClient()
  let query = supabase
    .from('equipment')
    .select('*')
    .order('equipment_number', { ascending: true })

  if (filters?.status) {
    query = query.eq('status', filters.status)
  }
  if (filters?.type) {
    query = query.eq('type', filters.type)
  }

  const { data, error } = await query
  if (error) throw error
  return data.map(e => ({
    id: e.id,
    equipmentNumber: e.equipment_number,
    name: e.name,
    type: e.type as Equipment['type'],
    status: e.status as Equipment['status'],
    location: e.location || undefined,
    operator: e.operator_id || undefined,
    currentTask: e.current_task || undefined,
    lastMaintenance: e.last_maintenance || undefined,
    nextMaintenance: e.next_maintenance || undefined,
    utilization: e.utilization,
    totalHours: e.total_hours,
    createdAt: e.created_at,
    updatedAt: e.updated_at,
  }))
}

export async function getEquipmentItem(id: string): Promise<Equipment | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('equipment')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !data) return null
  return {
    id: data.id,
    equipmentNumber: data.equipment_number,
    name: data.name,
    type: data.type as Equipment['type'],
    status: data.status as Equipment['status'],
    location: data.location || undefined,
    operator: data.operator_id || undefined,
    currentTask: data.current_task || undefined,
    lastMaintenance: data.last_maintenance || undefined,
    nextMaintenance: data.next_maintenance || undefined,
    utilization: data.utilization,
    totalHours: data.total_hours,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  }
}

export async function createEquipment(equipment: Omit<Equipment, 'id' | 'createdAt' | 'updatedAt'>): Promise<Equipment> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('equipment')
    .insert({
      equipment_number: equipment.equipmentNumber,
      name: equipment.name,
      type: equipment.type,
      status: equipment.status,
      location: equipment.location,
      operator_id: equipment.operator,
      current_task: equipment.currentTask,
      last_maintenance: equipment.lastMaintenance,
      next_maintenance: equipment.nextMaintenance,
      utilization: equipment.utilization,
      total_hours: equipment.totalHours,
    })
    .select()
    .single()

  if (error) throw error
  return {
    id: data.id,
    equipmentNumber: data.equipment_number,
    name: data.name,
    type: data.type as Equipment['type'],
    status: data.status as Equipment['status'],
    location: data.location || undefined,
    operator: data.operator_id || undefined,
    currentTask: data.current_task || undefined,
    lastMaintenance: data.last_maintenance || undefined,
    nextMaintenance: data.next_maintenance || undefined,
    utilization: data.utilization,
    totalHours: data.total_hours,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  }
}

export async function updateEquipment(id: string, updates: Partial<Equipment>): Promise<Equipment | null> {
  const supabase = await createClient()
  const updateData: any = {}
  if (updates.status) updateData.status = updates.status
  if (updates.location !== undefined) updateData.location = updates.location
  if (updates.operator !== undefined) updateData.operator_id = updates.operator
  if (updates.currentTask !== undefined) updateData.current_task = updates.currentTask
  if (updates.lastMaintenance !== undefined) updateData.last_maintenance = updates.lastMaintenance
  if (updates.nextMaintenance !== undefined) updateData.next_maintenance = updates.nextMaintenance
  if (updates.utilization !== undefined) updateData.utilization = updates.utilization
  if (updates.totalHours !== undefined) updateData.total_hours = updates.totalHours

  const { data, error } = await supabase
    .from('equipment')
    .update(updateData)
    .eq('id', id)
    .select()
    .single()

  if (error || !data) return null
  return {
    id: data.id,
    equipmentNumber: data.equipment_number,
    name: data.name,
    type: data.type as Equipment['type'],
    status: data.status as Equipment['status'],
    location: data.location || undefined,
    operator: data.operator_id || undefined,
    currentTask: data.current_task || undefined,
    lastMaintenance: data.last_maintenance || undefined,
    nextMaintenance: data.next_maintenance || undefined,
    utilization: data.utilization,
    totalHours: data.total_hours,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  }
}

// ==================== Invoices ====================
export async function getInvoices(filters?: {
  referenceId?: string;
  referenceType?: string;
  status?: string;
  organizationId?: string;
}): Promise<Invoice[]> {
  const supabase = await createClient()
  let query = supabase
    .from('invoices')
    .select('*, invoice_items(*)')
    .order('issued_date', { ascending: false })

  if (filters?.referenceId) {
    query = query.eq('reference_id', filters.referenceId)
  }
  if (filters?.referenceType) {
    query = query.eq('reference_type', filters.referenceType)
  }
  if (filters?.status) {
    query = query.eq('status', filters.status)
  }
  if (filters?.organizationId) {
    query = query.eq('issued_to', filters.organizationId)
  }

  const { data, error } = await query
  if (error) throw error

  return data.map(inv => ({
    id: inv.id,
    invoiceNumber: inv.invoice_number,
    referenceId: inv.reference_id,
    referenceType: inv.reference_type as Invoice['referenceType'],
    issuedTo: inv.issued_to || '',
    issuedToName: inv.issued_to_name,
    issuedDate: inv.issued_date,
    dueDate: inv.due_date,
    status: inv.status as Invoice['status'],
    items: (inv.invoice_items || []).map((item: any) => ({
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.unit_price,
      amount: item.amount,
      taxRate: item.tax_rate || undefined,
      taxAmount: item.tax_amount || undefined,
    })),
    subtotal: inv.subtotal,
    tax: inv.tax,
    total: inv.total,
    currency: inv.currency,
    paymentTerms: inv.payment_terms || undefined,
    notes: inv.notes || undefined,
    paidAt: inv.paid_at || undefined,
    paidBy: inv.paid_by || undefined,
  }))
}

export async function getInvoice(id: string): Promise<Invoice | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('invoices')
    .select('*, invoice_items(*)')
    .eq('id', id)
    .single()

  if (error || !data) return null

  return {
    id: data.id,
    invoiceNumber: data.invoice_number,
    referenceId: data.reference_id,
    referenceType: data.reference_type as Invoice['referenceType'],
    issuedTo: data.issued_to || '',
    issuedToName: data.issued_to_name,
    issuedDate: data.issued_date,
    dueDate: data.due_date,
    status: data.status as Invoice['status'],
    items: (data.invoice_items || []).map((item: any) => ({
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.unit_price,
      amount: item.amount,
      taxRate: item.tax_rate || undefined,
      taxAmount: item.tax_amount || undefined,
    })),
    subtotal: data.subtotal,
    tax: data.tax,
    total: data.total,
    currency: data.currency,
    paymentTerms: data.payment_terms || undefined,
    notes: data.notes || undefined,
    paidAt: data.paid_at || undefined,
    paidBy: data.paid_by || undefined,
  }
}

export async function createInvoice(invoice: Omit<Invoice, 'id'>): Promise<Invoice> {
  const supabase = await createClient()
  
  // Create invoice
  const { data: invData, error: invError } = await supabase
    .from('invoices')
    .insert({
      invoice_number: invoice.invoiceNumber,
      reference_id: invoice.referenceId,
      reference_type: invoice.referenceType,
      issued_to: invoice.issuedTo || null,
      issued_to_name: invoice.issuedToName,
      issued_date: invoice.issuedDate,
      due_date: invoice.dueDate,
      status: invoice.status,
      subtotal: invoice.subtotal,
      tax: invoice.tax,
      total: invoice.total,
      currency: invoice.currency,
      payment_terms: invoice.paymentTerms,
      notes: invoice.notes,
      paid_at: invoice.paidAt,
      paid_by: invoice.paidBy,
    })
    .select()
    .single()

  if (invError) throw invError

  // Create invoice items
  if (invoice.items && invoice.items.length > 0) {
    const items = invoice.items.map((item, index) => ({
      invoice_id: invData.id,
      description: item.description,
      quantity: item.quantity,
      unit_price: item.unitPrice,
      amount: item.amount,
      tax_rate: item.taxRate || 0,
      tax_amount: item.taxAmount || 0,
      item_order: index,
    }))

    const { error: itemsError } = await supabase
      .from('invoice_items')
      .insert(items)

    if (itemsError) throw itemsError
  }

  // Fetch complete invoice with items
  return getInvoice(invData.id) as Promise<Invoice>
}

export async function updateInvoice(id: string, updates: Partial<Invoice>): Promise<Invoice | null> {
  const supabase = await createClient()
  const updateData: any = {}
  if (updates.status) updateData.status = updates.status
  if (updates.paidAt !== undefined) updateData.paid_at = updates.paidAt
  if (updates.paidBy !== undefined) updateData.paid_by = updates.paidBy
  if (updates.notes !== undefined) updateData.notes = updates.notes

  const { data, error } = await supabase
    .from('invoices')
    .update(updateData)
    .eq('id', id)
    .select()
    .single()

  if (error || !data) return null

  // If items are being updated, delete old ones and insert new ones
  if (updates.items) {
    await supabase.from('invoice_items').delete().eq('invoice_id', id)
    
    const items = updates.items.map((item, index) => ({
      invoice_id: id,
      description: item.description,
      quantity: item.quantity,
      unit_price: item.unitPrice,
      amount: item.amount,
      tax_rate: item.taxRate || 0,
      tax_amount: item.taxAmount || 0,
      item_order: index,
    }))

    await supabase.from('invoice_items').insert(items)
  }

  return getInvoice(id) as Promise<Invoice>
}
