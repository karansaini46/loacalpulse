-- Initial Schema for LocalPulse
-- Database: PostgreSQL 15 (Supabase)

-- 1. Create Enums
DO $$ BEGIN
    CREATE TYPE plan_tier AS ENUM ('free', 'pro', 'agency');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE site_status AS ENUM ('up', 'down', 'degraded', 'paused');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE incident_status AS ENUM ('open', 'resolved');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE review_platform AS ENUM ('google', 'yelp', 'facebook', 'tripadvisor');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE appointment_status AS ENUM ('scheduled', 'completed', 'no_show', 'cancelled');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE reminder_channel AS ENUM ('sms', 'email');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE reminder_status AS ENUM ('pending', 'sent', 'failed');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE alert_channel AS ENUM ('email', 'slack', 'webhook');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE member_role AS ENUM ('owner', 'admin', 'viewer');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- 2. Trigger Function for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 3. Create Tables

-- organizations
CREATE TABLE IF NOT EXISTS organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    owner_id UUID NOT NULL, -- references auth.users(id) in practice
    plan_tier plan_tier NOT NULL DEFAULT 'free',
    stripe_customer_id TEXT,
    stripe_subscription_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- organization_members
CREATE TABLE IF NOT EXISTS organization_members (
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL, -- references auth.users(id) in practice
    role member_role NOT NULL DEFAULT 'viewer',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (organization_id, user_id)
);

-- sites
CREATE TABLE IF NOT EXISTS sites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    url TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    uptime_enabled BOOLEAN NOT NULL DEFAULT true,
    analytics_enabled BOOLEAN NOT NULL DEFAULT false,
    check_interval_seconds INT NOT NULL DEFAULT 300,
    last_status site_status,
    last_checked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- uptime_checks
CREATE TABLE IF NOT EXISTS uptime_checks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    site_id UUID NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
    status site_status NOT NULL,
    response_time_ms INT,
    status_code INT,
    error_message TEXT,
    checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- incidents
CREATE TABLE IF NOT EXISTS incidents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    site_id UUID NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
    status incident_status NOT NULL DEFAULT 'open',
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ,
    duration_seconds INT,
    cause TEXT,
    alert_sent BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- analytics_events
CREATE TABLE IF NOT EXISTS analytics_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    site_id UUID NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
    visitor_id TEXT NOT NULL,
    page_url TEXT NOT NULL,
    referrer TEXT,
    utm_source TEXT,
    utm_medium TEXT,
    utm_campaign TEXT,
    device_type TEXT,
    country TEXT,
    browser TEXT,
    session_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- keywords
CREATE TABLE IF NOT EXISTS keywords (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    keyword TEXT NOT NULL,
    target_url TEXT NOT NULL,
    country_code CHAR(2) NOT NULL DEFAULT 'US',
    language CHAR(2) NOT NULL DEFAULT 'en',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- rank_history
CREATE TABLE IF NOT EXISTS rank_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    keyword_id UUID NOT NULL REFERENCES keywords(id) ON DELETE CASCADE,
    position INT,
    url_found TEXT,
    page INT,
    checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- businesses
CREATE TABLE IF NOT EXISTS businesses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    google_place_id TEXT,
    yelp_business_id TEXT,
    facebook_page_id TEXT,
    tripadvisor_id TEXT,
    average_rating NUMERIC(2,1),
    total_reviews INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- reviews
CREATE TABLE IF NOT EXISTS reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    platform review_platform NOT NULL,
    reviewer_name TEXT NOT NULL,
    rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    review_text TEXT,
    review_date DATE,
    external_id TEXT NOT NULL,
    response_sent BOOLEAN NOT NULL DEFAULT false,
    sentiment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT reviews_business_platform_ext_id_key UNIQUE (business_id, platform, external_id)
);

-- appointments
CREATE TABLE IF NOT EXISTS appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    client_name TEXT NOT NULL,
    client_email TEXT,
    client_phone TEXT,
    service_name TEXT NOT NULL,
    appointment_at TIMESTAMPTZ NOT NULL,
    duration_minutes INT NOT NULL,
    status appointment_status NOT NULL DEFAULT 'scheduled',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- reminders
CREATE TABLE IF NOT EXISTS reminders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
    channel reminder_channel NOT NULL,
    scheduled_for TIMESTAMPTZ NOT NULL,
    sent_at TIMESTAMPTZ,
    status reminder_status NOT NULL DEFAULT 'pending',
    message_body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- alert_configs
CREATE TABLE IF NOT EXISTS alert_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    channel alert_channel NOT NULL,
    destination TEXT NOT NULL,
    module_type TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Apply Triggers

DROP TRIGGER IF EXISTS set_organizations_updated_at ON organizations;
CREATE TRIGGER set_organizations_updated_at
BEFORE UPDATE ON organizations
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS set_sites_updated_at ON sites;
CREATE TRIGGER set_sites_updated_at
BEFORE UPDATE ON sites
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS set_businesses_updated_at ON businesses;
CREATE TRIGGER set_businesses_updated_at
BEFORE UPDATE ON businesses
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS set_appointments_updated_at ON appointments;
CREATE TRIGGER set_appointments_updated_at
BEFORE UPDATE ON appointments
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- 5. Indexes

-- FK Indexes
CREATE INDEX IF NOT EXISTS idx_organizations_owner_id ON organizations(owner_id);
CREATE INDEX IF NOT EXISTS idx_organization_members_org_id ON organization_members(organization_id);
CREATE INDEX IF NOT EXISTS idx_organization_members_user_id ON organization_members(user_id);
CREATE INDEX IF NOT EXISTS idx_sites_org_id ON sites(organization_id);
CREATE INDEX IF NOT EXISTS idx_uptime_checks_site_id ON uptime_checks(site_id);
CREATE INDEX IF NOT EXISTS idx_incidents_site_id ON incidents(site_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_site_id ON analytics_events(site_id);
CREATE INDEX IF NOT EXISTS idx_keywords_org_id ON keywords(organization_id);
CREATE INDEX IF NOT EXISTS idx_rank_history_keyword_id ON rank_history(keyword_id);
CREATE INDEX IF NOT EXISTS idx_businesses_org_id ON businesses(organization_id);
CREATE INDEX IF NOT EXISTS idx_reviews_business_id ON reviews(business_id);
CREATE INDEX IF NOT EXISTS idx_appointments_org_id ON appointments(organization_id);
CREATE INDEX IF NOT EXISTS idx_reminders_appointment_id ON reminders(appointment_id);
CREATE INDEX IF NOT EXISTS idx_alert_configs_org_id ON alert_configs(organization_id);

-- Requested Custom Indexes
CREATE INDEX IF NOT EXISTS idx_uptime_checks_site_time ON uptime_checks(site_id, checked_at DESC);
CREATE INDEX IF NOT EXISTS idx_rank_history_keyword_time ON rank_history(keyword_id, checked_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_site_time ON analytics_events(site_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sites_org_time ON sites(organization_id, created_at);
CREATE INDEX IF NOT EXISTS idx_keywords_org_time ON keywords(organization_id, created_at);
CREATE INDEX IF NOT EXISTS idx_appointments_time ON appointments(appointment_at);


-- 6. Row Level Security (RLS)

-- Helper function to fetch organizations for the current user safely without recursion
CREATE OR REPLACE FUNCTION public.get_user_orgs()
RETURNS SETOF UUID
LANGUAGE sql SECURITY DEFINER
SET search_path = public
AS $$
    SELECT organization_id FROM organization_members WHERE user_id = auth.uid();
$$;

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can access their organizations"
ON organizations FOR ALL
USING (id IN (SELECT public.get_user_orgs()));

ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can access members of their organizations"
ON organization_members FOR ALL
USING (organization_id IN (SELECT public.get_user_orgs()));

ALTER TABLE sites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can access sites of their organizations"
ON sites FOR ALL
USING (organization_id IN (SELECT public.get_user_orgs()));

ALTER TABLE uptime_checks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can access uptime checks of their sites"
ON uptime_checks FOR ALL
USING (site_id IN (SELECT id FROM sites WHERE organization_id IN (SELECT public.get_user_orgs())));

ALTER TABLE incidents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can access incidents of their sites"
ON incidents FOR ALL
USING (site_id IN (SELECT id FROM sites WHERE organization_id IN (SELECT public.get_user_orgs())));

ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can access analytics of their sites"
ON analytics_events FOR ALL
USING (site_id IN (SELECT id FROM sites WHERE organization_id IN (SELECT public.get_user_orgs())));

ALTER TABLE keywords ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can access keywords of their organizations"
ON keywords FOR ALL
USING (organization_id IN (SELECT public.get_user_orgs()));

ALTER TABLE rank_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can access rank history of their keywords"
ON rank_history FOR ALL
USING (keyword_id IN (SELECT id FROM keywords WHERE organization_id IN (SELECT public.get_user_orgs())));

ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can access businesses of their organizations"
ON businesses FOR ALL
USING (organization_id IN (SELECT public.get_user_orgs()));

ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can access reviews of their businesses"
ON reviews FOR ALL
USING (business_id IN (SELECT id FROM businesses WHERE organization_id IN (SELECT public.get_user_orgs())));

ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can access appointments of their organizations"
ON appointments FOR ALL
USING (organization_id IN (SELECT public.get_user_orgs()));

ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can access reminders of their appointments"
ON reminders FOR ALL
USING (appointment_id IN (SELECT id FROM appointments WHERE organization_id IN (SELECT public.get_user_orgs())));

ALTER TABLE alert_configs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can access alert configs of their organizations"
ON alert_configs FOR ALL
USING (organization_id IN (SELECT public.get_user_orgs()));
