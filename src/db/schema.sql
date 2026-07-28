-- ============================================================
-- Mboko Jobs - PostgreSQL Database Schema
-- Baseline: "1 camerounais 1 job obligatoire, ton job t'attend"
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table: users (Candidates, Employers, Admin)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(50) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'candidate', -- 'candidate', 'employer', 'admin'
    full_name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table: candidates (Candidate detailed profiles)
CREATE TABLE IF NOT EXISTS candidates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    city_country VARCHAR(150) NOT NULL,
    domain_of_expertise VARCHAR(150) NOT NULL,
    education_level VARCHAR(100) NOT NULL,
    years_experience VARCHAR(50) NOT NULL,
    preferred_contract VARCHAR(50) NOT NULL,
    bio TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table: applications (CV submissions & job applications)
CREATE TABLE IF NOT EXISTS applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_id UUID REFERENCES candidates(id) ON DELETE SET NULL,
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
    status VARCHAR(50) DEFAULT 'Reçu', -- 'Reçu', 'En cours', 'Transmis', 'Sélectionné'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table: employers (Companies details)
CREATE TABLE IF NOT EXISTS employers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    company_name VARCHAR(255) NOT NULL,
    contact_person VARCHAR(255) NOT NULL,
    location VARCHAR(150) NOT NULL,
    industry_sector VARCHAR(150) NOT NULL,
    logo_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table: employer_requests (Recruitment & Internship Requests)
CREATE TABLE IF NOT EXISTS employer_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employer_id UUID REFERENCES employers(id) ON DELETE SET NULL,
    company_name VARCHAR(255) NOT NULL,
    contact_person VARCHAR(255) NOT NULL,
    phone_whatsapp VARCHAR(50) NOT NULL,
    email VARCHAR(255) NOT NULL,
    location VARCHAR(150) NOT NULL,
    need_type VARCHAR(100) NOT NULL, -- 'Recrutement (CDI/CDD)', 'Stagiaires', 'Freelance'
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

-- Table: mini_sites (Company Vitrine Pages)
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
    is_verified BOOLEAN DEFAULT false,
    open_positions JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table: events (Recruitment Events & Job Fairs)
CREATE TABLE IF NOT EXISTS events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    event_date VARCHAR(50) NOT NULL,
    event_time VARCHAR(50) NOT NULL,
    location VARCHAR(255) NOT NULL,
    format VARCHAR(50) NOT NULL, -- 'Présentiel', 'En ligne', 'Hybride'
    description TEXT NOT NULL,
    target_profiles JSONB DEFAULT '[]'::jsonb,
    participating_companies JSONB DEFAULT '[]'::jsonb,
    image_url TEXT,
    registered_count INT DEFAULT 0,
    is_upcoming BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table: event_registrations
CREATE TABLE IF NOT EXISTS event_registrations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID REFERENCES events(id) ON DELETE CASCADE,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    profile_type VARCHAR(50) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table: services (Mboko Jobs Offered Services)
CREATE TABLE IF NOT EXISTS services (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    short_desc TEXT NOT NULL,
    full_desc TEXT NOT NULL,
    benefits JSONB DEFAULT '[]'::jsonb,
    process_steps JSONB DEFAULT '[]'::jsonb,
    starting_price VARCHAR(100) NOT NULL,
    icon_name VARCHAR(100) NOT NULL,
    is_popular BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table: articles (Career Tips & Blog)
CREATE TABLE IF NOT EXISTS articles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug VARCHAR(255) UNIQUE NOT NULL,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    read_time VARCHAR(50) NOT NULL,
    published_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    summary TEXT NOT NULL,
    content TEXT NOT NULL,
    image_url TEXT,
    youtube_url TEXT,
    author VARCHAR(150) DEFAULT 'Équipe Mboko Jobs'
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_applications_email ON applications(email);
CREATE INDEX IF NOT EXISTS idx_employer_requests_email ON employer_requests(email);
CREATE INDEX IF NOT EXISTS idx_mini_sites_slug ON mini_sites(slug);
CREATE INDEX IF NOT EXISTS idx_articles_slug ON articles(slug);
