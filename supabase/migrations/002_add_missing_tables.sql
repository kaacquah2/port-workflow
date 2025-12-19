-- ============================================
-- ADD MISSING TABLES
-- Port Workflow Management System
-- ============================================

-- ============================================
-- ENUMS FOR NEW TABLES
-- ============================================

-- Container Status
DO $$ BEGIN
    CREATE TYPE container_status AS ENUM (
        'in_transit', 'at_port', 'at_yard', 'at_gate', 
        'loaded', 'unloaded', 'inspected', 'cleared', 
        'delivered', 'empty_returned'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Container Location
DO $$ BEGIN
    CREATE TYPE container_location AS ENUM (
        'vessel', 'quay', 'yard', 'gate', 'customs', 
        'warehouse', 'in_transit'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Container Type
DO $$ BEGIN
    CREATE TYPE container_type AS ENUM (
        '20ft', '40ft', '45ft', 'reefer', 'tank', 'flat_rack'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Berth Type
DO $$ BEGIN
    CREATE TYPE berth_type AS ENUM (
        'container', 'bulk', 'general', 'tanker', 'roro'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Berth Status
DO $$ BEGIN
    CREATE TYPE berth_status AS ENUM (
        'available', 'occupied', 'maintenance', 'reserved'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Yard Slot Status
DO $$ BEGIN
    CREATE TYPE yard_slot_status AS ENUM (
        'available', 'occupied', 'reserved', 'maintenance'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Gate Type
DO $$ BEGIN
    CREATE TYPE gate_type AS ENUM (
        'main', 'cargo', 'personnel', 'emergency'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Gate Direction
DO $$ BEGIN
    CREATE TYPE gate_direction AS ENUM ('entry', 'exit');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Vehicle Type
DO $$ BEGIN
    CREATE TYPE vehicle_type AS ENUM (
        'truck', 'container_truck', 'car', 'bus', 'motorcycle', 'other'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Gate Purpose
DO $$ BEGIN
    CREATE TYPE gate_purpose AS ENUM (
        'delivery', 'pickup', 'inspection', 'maintenance', 'other'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Equipment Type
DO $$ BEGIN
    CREATE TYPE equipment_type AS ENUM (
        'gantry_crane', 'rubber_tired_gantry', 'reach_stacker', 
        'forklift', 'truck', 'tractor', 'spreader', 'other'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Equipment Status
DO $$ BEGIN
    CREATE TYPE equipment_status AS ENUM (
        'available', 'in_use', 'maintenance', 'reserved', 'out_of_service'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Schedule Type
DO $$ BEGIN
    CREATE TYPE schedule_type AS ENUM ('arrival', 'departure');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Schedule Status
DO $$ BEGIN
    CREATE TYPE schedule_status AS ENUM (
        'scheduled', 'in_transit', 'arrived', 'departed', 'delayed', 'cancelled'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Invoice Status
DO $$ BEGIN
    CREATE TYPE invoice_status AS ENUM (
        'draft', 'sent', 'paid', 'overdue', 'cancelled'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Invoice Reference Type
DO $$ BEGIN
    CREATE TYPE invoice_reference_type AS ENUM (
        'vessel', 'cargo', 'berth', 'customs', 'service'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- ============================================
-- TABLES
-- ============================================

-- Containers
CREATE TABLE IF NOT EXISTS containers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    container_number TEXT UNIQUE NOT NULL,
    type container_type NOT NULL,
    status container_status NOT NULL DEFAULT 'in_transit',
    location container_location NOT NULL DEFAULT 'in_transit',
    current_location TEXT,
    vessel_id UUID REFERENCES vessels(id) ON DELETE SET NULL,
    cargo_id UUID REFERENCES cargo(id) ON DELETE SET NULL,
    weight NUMERIC,
    seal_number TEXT,
    shipper TEXT,
    consignee TEXT,
    destination TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Container Movements (for movement history)
CREATE TABLE IF NOT EXISTS container_movements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    container_id UUID REFERENCES containers(id) ON DELETE CASCADE,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    from_location container_location NOT NULL,
    to_location container_location NOT NULL,
    from_specific_location TEXT,
    to_specific_location TEXT,
    status container_status NOT NULL,
    operator_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Berths
CREATE TABLE IF NOT EXISTS berths (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    number TEXT UNIQUE NOT NULL,
    name TEXT,
    type berth_type NOT NULL,
    length NUMERIC NOT NULL,
    depth NUMERIC NOT NULL,
    status berth_status NOT NULL DEFAULT 'available',
    vessel_id UUID REFERENCES vessels(id) ON DELETE SET NULL,
    assigned_at TIMESTAMP WITH TIME ZONE,
    released_at TIMESTAMP WITH TIME ZONE,
    capacity INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Schedules
CREATE TABLE IF NOT EXISTS schedules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    vessel_id UUID REFERENCES vessels(id) ON DELETE CASCADE,
    vessel_name TEXT NOT NULL,
    type schedule_type NOT NULL,
    scheduled_date TIMESTAMP WITH TIME ZONE NOT NULL,
    actual_date TIMESTAMP WITH TIME ZONE,
    berth_id UUID REFERENCES berths(id) ON DELETE SET NULL,
    berth_number TEXT,
    status schedule_status NOT NULL DEFAULT 'scheduled',
    created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Yard Slots
CREATE TABLE IF NOT EXISTS yard_slots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slot_number TEXT NOT NULL,
    zone TEXT NOT NULL,
    row INTEGER NOT NULL,
    tier INTEGER NOT NULL,
    status yard_slot_status NOT NULL DEFAULT 'available',
    container_id UUID REFERENCES containers(id) ON DELETE SET NULL,
    container_number TEXT,
    reserved_until TIMESTAMP WITH TIME ZONE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(slot_number, zone)
);

-- Gate Transactions
CREATE TABLE IF NOT EXISTS gate_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    gate_number TEXT NOT NULL,
    gate_type gate_type NOT NULL,
    direction gate_direction NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    vehicle_number TEXT,
    vehicle_type vehicle_type,
    driver_name TEXT,
    driver_id TEXT,
    company TEXT,
    container_numbers TEXT[], -- Array of container numbers
    cargo_reference UUID REFERENCES cargo(id) ON DELETE SET NULL,
    purpose gate_purpose NOT NULL,
    authorized BOOLEAN NOT NULL DEFAULT FALSE,
    authorized_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    gate_officer UUID REFERENCES profiles(id) ON DELETE SET NULL,
    notes TEXT,
    documents UUID[], -- Array of document IDs
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Equipment
CREATE TABLE IF NOT EXISTS equipment (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    equipment_number TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    type equipment_type NOT NULL,
    status equipment_status NOT NULL DEFAULT 'available',
    location TEXT,
    operator_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    current_task TEXT,
    last_maintenance TIMESTAMP WITH TIME ZONE,
    next_maintenance TIMESTAMP WITH TIME ZONE,
    utilization NUMERIC NOT NULL DEFAULT 0,
    total_hours NUMERIC NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Invoices
CREATE TABLE IF NOT EXISTS invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_number TEXT UNIQUE NOT NULL,
    reference_id UUID NOT NULL,
    reference_type invoice_reference_type NOT NULL,
    issued_to UUID REFERENCES organizations(id) ON DELETE SET NULL,
    issued_to_name TEXT NOT NULL,
    issued_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE NOT NULL,
    status invoice_status NOT NULL DEFAULT 'draft',
    subtotal NUMERIC NOT NULL DEFAULT 0,
    tax NUMERIC NOT NULL DEFAULT 0,
    total NUMERIC NOT NULL DEFAULT 0,
    currency TEXT NOT NULL DEFAULT 'GHS',
    payment_terms TEXT,
    notes TEXT,
    paid_at TIMESTAMP WITH TIME ZONE,
    paid_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Invoice Items
CREATE TABLE IF NOT EXISTS invoice_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID REFERENCES invoices(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    quantity NUMERIC NOT NULL DEFAULT 1,
    unit_price NUMERIC NOT NULL,
    amount NUMERIC NOT NULL,
    tax_rate NUMERIC DEFAULT 0,
    tax_amount NUMERIC DEFAULT 0,
    item_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- INDEXES
-- ============================================

CREATE INDEX IF NOT EXISTS idx_containers_vessel ON containers(vessel_id);
CREATE INDEX IF NOT EXISTS idx_containers_cargo ON containers(cargo_id);
CREATE INDEX IF NOT EXISTS idx_containers_status ON containers(status);
CREATE INDEX IF NOT EXISTS idx_containers_location ON containers(location);
CREATE INDEX IF NOT EXISTS idx_containers_number ON containers(container_number);

CREATE INDEX IF NOT EXISTS idx_container_movements_container ON container_movements(container_id);
CREATE INDEX IF NOT EXISTS idx_container_movements_timestamp ON container_movements(timestamp);

CREATE INDEX IF NOT EXISTS idx_berths_vessel ON berths(vessel_id);
CREATE INDEX IF NOT EXISTS idx_berths_status ON berths(status);
CREATE INDEX IF NOT EXISTS idx_berths_number ON berths(number);

CREATE INDEX IF NOT EXISTS idx_schedules_vessel ON schedules(vessel_id);
CREATE INDEX IF NOT EXISTS idx_schedules_berth ON schedules(berth_id);
CREATE INDEX IF NOT EXISTS idx_schedules_status ON schedules(status);
CREATE INDEX IF NOT EXISTS idx_schedules_date ON schedules(scheduled_date);

CREATE INDEX IF NOT EXISTS idx_yard_slots_container ON yard_slots(container_id);
CREATE INDEX IF NOT EXISTS idx_yard_slots_status ON yard_slots(status);
CREATE INDEX IF NOT EXISTS idx_yard_slots_zone ON yard_slots(zone);

CREATE INDEX IF NOT EXISTS idx_gate_transactions_timestamp ON gate_transactions(timestamp);
CREATE INDEX IF NOT EXISTS idx_gate_transactions_gate ON gate_transactions(gate_number);
CREATE INDEX IF NOT EXISTS idx_gate_transactions_cargo ON gate_transactions(cargo_reference);

CREATE INDEX IF NOT EXISTS idx_equipment_status ON equipment(status);
CREATE INDEX IF NOT EXISTS idx_equipment_type ON equipment(type);
CREATE INDEX IF NOT EXISTS idx_equipment_number ON equipment(equipment_number);

CREATE INDEX IF NOT EXISTS idx_invoices_reference ON invoices(reference_id, reference_type);
CREATE INDEX IF NOT EXISTS idx_invoices_issued_to ON invoices(issued_to);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_number ON invoices(invoice_number);

CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice ON invoice_items(invoice_id);

-- ============================================
-- TRIGGERS FOR UPDATED_AT
-- ============================================

DROP TRIGGER IF EXISTS update_containers_updated_at ON containers;
CREATE TRIGGER update_containers_updated_at BEFORE UPDATE ON containers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_berths_updated_at ON berths;
CREATE TRIGGER update_berths_updated_at BEFORE UPDATE ON berths
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_schedules_updated_at ON schedules;
CREATE TRIGGER update_schedules_updated_at BEFORE UPDATE ON schedules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_yard_slots_updated_at ON yard_slots;
CREATE TRIGGER update_yard_slots_updated_at BEFORE UPDATE ON yard_slots
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_gate_transactions_updated_at ON gate_transactions;
CREATE TRIGGER update_gate_transactions_updated_at BEFORE UPDATE ON gate_transactions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_equipment_updated_at ON equipment;
CREATE TRIGGER update_equipment_updated_at BEFORE UPDATE ON equipment
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_invoices_updated_at ON invoices;
CREATE TRIGGER update_invoices_updated_at BEFORE UPDATE ON invoices
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

ALTER TABLE containers ENABLE ROW LEVEL SECURITY;
ALTER TABLE container_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE berths ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE yard_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE gate_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE equipment ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;

-- Containers policies
DROP POLICY IF EXISTS "Authenticated users can view containers" ON containers;
CREATE POLICY "Authenticated users can view containers"
    ON containers FOR SELECT
    USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Port officers can manage containers" ON containers;
CREATE POLICY "Port officers can manage containers"
    ON containers FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid()
            AND role IN ('PORT_OFFICER', 'PORT_MANAGER', 'PORT_EXEC', 'ADMIN')
        )
    );

-- Container movements policies
DROP POLICY IF EXISTS "Authenticated users can view container movements" ON container_movements;
CREATE POLICY "Authenticated users can view container movements"
    ON container_movements FOR SELECT
    USING (auth.uid() IS NOT NULL);

-- Berths policies
DROP POLICY IF EXISTS "Authenticated users can view berths" ON berths;
CREATE POLICY "Authenticated users can view berths"
    ON berths FOR SELECT
    USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Port officers can manage berths" ON berths;
CREATE POLICY "Port officers can manage berths"
    ON berths FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid()
            AND role IN ('PORT_OFFICER', 'PORT_MANAGER', 'PORT_EXEC', 'ADMIN')
        )
    );

-- Schedules policies
DROP POLICY IF EXISTS "Authenticated users can view schedules" ON schedules;
CREATE POLICY "Authenticated users can view schedules"
    ON schedules FOR SELECT
    USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Port officers can manage schedules" ON schedules;
CREATE POLICY "Port officers can manage schedules"
    ON schedules FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid()
            AND role IN ('PORT_OFFICER', 'PORT_MANAGER', 'PORT_EXEC', 'ADMIN')
        )
    );

-- Yard slots policies
DROP POLICY IF EXISTS "Authenticated users can view yard slots" ON yard_slots;
CREATE POLICY "Authenticated users can view yard slots"
    ON yard_slots FOR SELECT
    USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Port officers can manage yard slots" ON yard_slots;
CREATE POLICY "Port officers can manage yard slots"
    ON yard_slots FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid()
            AND role IN ('PORT_OFFICER', 'PORT_MANAGER', 'PORT_EXEC', 'ADMIN')
        )
    );

-- Gate transactions policies
DROP POLICY IF EXISTS "Authenticated users can view gate transactions" ON gate_transactions;
CREATE POLICY "Authenticated users can view gate transactions"
    ON gate_transactions FOR SELECT
    USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Gate officers can manage gate transactions" ON gate_transactions;
CREATE POLICY "Gate officers can manage gate transactions"
    ON gate_transactions FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid()
            AND role IN ('PORT_OFFICER', 'CUSTOMS_OFFICER', 'PORT_MANAGER', 'ADMIN')
        )
    );

-- Equipment policies
DROP POLICY IF EXISTS "Authenticated users can view equipment" ON equipment;
CREATE POLICY "Authenticated users can view equipment"
    ON equipment FOR SELECT
    USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Port officers can manage equipment" ON equipment;
CREATE POLICY "Port officers can manage equipment"
    ON equipment FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid()
            AND role IN ('PORT_OFFICER', 'PORT_MANAGER', 'PORT_EXEC', 'ADMIN')
        )
    );

-- Invoices policies
DROP POLICY IF EXISTS "Authenticated users can view invoices" ON invoices;
CREATE POLICY "Authenticated users can view invoices"
    ON invoices FOR SELECT
    USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Users can view their organization invoices" ON invoices;
CREATE POLICY "Users can view their organization invoices"
    ON invoices FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE profiles.id = auth.uid()
            AND profiles.organization_id = invoices.issued_to
        )
    );

DROP POLICY IF EXISTS "Port officers can manage invoices" ON invoices;
CREATE POLICY "Port officers can manage invoices"
    ON invoices FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid()
            AND role IN ('PORT_OFFICER', 'PORT_MANAGER', 'PORT_EXEC', 'ADMIN')
        )
    );

-- Invoice items policies (inherit from invoices)
DROP POLICY IF EXISTS "Authenticated users can view invoice items" ON invoice_items;
CREATE POLICY "Authenticated users can view invoice items"
    ON invoice_items FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM invoices
            WHERE invoices.id = invoice_items.invoice_id
            AND (
                auth.uid() IS NOT NULL
                OR EXISTS (
                    SELECT 1 FROM profiles
                    WHERE profiles.id = auth.uid()
                    AND profiles.organization_id = invoices.issued_to
                )
            )
        )
    );

