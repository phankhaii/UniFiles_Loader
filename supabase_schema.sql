-- ====================================================================
-- UniFiles Loader - Supabase Database Schema & Setup
-- Copy and paste this into Supabase Dashboard -> SQL Editor and click RUN
-- ====================================================================

-- 1. Create Files Table
CREATE TABLE IF NOT EXISTS public.files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    disk_filename TEXT,
    mimetype TEXT,
    category TEXT DEFAULT 'document',
    size BIGINT DEFAULT 0,
    folder_type TEXT DEFAULT 'personal', -- 'personal', 'department', 'public'
    department TEXT DEFAULT 'Kỹ Thuật', -- 'Kỹ Thuật', 'Kế Toán', 'Marketing', 'Nhân Sự', 'Ban Giám Đốc'
    uploader_email TEXT NOT NULL,
    uploader_name TEXT,
    uploader_role TEXT DEFAULT 'staff', -- 'admin', 'staff', 'manager'
    tags TEXT[] DEFAULT ARRAY[]::TEXT[],
    is_favorite BOOLEAN DEFAULT FALSE,
    share_token TEXT,
    download_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.files ENABLE ROW LEVEL SECURITY;

-- Allow read access for authenticated / anon in development
CREATE POLICY "Allow public read access" ON public.files
    FOR SELECT USING (true);

-- Allow insert access
CREATE POLICY "Allow public insert access" ON public.files
    FOR INSERT WITH CHECK (true);

-- Allow update access
CREATE POLICY "Allow public update access" ON public.files
    FOR UPDATE USING (true);

-- Allow delete access
CREATE POLICY "Allow public delete access" ON public.files
    FOR DELETE USING (true);

-- 2. Create Users Table for Company Staff
CREATE TABLE IF NOT EXISTS public.company_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL, -- 'admin' or 'staff'
    department TEXT NOT NULL,
    avatar TEXT,
    storage_quota_bytes BIGINT DEFAULT 5368709120, -- 5GB
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.company_users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public user read" ON public.company_users FOR SELECT USING (true);

-- Insert Demo Company Accounts
INSERT INTO public.company_users (email, name, role, department)
VALUES
    ('admin@unifiles.corp', 'Nguyễn Văn Quản Trị', 'admin', 'Ban Giám Đốc'),
    ('tech@unifiles.corp', 'Trần Kỹ Thuật (Dev)', 'staff', 'Kỹ Thuật'),
    ('ketoan@unifiles.corp', 'Lê Thị Kế Toán', 'staff', 'Kế Toán'),
    ('marketing@unifiles.corp', 'Phạm Marketing', 'staff', 'Marketing'),
    ('hr@unifiles.corp', 'Hoàng Nhân Sự', 'staff', 'Nhân Sự')
ON CONFLICT (email) DO NOTHING;
