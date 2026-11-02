require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const PORT = process.env.PORT || 5000;
const STORAGE_LIMIT_BYTES = 5 * 1024 * 1024 * 1024; // 5 GB default

// Directories
const UPLOAD_DIR = path.join(__dirname, 'uploads');
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'files.json');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Supabase Client Setup
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://ewikwopppdxsfzqtfhfr.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_KEY || 'sb_publishable_8ZocQBISHcCdjLeQtqP1uw_0eykQoID';

let supabase = null;
let supabaseConnected = false;
let supabaseTableExists = false;

try {
  supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
  supabaseConnected = true;
  console.log(`📡 Đã kết nối Supabase Client: ${SUPABASE_URL}`);
  
  // Test if 'files' table is created
  supabase.from('files').select('id').limit(1).then(({ error }) => {
    if (!error) {
      supabaseTableExists = true;
      console.log('✅ Supabase: Bảng "files" đã sẵn sàng trên Cloud!');
    } else {
      console.log('ℹ️ Supabase: Bảng "files" chưa được tạo trên Cloud. Hệ thống sẽ sử dụng Local Database và sẵn sàng đồng bộ khi bảng được tạo.');
    }
  }).catch(() => {});
} catch (e) {
  console.warn('⚠️ Lỗi khởi tạo Supabase:', e.message);
}

// Helpers for file categories
function getFileCategory(filename, mimetype) {
  const ext = path.extname(filename).toLowerCase().replace('.', '');
  
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico'].includes(ext) || mimetype?.startsWith('image/')) {
    return 'image';
  }
  if (['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv', 'rtf', 'odt'].includes(ext) || 
      mimetype?.includes('pdf') || mimetype?.includes('document') || mimetype?.includes('sheet')) {
    return 'document';
  }
  if (['mp4', 'webm', 'mkv', 'avi', 'mov', 'wmv'].includes(ext) || mimetype?.startsWith('video/')) {
    return 'video';
  }
  if (['mp3', 'wav', 'ogg', 'flac', 'aac', 'm4a'].includes(ext) || mimetype?.startsWith('audio/')) {
    return 'audio';
  }
  if (['zip', 'rar', '7z', 'tar', 'gz', 'bz2'].includes(ext) || mimetype?.includes('zip') || mimetype?.includes('compressed')) {
    return 'archive';
  }
  if (['js', 'jsx', 'ts', 'tsx', 'html', 'css', 'json', 'py', 'java', 'c', 'cpp', 'cs', 'php', 'sql', 'sh', 'md'].includes(ext)) {
    return 'code';
  }
  return 'other';
}

// Database helper functions
function readDb() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Error reading DB:', err);
  }
  return [];
}

function writeDb(data) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('Error writing DB:', err);
  }
}

// Pre-configured Company Accounts with Password Protection
const COMPANY_USERS = [
  {
    email: 'admin@unifiles.corp',
    name: 'Nguyễn Văn Quản Trị (CEO/Admin)',
    role: 'admin',
    department: 'Ban Giám Đốc',
    avatar: '👑',
    password: 'admin123'
  },
  {
    email: 'tech@unifiles.corp',
    name: 'Trần Kỹ Thuật (Senior Dev)',
    role: 'staff',
    department: 'Kỹ Thuật',
    avatar: '💻',
    password: 'tech123'
  },
  {
    email: 'ketoan@unifiles.corp',
    name: 'Lê Thị Kế Toán (Finance)',
    role: 'staff',
    department: 'Kế Toán',
    avatar: '📊',
    password: 'ketoan123'
  },
  {
    email: 'marketing@unifiles.corp',
    name: 'Phạm Marketing (Lead Growth)',
    role: 'staff',
    department: 'Marketing',
    avatar: '🚀',
    password: 'marketing123'
  },
  {
    email: 'hr@unifiles.corp',
    name: 'Hoàng Nhân Sự (HR Manager)',
    role: 'staff',
    department: 'Nhân Sự',
    avatar: '👥',
    password: 'hr123'
  }
];

// Seed demo company files with partitioned folders
function seedDemoFiles() {
  const currentDb = readDb();
  if (currentDb.length > 0) return;

  const sampleFiles = [
    {
      name: 'Quy_Che_Lam_Viec_Cong_Ty_2026.pdf',
      content: '%PDF-1.4\n% UniFiles Company Handbook 2026\n1 0 obj\n<< /Title (Quy Che Lam Viec) >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF',
      mimetype: 'application/pdf',
      category: 'document',
      folderType: 'public',
      department: 'Ban Giám Đốc',
      uploaderEmail: 'admin@unifiles.corp',
      uploaderName: 'Nguyễn Văn Quản Trị (CEO)',
      uploaderRole: 'admin',
      snippet: 'Quy chế làm việc nội bộ doanh nghiệp: Giờ làm việc 8h30-17h30, quy chuẩn bảo mật tài liệu tập trung.',
      tags: ['Toàn công ty', 'Nội quy', '2026']
    },
    {
      name: 'Bao_Cao_Tai_Chinh_Q3_2026.xlsx',
      content: 'Doanh thu Q3: 15.8 tỷ VNĐ. Lợi nhuận gộp: 4.2 tỷ VNĐ. Tỷ suất lợi nhuận đạt 26.5%.',
      mimetype: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      category: 'document',
      folderType: 'department',
      department: 'Kế Toán',
      uploaderEmail: 'ketoan@unifiles.corp',
      uploaderName: 'Lê Thị Kế Toán',
      uploaderRole: 'staff',
      snippet: 'Báo cáo doanh thu và chi phí hoạt động Quý 3/2026 các phòng ban.',
      tags: ['Kế toán', 'Tài chính', 'Bảo mật']
    },
    {
      name: 'Kien_Truc_He_Thong_Microservices.json',
      content: JSON.stringify({
        appName: 'UniFiles Enterprise Core',
        architecture: 'Microservices',
        database: 'Supabase PostgreSQL',
        departments: ['Kỹ Thuật', 'Kế Toán', 'Marketing', 'Nhân Sự'],
        apiEndpoints: 18,
        storageQuotaGB: 5
      }, null, 2),
      mimetype: 'application/json',
      category: 'code',
      folderType: 'department',
      department: 'Kỹ Thuật',
      uploaderEmail: 'tech@unifiles.corp',
      uploaderName: 'Trần Kỹ Thuật',
      uploaderRole: 'staff',
      snippet: 'Kiến trúc hệ thống máy chủ, tích hợp Supabase database và phân quyền RBAC.',
      tags: ['Kỹ thuật', 'Backend', 'Config']
    },
    {
      name: 'Banner_Chien_Dich_Marketing_Q4.png',
      // 1x1 transparent PNG as placeholder sample
      content: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'),
      mimetype: 'image/png',
      category: 'image',
      folderType: 'department',
      department: 'Marketing',
      uploaderEmail: 'marketing@unifiles.corp',
      uploaderName: 'Phạm Marketing',
      uploaderRole: 'staff',
      snippet: 'Thiết kế banner sự kiện truyền thông sản phẩm mới cuối năm.',
      tags: ['Marketing', 'Design', 'Banner']
    },
    {
      name: 'Ghi_Chu_Cong_Tac_Ca_Nhan_Dev.txt',
      content: '1. Tích hợp Supabase Database vào UniFiles Loader.\n2. Cấu hình phân quyền Admin & Nhân viên theo phòng ban.\n3. Kiểm thử tính năng xem trước trực tiếp.',
      mimetype: 'text/plain',
      category: 'document',
      folderType: 'personal',
      department: 'Kỹ Thuật',
      uploaderEmail: 'tech@unifiles.corp',
      uploaderName: 'Trần Kỹ Thuật',
      uploaderRole: 'staff',
      snippet: 'Danh sách công việc cá nhân cần hoàn thành trong tuần này của bộ phận Dev.',
      tags: ['Cá nhân', 'Todo']
    }
  ];

  const seeded = sampleFiles.map((f, index) => {
    const id = uuidv4();
    const diskFilename = `${id}_${f.name}`;
    const filePath = path.join(UPLOAD_DIR, diskFilename);

    if (Buffer.isBuffer(f.content)) {
      fs.writeFileSync(filePath, f.content);
    } else {
      fs.writeFileSync(filePath, f.content, 'utf8');
    }

    const stat = fs.statSync(filePath);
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
      snippet: f.snippet || '',
      size: stat.size + (index === 0 ? 1240000 : index === 1 ? 840000 : index === 2 ? 45000 : index === 3 ? 2300000 : 12000),
      tags: f.tags,
      isFavorite: index === 0 || index === 2,
      shareToken: uuidv4().slice(0, 8),
      downloadCount: Math.floor(Math.random() * 8) + 1,
      createdAt: new Date(Date.now() - (index * 86400000 * 2)).toISOString(),
      updatedAt: new Date().toISOString()
    };
  });

  writeDb(seeded);
  console.log('✅ Đã tạo dữ liệu mẫu cho công ty với phân quyền phòng ban.');
}

seedDemoFiles();

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    let originalName = file.originalname;
    try {
      originalName = Buffer.from(file.originalname, 'latin1').toString('utf8');
    } catch (e) {
      originalName = file.originalname;
    }
    const safeId = uuidv4();
    const cleanExt = path.extname(originalName);
    const base = path.basename(originalName, cleanExt).replace(/[^a-zA-Z0-9_\-\u00C0-\u1EF9]/g, '_');
    cb(null, `${safeId}_${base}${cleanExt}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 1024 * 1024 * 1024 } // 1GB max per file
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Endpoint: GET /api/auth/users - List available demo company users (without exposing passwords)
app.get('/api/auth/users', (req, res) => {
  const safeUsers = COMPANY_USERS.map(({ password, ...user }) => user);
  res.json({
    users: safeUsers,
    departments: ['Ban Giám Đốc', 'Kỹ Thuật', 'Kế Toán', 'Marketing', 'Nhân Sự']
  });
});

// Endpoint: POST /api/auth/login - Authenticate with email & password
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ email và mật khẩu' });
  }

  const input = email.trim().toLowerCase();
  const foundUser = COMPANY_USERS.find(
    (u) =>
      u.email.toLowerCase() === input ||
      u.email.toLowerCase().split('@')[0] === input
  );

  if (!foundUser) {
    return res.status(401).json({ success: false, message: 'Tài khoản không tồn tại trong hệ thống' });
  }

  // Support user's specific password or standard default '123456'
  const isValidPassword = password === foundUser.password || password === '123456';
  if (!isValidPassword) {
    return res.status(401).json({ success: false, message: 'Mật khẩu không chính xác. Vui lòng thử lại!' });
  }

  const { password: _, ...userSafe } = foundUser;
  res.json({
    success: true,
    user: userSafe,
    message: `Đăng nhập thành công với vai trò ${foundUser.name}`
  });
});

// Endpoint: POST /api/auth/verify-password - Verify password before switching user
app.post('/api/auth/verify-password', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Vui lòng cung cấp email và mật khẩu' });
  }

  const foundUser = COMPANY_USERS.find(
    (u) => u.email.toLowerCase() === email.trim().toLowerCase()
  );

  if (!foundUser) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản' });
  }

  const isValid = password === foundUser.password || password === '123456';
  if (!isValid) {
    return res.status(401).json({ success: false, message: 'Mật khẩu không chính xác' });
  }

  const { password: _, ...userSafe } = foundUser;
  res.json({ success: true, user: userSafe });
});

// Endpoint: GET /api/supabase/status - Supabase cloud connection status
app.get('/api/supabase/status', async (req, res) => {
  let tableReady = supabaseTableExists;
  if (supabase && !tableReady) {
    try {
      const { error } = await supabase.from('files').select('id').limit(1);
      if (!error) tableReady = true;
    } catch (e) {}
  }

  res.json({
    connected: supabaseConnected,
    url: SUPABASE_URL,
    tableReady,
    projectRef: 'ewikwopppdxsfzqtfhfr',
    message: tableReady
      ? 'Đã kết nối trực tiếp với Supabase Database'
      : 'Đã cấu hình Supabase Cloud (chạy song song Local Storage)'
  });
});

// Endpoint: GET /api/stats - Storage & Category Statistics based on user permissions
app.get('/api/stats', (req, res) => {
  const userEmail = req.headers['x-user-email'];
  const userRole = req.headers['x-user-role'] || 'staff';
  const userDept = req.headers['x-user-department'] || 'Kỹ Thuật';

  let files = readDb();

  // Filter accessible files for the user
  if (userRole !== 'admin') {
    files = files.filter(f => 
      f.uploaderEmail === userEmail || 
      f.department === userDept || 
      f.folderType === 'public'
    );
  }

  const totalFiles = files.length;
  const usedBytes = files.reduce((acc, f) => acc + (f.size || 0), 0);
  const usedPercentage = Math.min(100, Number(((usedBytes / STORAGE_LIMIT_BYTES) * 100).toFixed(2)));

  const categories = {
    all: totalFiles,
    document: 0,
    image: 0,
    video: 0,
    audio: 0,
    archive: 0,
    code: 0,
    other: 0
  };

  const folderCounts = {
    personal: 0,
    department: 0,
    public: 0
  };

  files.forEach(f => {
    const cat = f.category || 'other';
    if (categories[cat] !== undefined) {
      categories[cat]++;
    } else {
      categories.other++;
    }

    if (f.folderType === 'personal') folderCounts.personal++;
    else if (f.folderType === 'department') folderCounts.department++;
    else if (f.folderType === 'public') folderCounts.public++;
  });

  res.json({
    totalFiles,
    usedBytes,
    totalLimitBytes: STORAGE_LIMIT_BYTES,
    usedPercentage,
    isWarning: usedPercentage >= 80,
    categories,
    folderCounts
  });
});

// Endpoint: GET /api/files - Get files filtered by Role, Folder Type, Department, Category, Search
app.get('/api/files', (req, res) => {
  const userEmail = req.headers['x-user-email'] || req.query.userEmail;
  const userRole = req.headers['x-user-role'] || req.query.userRole || 'staff';
  const userDept = req.headers['x-user-department'] || req.query.userDept || 'Kỹ Thuật';

  const {
    folderType = 'all', // 'all', 'personal', 'department', 'public'
    targetDepartment,
    category,
    search,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    favorite
  } = req.query;

  let files = readDb();

  // 1. Role-based access control (RBAC)
  if (userRole !== 'admin') {
    // Non-admin can only see:
    // - Their own personal files
    // - Files from their own department
    // - Public company files
    files = files.filter(f => 
      f.uploaderEmail === userEmail || 
      f.department === userDept || 
      f.folderType === 'public'
    );
  }

  // 2. Filter by Folder Type (Cá nhân / Phòng ban / Toàn công ty)
  if (folderType === 'personal') {
    files = files.filter(f => f.folderType === 'personal' && (userRole === 'admin' || f.uploaderEmail === userEmail));
  } else if (folderType === 'department') {
    if (targetDepartment) {
      files = files.filter(f => f.folderType === 'department' && f.department === targetDepartment);
    } else {
      files = files.filter(f => f.folderType === 'department');
    }
  } else if (folderType === 'public') {
    files = files.filter(f => f.folderType === 'public');
  }

  // 3. Filter category
  if (category && category !== 'all') {
    files = files.filter(f => f.category === category);
  }

  // 4. Filter favorites
  if (favorite === 'true') {
    files = files.filter(f => f.isFavorite);
  }

  // 5. Filter search
  if (search) {
    const q = search.toLowerCase().trim();
    files = files.filter(f => 
      f.name.toLowerCase().includes(q) || 
      (f.snippet && f.snippet.toLowerCase().includes(q)) ||
      (f.uploaderName && f.uploaderName.toLowerCase().includes(q)) ||
      (f.department && f.department.toLowerCase().includes(q)) ||
      (f.tags && f.tags.some(t => t.toLowerCase().includes(q)))
    );
  }

  // 6. Sort
  files.sort((a, b) => {
    let valA = a[sortBy];
    let valB = b[sortBy];

    if (sortBy === 'name') {
      valA = (valA || '').toLowerCase();
      valB = (valB || '').toLowerCase();
      return sortOrder === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }
    if (sortBy === 'size') {
      return sortOrder === 'asc' ? (valA || 0) - (valB || 0) : (valB || 0) - (valA || 0);
    }
    if (sortBy === 'createdAt') {
      const timeA = new Date(valA || 0).getTime();
      const timeB = new Date(valB || 0).getTime();
      return sortOrder === 'asc' ? timeA - timeB : timeB - timeA;
    }
    return 0;
  });

  res.json(files);
});

// Endpoint: POST /api/upload - Upload files with folder selection & user metadata
app.post('/api/upload', upload.array('files'), async (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: 'Không có file nào được tải lên' });
  }

  const {
    folderType = 'personal', // 'personal' | 'department' | 'public'
    department = 'Kỹ Thuật',
    uploaderEmail = 'tech@unifiles.corp',
    uploaderName = 'Nhân viên',
    uploaderRole = 'staff'
  } = req.body;

  const currentDb = readDb();
  const newFiles = [];

  for (const file of req.files) {
    let originalName = file.originalname;
    try {
      originalName = Buffer.from(file.originalname, 'latin1').toString('utf8');
    } catch (e) {
      originalName = file.originalname;
    }

    const id = uuidv4();
    const category = getFileCategory(originalName, file.mimetype);

    // Extract quick text snippet if text/code/json
    let snippet = '';
    const filePath = path.join(UPLOAD_DIR, file.filename);
    try {
      if (['code', 'document'].includes(category) && file.size < 500000) {
        const textSample = fs.readFileSync(filePath, 'utf8');
        snippet = textSample.slice(0, 160).replace(/\r?\n/g, ' ');
      }
    } catch (e) {}

    const fileRecord = {
      id,
      name: originalName,
      diskFilename: file.filename,
      mimetype: file.mimetype,
      category,
      folderType,
      department,
      uploaderEmail,
      uploaderName,
      uploaderRole,
      snippet,
      size: file.size,
      tags: [department, folderType === 'personal' ? 'Cá nhân' : folderType === 'department' ? 'Phòng ban' : 'Công ty'],
      isFavorite: false,
      shareToken: uuidv4().slice(0, 8),
      downloadCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    currentDb.unshift(fileRecord);
    newFiles.push(fileRecord);

    // Try sync to Supabase if table exists
    if (supabase && supabaseTableExists) {
      supabase.from('files').insert([{
        id: fileRecord.id,
        name: fileRecord.name,
        disk_filename: fileRecord.diskFilename,
        mimetype: fileRecord.mimetype,
        category: fileRecord.category,
        size: fileRecord.size,
        folder_type: fileRecord.folderType,
        department: fileRecord.department,
        uploader_email: fileRecord.uploaderEmail,
        uploader_name: fileRecord.uploaderName,
        uploader_role: fileRecord.uploaderRole,
        tags: fileRecord.tags,
        share_token: fileRecord.shareToken
      }]).then(() => {}).catch(() => {});
    }
  }

  writeDb(currentDb);
  res.status(201).json({
    message: `Đã tải lên thành công ${newFiles.length} file vào ${folderType === 'personal' ? 'Thư mục cá nhân' : folderType === 'department' ? `Phòng ${department}` : 'Tài liệu toàn công ty'}`,
    files: newFiles
  });
});

// Endpoint: GET /api/files/:id/download - Download file
app.get('/api/files/:id/download', (req, res) => {
  const files = readDb();
  const file = files.find(f => f.id === req.params.id);

  if (!file) {
    return res.status(404).json({ error: 'Không tìm thấy file' });
  }

  const filePath = path.join(UPLOAD_DIR, file.diskFilename);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'File vật lý không tồn tại trên ổ đĩa' });
  }

  file.downloadCount = (file.downloadCount || 0) + 1;
  writeDb(files);

  res.download(filePath, file.name);
});

// Helper to get exact Content-Type
function resolveMimeType(filename, currentMime) {
  const ext = path.extname(filename).toLowerCase().replace('.', '');
  if (ext === 'svg') return 'image/svg+xml';
  if (['png'].includes(ext)) return 'image/png';
  if (['jpg', 'jpeg'].includes(ext)) return 'image/jpeg';
  if (['webp'].includes(ext)) return 'image/webp';
  if (['gif'].includes(ext)) return 'image/gif';
  if (['pdf'].includes(ext)) return 'application/pdf';
  if (['json'].includes(ext)) return 'application/json; charset=utf-8';
  if (['txt', 'md', 'js', 'jsx', 'ts', 'tsx', 'py'].includes(ext)) return 'text/plain; charset=utf-8';
  if (['mp4', 'webm'].includes(ext)) return `video/${ext}`;
  if (['mp3'].includes(ext)) return 'audio/mpeg';
  return currentMime || 'application/octet-stream';
}

// Endpoint: GET /api/files/:id/preview - Inline preview
app.get('/api/files/:id/preview', (req, res) => {
  const files = readDb();
  const file = files.find(f => f.id === req.params.id);

  if (!file) {
    return res.status(404).json({ error: 'Không tìm thấy file' });
  }

  const filePath = path.join(UPLOAD_DIR, file.diskFilename);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'File vật lý không tồn tại' });
  }

  const contentType = resolveMimeType(file.name, file.mimetype);
  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(file.name)}"`);
  fs.createReadStream(filePath).pipe(res);
});

// Endpoint: PATCH /api/files/:id - Rename or update file properties
app.patch('/api/files/:id', (req, res) => {
  const files = readDb();
  const index = files.findIndex(f => f.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: 'Không tìm thấy file' });
  }

  const { name, isFavorite, tags, folderType, department } = req.body;

  if (name !== undefined && name.trim()) files[index].name = name.trim();
  if (isFavorite !== undefined) files[index].isFavorite = Boolean(isFavorite);
  if (tags !== undefined && Array.isArray(tags)) files[index].tags = tags;
  if (folderType !== undefined) files[index].folderType = folderType;
  if (department !== undefined) files[index].department = department;

  files[index].updatedAt = new Date().toISOString();
  writeDb(files);

  res.json({ message: 'Cập nhật thành công', file: files[index] });
});

// Endpoint: DELETE /api/files/:id - Delete file
app.delete('/api/files/:id', (req, res) => {
  const files = readDb();
  const index = files.findIndex(f => f.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: 'Không tìm thấy file' });
  }

  const [removedFile] = files.splice(index, 1);
  const filePath = path.join(UPLOAD_DIR, removedFile.diskFilename);

  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch (e) {
      console.warn('Could not delete physical file:', e);
    }
  }

  writeDb(files);
  res.json({ message: `Đã xóa file "${removedFile.name}" thành công` });
});

app.listen(PORT, () => {
  console.log(`===============================================`);
  console.log(`🚀 UniFiles Enterprise Server đang chạy tại: http://localhost:${PORT}`);
  console.log(`📡 Supabase Project: ${SUPABASE_URL}`);
  console.log(`📁 Thư mục lưu trữ: ${UPLOAD_DIR}`);
  console.log(`===============================================`);
});
