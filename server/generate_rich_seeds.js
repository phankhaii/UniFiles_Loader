const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const UPLOAD_DIR = path.join(__dirname, 'uploads');
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'files.json');

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

// 1. Banner Marketing SVG (Real rich graphics)
const bannerSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450">
  <defs>
    <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#2563EB;stop-opacity:1" />
      <stop offset="50%" style="stop-color:#4F46E5;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#7C3AED;stop-opacity:1" />
    </linearGradient>
    <linearGradient id="glow" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" style="stop-color:#38BDF8;stop-opacity:0.8" />
      <stop offset="100%" style="stop-color:#F472B6;stop-opacity:0.8" />
    </linearGradient>
  </defs>
  <rect width="800" height="450" rx="20" fill="url(#grad1)"/>
  <circle cx="700" cy="80" r="140" fill="#FFFFFF" fill-opacity="0.08" />
  <circle cx="100" cy="380" r="180" fill="#FFFFFF" fill-opacity="0.05" />
  <rect x="60" y="60" width="160" height="40" rx="20" fill="#FFFFFF" fill-opacity="0.2" />
  <text x="140" y="86" font-family="'Plus Jakarta Sans', sans-serif" font-size="16" font-weight="bold" fill="#FFFFFF" text-anchor="middle">MARKETING 2026</text>
  <text x="60" y="180" font-family="'Plus Jakarta Sans', sans-serif" font-size="44" font-weight="800" fill="#FFFFFF">UniFiles Enterprise</text>
  <text x="60" y="235" font-family="'Plus Jakarta Sans', sans-serif" font-size="28" font-weight="600" fill="url(#glow)">Hệ thống Lưu trữ Tập trung</text>
  <text x="60" y="290" font-family="'Plus Jakarta Sans', sans-serif" font-size="18" fill="#E0E7FF">Bảo mật đa tầng • Phân quyền phòng ban • Tích hợp Supabase</text>
  <rect x="60" y="340" width="200" height="50" rx="12" fill="#FFFFFF" />
  <text x="160" y="372" font-family="'Plus Jakarta Sans', sans-serif" font-size="18" font-weight="bold" fill="#2563EB" text-anchor="middle">Khám Phá Ngay →</text>
</svg>`;

// 2. Dashboard UI Mockup SVG (Real rich graphics)
const dashboardSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450">
  <rect width="800" height="450" rx="16" fill="#0F172A"/>
  <!-- Top bar -->
  <rect x="20" y="20" width="760" height="48" rx="8" fill="#1E293B"/>
  <circle cx="50" cy="44" r="8" fill="#EF4444"/>
  <circle cx="74" cy="44" r="8" fill="#F59E0B"/>
  <circle cx="98" cy="44" r="8" fill="#10B981"/>
  <text x="130" y="50" font-family="'Plus Jakarta Sans', sans-serif" font-size="14" font-weight="bold" fill="#F8FAFC">Dashboard Phân Tích Dữ Liệu</text>
  <!-- Chart Card -->
  <rect x="20" y="88" width="500" height="330" rx="12" fill="#1E293B"/>
  <text x="44" y="125" font-family="'Plus Jakarta Sans', sans-serif" font-size="18" font-weight="600" fill="#FFFFFF">Lưu Lượng Truy Cập Server</text>
  <path d="M 50 360 Q 150 220, 250 280 T 450 160" fill="none" stroke="#2563EB" stroke-width="4"/>
  <path d="M 50 360 Q 150 280, 250 320 T 450 240" fill="none" stroke="#10B981" stroke-width="4"/>
  <!-- Right Stats Cards -->
  <rect x="540" y="88" width="240" height="100" rx="12" fill="#2563EB"/>
  <text x="560" y="125" font-family="'Plus Jakarta Sans', sans-serif" font-size="14" fill="#DBEAFE">Tổng Tập Tin</text>
  <text x="560" y="165" font-family="'Plus Jakarta Sans', sans-serif" font-size="32" font-weight="bold" fill="#FFFFFF">1,482 files</text>
  
  <rect x="540" y="202" width="240" height="100" rx="12" fill="#059669"/>
  <text x="560" y="238" font-family="'Plus Jakarta Sans', sans-serif" font-size="14" fill="#D1FAE5">Băng Thông</text>
  <text x="560" y="278" font-family="'Plus Jakarta Sans', sans-serif" font-size="32" font-weight="bold" fill="#FFFFFF">98.4 GB</text>
  
  <rect x="540" y="318" width="240" height="100" rx="12" fill="#1E293B"/>
  <text x="560" y="352" font-family="'Plus Jakarta Sans', sans-serif" font-size="14" fill="#94A3B8">Supabase Sync</text>
  <text x="560" y="390" font-family="'Plus Jakarta Sans', sans-serif" font-size="22" font-weight="bold" fill="#10B981">● 100% Online</text>
</svg>`;

// 3. Network Architecture Diagram SVG
const architectureSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450">
  <rect width="800" height="450" rx="16" fill="#F8FAFC"/>
  <text x="400" y="50" font-family="'Plus Jakarta Sans', sans-serif" font-size="24" font-weight="bold" fill="#0F172A" text-anchor="middle">Sơ Đồ Kiến Trúc Client - Server (UniFiles)</text>
  
  <!-- Client Box -->
  <rect x="60" y="140" width="200" height="180" rx="14" fill="#EFF6FF" stroke="#2563EB" stroke-width="2"/>
  <text x="160" y="180" font-family="sans-serif" font-size="28" text-anchor="middle">💻</text>
  <text x="160" y="220" font-family="sans-serif" font-size="18" font-weight="bold" fill="#1E40AF" text-anchor="middle">React Client</text>
  <text x="160" y="250" font-family="sans-serif" font-size="13" fill="#475569" text-anchor="middle">Ant Design UI</text>
  <text x="160" y="275" font-family="sans-serif" font-size="13" fill="#475569" text-anchor="middle">Port :3000</text>
  
  <!-- Server Box -->
  <rect x="300" y="140" width="200" height="180" rx="14" fill="#F0FDF4" stroke="#16A34A" stroke-width="2"/>
  <text x="400" y="180" font-family="sans-serif" font-size="28" text-anchor="middle">🚀</text>
  <text x="400" y="220" font-family="sans-serif" font-size="18" font-weight="bold" fill="#166534" text-anchor="middle">Express Server</text>
  <text x="400" y="250" font-family="sans-serif" font-size="13" fill="#475569" text-anchor="middle">Multer & REST API</text>
  <text x="400" y="275" font-family="sans-serif" font-size="13" fill="#475569" text-anchor="middle">Port :5000</text>
  
  <!-- Supabase Box -->
  <rect x="540" y="140" width="200" height="180" rx="14" fill="#ECFDF5" stroke="#059669" stroke-width="2"/>
  <text x="640" y="180" font-family="sans-serif" font-size="28" text-anchor="middle">⚡</text>
  <text x="640" y="220" font-family="sans-serif" font-size="18" font-weight="bold" fill="#065F46" text-anchor="middle">Supabase Cloud</text>
  <text x="640" y="250" font-family="sans-serif" font-size="13" fill="#475569" text-anchor="middle">PostgreSQL Database</text>
  <text x="640" y="275" font-family="sans-serif" font-size="13" fill="#475569" text-anchor="middle">Cloud Storage</text>

  <!-- Connection Lines -->
  <path d="M 260 230 L 300 230" stroke="#2563EB" stroke-width="3" marker-end="url(#arrow)"/>
  <path d="M 500 230 L 540 230" stroke="#16A34A" stroke-width="3"/>
  <text x="280" y="215" font-size="12" fill="#2563EB" text-anchor="middle">HTTP</text>
  <text x="520" y="215" font-size="12" fill="#16A34A" text-anchor="middle">SDK</text>
</svg>`;

const filesToSeed = [
  {
    name: 'Banner_Chien_Dich_Marketing_Q4.svg',
    content: bannerSvg,
    mimetype: 'image/svg+xml',
    category: 'image',
    folderType: 'department',
    department: 'Marketing',
    uploaderEmail: 'marketing@unifiles.corp',
    uploaderName: 'Phạm Marketing',
    uploaderRole: 'staff',
    size: 245000,
    snippet: 'Banner truyền thông số chiến dịch Q4 - Hình ảnh vector chất lượng cao.'
  },
  {
    name: 'Thiet_Ke_Giao_Dien_Dashboard.svg',
    content: dashboardSvg,
    mimetype: 'image/svg+xml',
    category: 'image',
    folderType: 'department',
    department: 'Kỹ Thuật',
    uploaderEmail: 'tech@unifiles.corp',
    uploaderName: 'Trần Kỹ Thuật',
    uploaderRole: 'staff',
    size: 185000,
    snippet: 'Bản thiết kế giao diện Dashboard quản lý giám sát dữ liệu thời gian thực.'
  },
  {
    name: 'So_Do_Kien_Truc_Client_Server.svg',
    content: architectureSvg,
    mimetype: 'image/svg+xml',
    category: 'image',
    folderType: 'public',
    department: 'Ban Giám Đốc',
    uploaderEmail: 'admin@unifiles.corp',
    uploaderName: 'Nguyễn Văn Quản Trị (CEO)',
    uploaderRole: 'admin',
    size: 195000,
    snippet: 'Sơ đồ luồng dữ liệu Client - Server - Supabase cho buổi bảo vệ đồ án.'
  },
  {
    name: 'Quy_Che_Bao_Mat_Doanh_Nghiep.pdf',
    content: '%PDF-1.4\n1 0 obj\n<< /Title (Quy che bao mat) >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF',
    mimetype: 'application/pdf',
    category: 'document',
    folderType: 'public',
    department: 'Ban Giám Đốc',
    uploaderEmail: 'admin@unifiles.corp',
    uploaderName: 'Nguyễn Văn Quản Trị (CEO)',
    uploaderRole: 'admin',
    size: 1420000,
    snippet: 'Quy chế bảo mật thông tin nội bộ: Phân quyền truy cập tài liệu công ty.'
  },
  {
    name: 'Bao_Cao_Tai_Chinh_Q3_2026.xlsx',
    content: 'Doanh thu Q3: 15.8 tỷ VNĐ. Lợi nhuận gộp: 4.2 tỷ VNĐ. Chi phí vận hành máy chủ: 0 VNĐ (Supabase Free).',
    mimetype: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    category: 'document',
    folderType: 'department',
    department: 'Kế Toán',
    uploaderEmail: 'ketoan@unifiles.corp',
    uploaderName: 'Lê Thị Kế Toán',
    uploaderRole: 'staff',
    size: 890000,
    snippet: 'Báo cáo tài chính doanh thu, dòng tiền hoạt động Quý 3/2026 phòng Kế Toán.'
  },
  {
    name: 'Source_Code_Supabase_Config.json',
    content: JSON.stringify({
      projectName: 'UniFiles Enterprise',
      supabaseUrl: 'https://ewikwopppdxsfzqtfhfr.supabase.co',
      database: 'PostgreSQL',
      authMethod: 'RBAC (Role Based Access Control)',
      roles: ['admin', 'staff'],
      departments: ['Ban Giám Đốc', 'Kỹ Thuật', 'Kế Toán', 'Marketing', 'Nhân Sự']
    }, null, 2),
    mimetype: 'application/json',
    category: 'code',
    folderType: 'department',
    department: 'Kỹ Thuật',
    uploaderEmail: 'tech@unifiles.corp',
    uploaderName: 'Trần Kỹ Thuật',
    uploaderRole: 'staff',
    size: 34000,
    snippet: 'Cấu hình kết nối cơ sở dữ liệu Supabase và thiết lập phân quyền người dùng.'
  },
  {
    name: 'Ghi_Chu_Cong_Viec_Ca_Nhan_Dev.txt',
    content: '1. Kiểm tra tính năng xem trước hình ảnh SVG/PNG trực tiếp.\n2. Cập nhật màn hình Đăng nhập (Login Page) với 1-click chọn vai trò.\n3. Chuẩn bị slide thuyết trình đồ án.',
    mimetype: 'text/plain',
    category: 'document',
    folderType: 'personal',
    department: 'Kỹ Thuật',
    uploaderEmail: 'tech@unifiles.corp',
    uploaderName: 'Trần Kỹ Thuật',
    uploaderRole: 'staff',
    size: 15000,
    snippet: 'Danh sách công việc cá nhân cần hoàn thành trong tuần này của bộ phận Dev.'
  }
];

const seededRecords = filesToSeed.map((f, index) => {
  const id = uuidv4();
  const diskFilename = `${id}_${f.name}`;
  const filePath = path.join(UPLOAD_DIR, diskFilename);

  fs.writeFileSync(filePath, f.content, 'utf8');

  return {
    id,
    name: f.name,
    diskFilename,
    mimetype: f.mimetype,
    category: f.category,
    folderType: f.folderType,
    department: f.department,
    uploaderEmail: f.uploaderEmail,
    uploaderName: f.uploaderName,
    uploaderRole: f.uploaderRole,
    snippet: f.snippet,
    size: f.size,
    tags: [f.department, f.folderType === 'personal' ? 'Cá nhân' : f.folderType === 'department' ? 'Phòng ban' : 'Công ty'],
    isFavorite: index === 0 || index === 2,
    shareToken: uuidv4().slice(0, 8),
    downloadCount: Math.floor(Math.random() * 8) + 1,
    createdAt: new Date(Date.now() - (index * 86400000)).toISOString(),
    updatedAt: new Date().toISOString()
  };
});

fs.writeFileSync(DB_FILE, JSON.stringify(seededRecords, null, 2), 'utf8');
console.log('✅ Đã tạo mới các file hình ảnh SVG và dữ liệu mẫu phong phú!');
