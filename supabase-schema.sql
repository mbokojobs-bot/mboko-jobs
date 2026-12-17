-- Mboko Jobs Cameroun — Schéma PostgreSQL complet pour Supabase
-- Copiez-collez ce script dans Supabase > SQL Editor > New Query > Run

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'candidat' CHECK (role IN ('candidat', 'entreprise', 'superadmin')),
  phone TEXT DEFAULT '',
  city TEXT DEFAULT 'Douala',
  specialty_or_sector TEXT DEFAULT '',
  rccm_number TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  verification_status TEXT DEFAULT 'approved',
  verification_doc_url TEXT DEFAULT '',
  verification_doc_name TEXT DEFAULT '',
  verification_note TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_login_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  login_count INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS public.company_verifications (
  uid TEXT PRIMARY KEY,
  company_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT DEFAULT '',
  city TEXT DEFAULT 'Douala',
  sector TEXT DEFAULT '',
  rccm_number TEXT,
  doc_filename TEXT DEFAULT '',
  doc_original_name TEXT DEFAULT '',
  doc_mime_type TEXT DEFAULT 'application/pdf',
  doc_url TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  review_note TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ,
  reviewed_by TEXT
);

CREATE TABLE IF NOT EXISTS public.opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  organization TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'Emploi',
  sector TEXT DEFAULT 'Commerce, Vente & Marketing',
  location TEXT NOT NULL DEFAULT 'Cameroun',
  deadline TEXT DEFAULT 'Ouvert',
  contract_type TEXT DEFAULT 'CDI',
  salary_or_stipend TEXT DEFAULT 'Selon profil',
  degree_required TEXT DEFAULT 'Non spécifié',
  description TEXT NOT NULL,
  requirements JSONB DEFAULT '[]'::jsonb,
  whatsapp_contact TEXT DEFAULT '',
  official_doc_url TEXT,
  is_hot BOOLEAN DEFAULT TRUE,
  owner_uid TEXT,
  author_email TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'paused')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  city_country TEXT DEFAULT '',
  domain TEXT DEFAULT '',
  education_level TEXT DEFAULT '',
  experience_level TEXT DEFAULT '',
  contract_type TEXT DEFAULT 'CDI',
  message TEXT DEFAULT '',
  cv_file_name TEXT,
  cover_letter_file_name TEXT,
  status TEXT DEFAULT 'Reçu',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.employer_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name TEXT NOT NULL,
  contact_person TEXT NOT NULL,
  phone_whatsapp TEXT NOT NULL,
  email TEXT DEFAULT '',
  location TEXT DEFAULT '',
  need_type TEXT DEFAULT '',
  job_title TEXT DEFAULT '',
  required_skills TEXT DEFAULT '',
  years_experience TEXT DEFAULT '',
  positions_count INTEGER DEFAULT 1,
  start_date TEXT DEFAULT '',
  salary_budget TEXT DEFAULT '',
  description_file_name TEXT,
  status TEXT DEFAULT 'Reçue',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.company_mini_sites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  company_name TEXT NOT NULL,
  domain TEXT DEFAULT '',
  location TEXT DEFAULT 'Douala',
  description TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  whatsapp TEXT DEFAULT '',
  email TEXT DEFAULT '',
  logo_url TEXT DEFAULT '',
  photos JSONB DEFAULT '[]'::jsonb,
  is_verified BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.event_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id TEXT NOT NULL,
  event_title TEXT DEFAULT '',
  full_name TEXT NOT NULL,
  email TEXT DEFAULT '',
  phone TEXT NOT NULL,
  profile_type TEXT DEFAULT 'Candidat',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.event_proposals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name TEXT NOT NULL,
  contact_person TEXT NOT NULL,
  phone_whatsapp TEXT NOT NULL,
  email TEXT DEFAULT '',
  event_date TEXT DEFAULT '',
  event_type TEXT DEFAULT '',
  target_profiles TEXT DEFAULT '',
  expected_participants INTEGER DEFAULT 30,
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.service_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_title TEXT NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT DEFAULT '',
  details TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT DEFAULT '',
  subject TEXT DEFAULT '',
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Annonce Emploi',
  summary TEXT NOT NULL,
  link_url TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.alert_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  endpoint TEXT PRIMARY KEY,
  p256dh TEXT NOT NULL,
  auth_key TEXT NOT NULL,
  user_uid TEXT,
  user_email TEXT,
  user_role TEXT DEFAULT 'candidat',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.app_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Storage bucket pour les justificatifs entreprises et la config Push
INSERT INTO storage.buckets (id, name, public)
VALUES ('company-docs', 'company-docs', false)
ON CONFLICT (id) DO NOTHING;

-- Sécurité Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- Lecture publique des offres actives et notifications
DROP POLICY IF EXISTS "Public read opportunities" ON public.opportunities;
CREATE POLICY "Public read opportunities" ON public.opportunities FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read notifications" ON public.notifications;
CREATE POLICY "Public read notifications" ON public.notifications FOR SELECT USING (true);

-- Profil utilisateur : propriétaire lit, crée et met à jour son propre profil
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users insert own profile" ON public.profiles;
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
