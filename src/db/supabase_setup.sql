-- ============================================================
-- Mboko Jobs Cameroun - Complete Supabase PostgreSQL Schema
-- Execute this script in the Supabase SQL Editor
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    external_id TEXT,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    email VARCHAR(255) NOT NULL,
    city_country VARCHAR(150) NOT NULL,
    domain VARCHAR(150) NOT NULL,
    education_level VARCHAR(100) NOT NULL,
    experience_level VARCHAR(50) NOT NULL,
    contract_type VARCHAR(50) NOT NULL,
    cv_file_path TEXT NOT NULL,
    cover_letter_path TEXT,
    message TEXT,
    status VARCHAR(50) DEFAULT 'Reçu',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS employer_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    external_id TEXT,
    company_name VARCHAR(255) NOT NULL,
    contact_person VARCHAR(255) NOT NULL,
    phone_whatsapp VARCHAR(50) NOT NULL,
    email VARCHAR(255),
    location VARCHAR(150) NOT NULL,
    need_type VARCHAR(100) NOT NULL,
    job_title VARCHAR(255) NOT NULL,
    required_skills TEXT NOT NULL,
    years_experience VARCHAR(50) NOT NULL,
    positions_count INT DEFAULT 1,
    start_date VARCHAR(50) NOT NULL,
    salary_budget VARCHAR(100),
    description_file_path TEXT,
    status VARCHAR(50) DEFAULT 'Reçue',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS mini_sites (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug VARCHAR(255) UNIQUE NOT NULL,
    company_name VARCHAR(255) NOT NULL,
    domain_activity VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    logo_url TEXT,
    photos_urls JSONB DEFAULT '[]'::jsonb,
    phone VARCHAR(50) NOT NULL,
    whatsapp VARCHAR(50) NOT NULL,
    email VARCHAR(255) NOT NULL,
    location VARCHAR(150) NOT NULL,
    is_verified BOOLEAN DEFAULT true,
    open_positions JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS opportunities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    organization VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL,
    sector VARCHAR(150),
    location VARCHAR(255) NOT NULL,
    deadline VARCHAR(100),
    contract_type VARCHAR(100),
    salary_or_stipend VARCHAR(150),
    degree_required VARCHAR(150),
    description TEXT NOT NULL,
    requirements JSONB DEFAULT '[]'::jsonb,
    whatsapp_contact VARCHAR(50),
    is_hot BOOLEAN DEFAULT false,
    author_email VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS sector VARCHAR(150);

CREATE TABLE IF NOT EXISTS event_registrations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id VARCHAR(100) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(50) NOT NULL,
    profile_type VARCHAR(50) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS event_proposals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_name VARCHAR(255) NOT NULL,
    contact_person VARCHAR(255) NOT NULL,
    phone_whatsapp VARCHAR(50) NOT NULL,
    email VARCHAR(255),
    event_date VARCHAR(100),
    event_type VARCHAR(100),
    target_profiles TEXT,
    expected_participants INT DEFAULT 20,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS contact_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    subject VARCHAR(255),
    message TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'Nouveau',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS service_orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_title VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    email VARCHAR(255),
    details TEXT,
    status VARCHAR(50) DEFAULT 'Enregistrée',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    summary TEXT NOT NULL,
    link_url TEXT,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS alert_subscribers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS company_verifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    uid VARCHAR(128) UNIQUE NOT NULL,
    company_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(60),
    city VARCHAR(120),
    sector VARCHAR(150),
    rccm_number VARCHAR(120),
    doc_filename VARCHAR(255) NOT NULL,
    doc_original_name VARCHAR(255) NOT NULL,
    doc_mime_type VARCHAR(120) NOT NULL,
    doc_url TEXT NOT NULL,
    status VARCHAR(30) DEFAULT 'pending',
    review_note TEXT,
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMP WITH TIME ZONE,
    reviewed_by VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS push_subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    endpoint TEXT UNIQUE NOT NULL,
    p256dh TEXT NOT NULL,
    auth_key TEXT NOT NULL,
    user_uid VARCHAR(128),
    user_email VARCHAR(255),
    user_role VARCHAR(40) DEFAULT 'candidat',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS owner_uid VARCHAR(128);
ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS status VARCHAR(30) DEFAULT 'active';

-- Grants for public read listings and backend service_role administration
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON TABLE public.opportunities, public.mini_sites, public.notifications TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
