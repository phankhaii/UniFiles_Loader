-- ====================================================================
-- UniFiles Loader - Supabase Database Schema & Setup (Full Version)
-- Copy and paste this into Supabase Dashboard -> SQL Editor and click RUN
-- ====================================================================

-- 1. Create Folders Table (Folder Tree)
CREATE TABLE IF NOT EXISTS public.folders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    parent_id UUID REFERENCES public.folders(id) ON DELETE CASCADE,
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
    folder_id UUID REFERENCES public.folders(id) ON DELETE SET NULL,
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

-- Enable RLS
ALTER TABLE public.files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access" ON public.files FOR SELECT USING (true);
CREATE POLICY "Allow public insert access" ON public.files FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access" ON public.files FOR UPDATE USING (true);
CREATE POLICY "Allow public delete access" ON public.files FOR DELETE USING (true);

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
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.company_users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public user read" ON public.company_users FOR SELECT USING (true);

-- Insert Demo Company Accounts
INSERT INTO public.company_users (username, email, name, role, department, storage_quota_bytes)
VALUES
    ('admin', 'admin@unifiles.corp', 'Nguyễn Văn Quản Trị', 'admin', 'Ban Giám Đốc', 21474836480),
    ('tech', 'tech@unifiles.corp', 'Trần Kỹ Thuật (Dev)', 'staff', 'Kỹ Thuật', 5368709120),
    ('ketoan', 'ketoan@unifiles.corp', 'Lê Thị Kế Toán', 'staff', 'Kế Toán', 5368709120),
    ('marketing', 'marketing@unifiles.corp', 'Phạm Marketing', 'staff', 'Marketing', 5368709120),
    ('hr', 'hr@unifiles.corp', 'Hoàng Nhân Sự', 'staff', 'Nhân Sự', 5368709120)
ON CONFLICT (email) DO NOTHING;
