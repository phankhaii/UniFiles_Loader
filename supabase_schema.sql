-- ====================================================================
-- UniFiles Loader - Supabase Database Schema & Setup (Full Version)
-- Copy and paste this into Supabase Dashboard -> SQL Editor and click RUN
-- ====================================================================

-- 0. Create Departments Table
CREATE TABLE IF NOT EXISTS public.departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT UNIQUE NOT NULL,
    code TEXT,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 1. Create Folders Table (Folder Tree)
CREATE TABLE IF NOT EXISTS public.folders (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    parent_id TEXT REFERENCES public.folders(id) ON DELETE CASCADE,
    folder_type TEXT DEFAULT 'personal', -- 'personal', 'department', 'public'
    department TEXT DEFAULT 'Kỹ Thuật',
    owner_email TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create Files Table (with SHA-256 & AI Classification)
CREATE TABLE IF NOT EXISTS public.files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    disk_filename TEXT,
    mimetype TEXT,
    category TEXT DEFAULT 'document',
    size BIGINT DEFAULT 0,
    folder_type TEXT DEFAULT 'personal',
    folder_id TEXT REFERENCES public.folders(id) ON DELETE SET NULL,
    department TEXT DEFAULT 'Kỹ Thuật',
    uploader_email TEXT NOT NULL,
    uploader_name TEXT,
    uploader_role TEXT DEFAULT 'staff',
    sha256 TEXT,
    integrity_verified BOOLEAN DEFAULT TRUE,
    ai_topic TEXT,
    ai_sensitivity TEXT,
    ai_confidence INTEGER,
    ai_summary TEXT,
    tags TEXT[] DEFAULT ARRAY[]::TEXT[],
    is_favorite BOOLEAN DEFAULT FALSE,
    share_token TEXT,
    download_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Create Shares Table (Password, Expiry, Max Downloads, Revocation)
CREATE TABLE IF NOT EXISTS public.shares (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    file_id UUID REFERENCES public.files(id) ON DELETE CASCADE,
    token TEXT UNIQUE NOT NULL,
    visibility TEXT DEFAULT 'public', -- 'public' | 'internal'
    password_hash TEXT,
    max_downloads INTEGER DEFAULT 0,
    download_count INTEGER DEFAULT 0,
    expires_at TIMESTAMPTZ,
    revoked BOOLEAN DEFAULT FALSE,
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Create Audit Logs Table
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    action TEXT NOT NULL,
    user_email TEXT,
    user_name TEXT,
    user_role TEXT,
    target_type TEXT,
    target_id TEXT,
    target_name TEXT,
    details TEXT,
    ip TEXT,
    status TEXT DEFAULT 'success',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Create Users Table for Company Staff
CREATE TABLE IF NOT EXISTS public.company_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username TEXT UNIQUE,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL, -- 'admin' or 'staff'
    department TEXT NOT NULL,
    avatar TEXT,
    active BOOLEAN DEFAULT TRUE,
    storage_quota_bytes BIGINT DEFAULT 5368709120, -- 5GB
    password_hash TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Create System Settings Table
CREATE TABLE IF NOT EXISTS public.system_settings (
    id TEXT PRIMARY KEY DEFAULT 'default',
    download_speed_limit_kbps INTEGER DEFAULT 0,
    upload_speed_limit_kbps INTEGER DEFAULT 0,
    rate_limit_requests_per_min INTEGER DEFAULT 300,
    default_quota_gb INTEGER DEFAULT 5,
    ai_auto_classify_on_upload BOOLEAN DEFAULT TRUE,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ====================================================================
-- Migration helpers (safe to re-run if tables already exist)
-- ====================================================================
ALTER TABLE public.folders ADD COLUMN IF NOT EXISTS parent_id TEXT;
ALTER TABLE public.folders ADD COLUMN IF NOT EXISTS folder_type TEXT DEFAULT 'personal';
ALTER TABLE public.folders ADD COLUMN IF NOT EXISTS department TEXT DEFAULT 'Kỹ Thuật';
ALTER TABLE public.folders ADD COLUMN IF NOT EXISTS owner_email TEXT;
ALTER TABLE public.folders ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.folders ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE public.files ADD COLUMN IF NOT EXISTS disk_filename TEXT;
ALTER TABLE public.files ADD COLUMN IF NOT EXISTS mimetype TEXT;
ALTER TABLE public.files ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'document';
ALTER TABLE public.files ADD COLUMN IF NOT EXISTS size BIGINT DEFAULT 0;
ALTER TABLE public.files ADD COLUMN IF NOT EXISTS folder_type TEXT DEFAULT 'personal';
ALTER TABLE public.files ADD COLUMN IF NOT EXISTS folder_id TEXT;
ALTER TABLE public.files ADD COLUMN IF NOT EXISTS department TEXT DEFAULT 'Kỹ Thuật';
ALTER TABLE public.files ADD COLUMN IF NOT EXISTS uploader_email TEXT;
ALTER TABLE public.files ADD COLUMN IF NOT EXISTS uploader_name TEXT;
ALTER TABLE public.files ADD COLUMN IF NOT EXISTS uploader_role TEXT DEFAULT 'staff';
ALTER TABLE public.files ADD COLUMN IF NOT EXISTS sha256 TEXT;
ALTER TABLE public.files ADD COLUMN IF NOT EXISTS integrity_verified BOOLEAN DEFAULT TRUE;
ALTER TABLE public.files ADD COLUMN IF NOT EXISTS ai_topic TEXT;
ALTER TABLE public.files ADD COLUMN IF NOT EXISTS ai_sensitivity TEXT;
ALTER TABLE public.files ADD COLUMN IF NOT EXISTS ai_confidence INTEGER;
ALTER TABLE public.files ADD COLUMN IF NOT EXISTS ai_summary TEXT;
ALTER TABLE public.files ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE public.files ADD COLUMN IF NOT EXISTS is_favorite BOOLEAN DEFAULT FALSE;
ALTER TABLE public.files ADD COLUMN IF NOT EXISTS share_token TEXT;
ALTER TABLE public.files ADD COLUMN IF NOT EXISTS download_count INTEGER DEFAULT 0;
ALTER TABLE public.files ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.files ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE public.company_users ADD COLUMN IF NOT EXISTS password_hash TEXT;
ALTER TABLE public.company_users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'folders' AND column_name = 'id' AND data_type = 'uuid'
    ) THEN
        ALTER TABLE public.files DROP CONSTRAINT IF EXISTS files_folder_id_fkey;
        ALTER TABLE public.folders DROP CONSTRAINT IF EXISTS folders_parent_id_fkey;
        ALTER TABLE public.folders ALTER COLUMN id TYPE TEXT USING id::TEXT;
        ALTER TABLE public.folders ALTER COLUMN parent_id TYPE TEXT USING parent_id::TEXT;
        ALTER TABLE public.files ALTER COLUMN folder_id TYPE TEXT USING folder_id::TEXT;
        ALTER TABLE public.folders ADD CONSTRAINT folders_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.folders(id) ON DELETE CASCADE;
        ALTER TABLE public.files ADD CONSTRAINT files_folder_id_fkey FOREIGN KEY (folder_id) REFERENCES public.folders(id) ON DELETE SET NULL;
    END IF;
END $$;

-- ====================================================================
-- Enable RLS & Policies for Full Sync
-- ====================================================================
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- Departments policies
DROP POLICY IF EXISTS "Allow public departments read" ON public.departments;
DROP POLICY IF EXISTS "Allow public departments insert" ON public.departments;
DROP POLICY IF EXISTS "Allow public departments update" ON public.departments;
CREATE POLICY "Allow public departments read" ON public.departments FOR SELECT USING (true);
CREATE POLICY "Allow public departments insert" ON public.departments FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public departments update" ON public.departments FOR UPDATE USING (true);

-- Files policies
DROP POLICY IF EXISTS "Allow public read access" ON public.files;
DROP POLICY IF EXISTS "Allow public insert access" ON public.files;
DROP POLICY IF EXISTS "Allow public update access" ON public.files;
DROP POLICY IF EXISTS "Allow public delete access" ON public.files;
CREATE POLICY "Allow public read access" ON public.files FOR SELECT USING (true);
CREATE POLICY "Allow public insert access" ON public.files FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access" ON public.files FOR UPDATE USING (true);
CREATE POLICY "Allow public delete access" ON public.files FOR DELETE USING (true);

-- Folders policies
DROP POLICY IF EXISTS "Allow public folders read" ON public.folders;
DROP POLICY IF EXISTS "Allow public folders insert" ON public.folders;
DROP POLICY IF EXISTS "Allow public folders update" ON public.folders;
DROP POLICY IF EXISTS "Allow public folders delete" ON public.folders;
CREATE POLICY "Allow public folders read" ON public.folders FOR SELECT USING (true);
CREATE POLICY "Allow public folders insert" ON public.folders FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public folders update" ON public.folders FOR UPDATE USING (true);
CREATE POLICY "Allow public folders delete" ON public.folders FOR DELETE USING (true);

-- Shares policies
DROP POLICY IF EXISTS "Allow public shares read" ON public.shares;
DROP POLICY IF EXISTS "Allow public shares insert" ON public.shares;
DROP POLICY IF EXISTS "Allow public shares update" ON public.shares;
DROP POLICY IF EXISTS "Allow public shares delete" ON public.shares;
CREATE POLICY "Allow public shares read" ON public.shares FOR SELECT USING (true);
CREATE POLICY "Allow public shares insert" ON public.shares FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public shares update" ON public.shares FOR UPDATE USING (true);
CREATE POLICY "Allow public shares delete" ON public.shares FOR DELETE USING (true);

-- Audit logs policies
DROP POLICY IF EXISTS "Allow public logs read" ON public.audit_logs;
DROP POLICY IF EXISTS "Allow public logs insert" ON public.audit_logs;
CREATE POLICY "Allow public logs read" ON public.audit_logs FOR SELECT USING (true);
CREATE POLICY "Allow public logs insert" ON public.audit_logs FOR INSERT WITH CHECK (true);

-- Company users policies
DROP POLICY IF EXISTS "Allow public user read" ON public.company_users;
DROP POLICY IF EXISTS "Allow public user insert" ON public.company_users;
DROP POLICY IF EXISTS "Allow public user update" ON public.company_users;
DROP POLICY IF EXISTS "Allow public user delete" ON public.company_users;
CREATE POLICY "Allow public user read" ON public.company_users FOR SELECT USING (true);
CREATE POLICY "Allow public user insert" ON public.company_users FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public user update" ON public.company_users FOR UPDATE USING (true);
CREATE POLICY "Allow public user delete" ON public.company_users FOR DELETE USING (true);

-- System settings policies
DROP POLICY IF EXISTS "Allow public settings read" ON public.system_settings;
DROP POLICY IF EXISTS "Allow public settings insert" ON public.system_settings;
DROP POLICY IF EXISTS "Allow public settings update" ON public.system_settings;
CREATE POLICY "Allow public settings read" ON public.system_settings FOR SELECT USING (true);
CREATE POLICY "Allow public settings insert" ON public.system_settings FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public settings update" ON public.system_settings FOR UPDATE USING (true);

-- Insert Demo Company Accounts (will be updated with exact local hashes on server startup)
INSERT INTO public.company_users (username, email, name, role, department, storage_quota_bytes)
VALUES
    ('admin', 'admin@unifiles.corp', 'Nguyễn Văn Quản Trị', 'admin', 'Ban Giám Đốc', 21474836480),
    ('tech', 'tech@unifiles.corp', 'Trần Kỹ Thuật (Dev)', 'staff', 'Kỹ Thuật', 5368709120),
    ('ketoan', 'ketoan@unifiles.corp', 'Lê Thị Kế Toán', 'staff', 'Kế Toán', 5368709120),
    ('marketing', 'marketing@unifiles.corp', 'Phạm Marketing', 'staff', 'Marketing', 5368709120),
    ('hr', 'hr@unifiles.corp', 'Hoàng Nhân Sự', 'staff', 'Nhân Sự', 5368709120)
ON CONFLICT (email) DO NOTHING;

-- Refresh PostgREST schema cache
NOTIFY pgrst, 'reload schema';
