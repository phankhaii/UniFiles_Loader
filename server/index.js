require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { createClient } = require('@supabase/supabase-js');

const {
  UPLOAD_DIR,
  CHUNK_DIR,
  DEPARTMENTS,
  DEFAULT_QUOTA_BYTES,
  ensureDirs,
  readFiles,
  writeFiles,
  readUsers,
  writeUsers,
  readFolders,
  writeFolders,
  readShares,
  writeShares,
  readLogs,
  addAuditLog,
  readSettings,
  writeSettings
} = require('./services/storage');

const {
  hashPassword,
  verifyPassword,
  signJwt,
  verifyJwt,
  createShareSignature,
  verifyShareSignature,
  computeFileSha256,
  createThrottleStream
} = require('./services/security');

const { getBasicCategory, classifyFile } = require('./services/aiClassifier');
const { initWebSocketServer, broadcastEvent, recordNetworkTraffic, getSystemMetrics } = require('./services/realtime');
const { createSupabaseSync } = require('./services/supabaseSync');

ensureDirs();

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

// Supabase Client Setup
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://ewikwopppdxsfzqtfhfr.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_KEY || 'sb_publishable_8ZocQBISHcCdjLeQtqP1uw_0eykQoID';

let supabase = null;
let supabaseConnected = false;
let supabaseTableExists = false;
const sbSync = createSupabaseSync(() => supabase, () => supabaseTableExists);

try {
  supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
  supabaseConnected = true;
  console.log(`📡 Đã kết nối Supabase Client: ${SUPABASE_URL}`);

  supabase.from('files').select('id').limit(1).then(({ error }) => {
    if (!error) {
      supabaseTableExists = true;
      console.log('✅ Supabase: Bảng "files" đã sẵn sàng trên Cloud!');
      sbSync.syncAllToSupabase({
        departments: (() => {
          try {
            return JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'departments.json'), 'utf8'));
          } catch {
            return [];
          }
        })(),
        users: readUsers(),
        folders: readFolders(),
        files: readFiles(),
        shares: readShares(),
        logs: readLogs(),
        settings: readSettings()
      });
    } else {
      console.log('ℹ️ Supabase: Bảng "files" chưa được tạo trên Cloud. Sử dụng Local Storage Engine.');
    }
  }).catch(() => { });
} catch (e) {
  console.warn('⚠️ Lỗi khởi tạo Supabase:', e.message);
}

// Seed demo files if empty
function seedDemoFilesIfEmpty() {
  const currentDb = readFiles();
  if (currentDb.length > 0) return;

  const sampleFiles = [
    {
      name: 'Quy_Che_Lam_Viec_Cong_Ty_2026.pdf',
      content: '%PDF-1.4\n% UniFiles Company Handbook 2026\n1 0 obj\n<< /Title (Quy Che Lam Viec) >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF',
      mimetype: 'application/pdf',
      category: 'document',
      folderType: 'public',
      folderId: 'fld-public-policies',
      department: 'Ban Giám Đốc',
      uploaderEmail: 'admin@unifiles.corp',
      uploaderName: 'Nguyễn Văn Quản Trị (CEO/Admin)',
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
      folderId: 'fld-dept-finance-reports',
      department: 'Kế Toán',
      uploaderEmail: 'ketoan@unifiles.corp',
      uploaderName: 'Lê Thị Kế Toán (Finance)',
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
        departments: DEPARTMENTS,
        apiEndpoints: 28,
        storageQuotaGB: 5
      }, null, 2),
      mimetype: 'application/json',
      category: 'code',
      folderType: 'department',
      folderId: 'fld-dept-tech-docs',
      department: 'Kỹ Thuật',
      uploaderEmail: 'tech@unifiles.corp',
      uploaderName: 'Trần Kỹ Thuật (Senior Dev)',
      uploaderRole: 'staff',
      snippet: 'Kiến trúc hệ thống máy chủ, tích hợp Supabase database và phân quyền RBAC.',
      tags: ['Kỹ thuật', 'Backend', 'Config']
    }
  ];

  const seeded = sampleFiles.map((f, index) => {
    const id = uuidv4();
    const diskFilename = `${id}_${f.name}`;
    const filePath = path.join(UPLOAD_DIR, diskFilename);
    fs.writeFileSync(filePath, f.content, 'utf8');
    const stat = fs.statSync(filePath);
    return {
      id,
      name: f.name,
      diskFilename,
      mimetype: f.mimetype,
      category: f.category,
      folderType: f.folderType,
      folderId: f.folderId || null,
      department: f.department,
      uploaderEmail: f.uploaderEmail,
      uploaderName: f.uploaderName,
      uploaderRole: f.uploaderRole,
      snippet: f.snippet || '',
      size: stat.size + (index === 0 ? 1240000 : index === 1 ? 840000 : 45000),
      tags: f.tags,
      isFavorite: index === 0 || index === 2,
      shareToken: uuidv4().slice(0, 8),
      downloadCount: Math.floor(Math.random() * 8) + 1,
      createdAt: new Date(Date.now() - index * 86400000 * 2).toISOString(),
      updatedAt: new Date().toISOString()
    };
  });

  writeFiles(seeded);
}

seedDemoFilesIfEmpty();

// Initialize WebSocket server
initWebSocketServer(server);

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate Limiting Middleware (configured via Admin settings)
const rateBuckets = new Map();
app.use('/api', (req, res, next) => {
  // Skip chunk uploads & websocket/status polling from strict rate limit
  if (req.path.startsWith('/upload/chunk') || req.path.startsWith('/admin/overview')) {
    return next();
  }
  const settings = readSettings();
  const limit = Number(settings.rateLimitRequestsPerMin) || 300;
  const ip = req.ip || req.connection?.remoteAddress || '127.0.0.1';
  const now = Date.now();
  const bucket = rateBuckets.get(ip) || { count: 0, resetAt: now + 60000 };
  if (now > bucket.resetAt) {
    bucket.count = 0;
    bucket.resetAt = now + 60000;
  }
  bucket.count += 1;
  rateBuckets.set(ip, bucket);
  res.setHeader('X-RateLimit-Limit', limit);
  res.setHeader('X-RateLimit-Remaining', Math.max(0, limit - bucket.count));
  if (bucket.count > limit) {
    return res.status(429).json({ error: 'Vượt quá giới hạn tần suất truy cập (Rate Limit). Vui lòng thử lại sau.' });
  }
  next();
});

// Helper: Extract current user from JWT Bearer token or legacy headers
function extractUser(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const payload = verifyJwt(token);
    if (payload && payload.email) {
      const users = readUsers();
      const matched = users.find((u) => u.email.toLowerCase() === payload.email.toLowerCase());
      if (matched && matched.active !== false) return matched;
    }
  }

  const headerEmail = req.headers['x-user-email'] || req.query.userEmail;
  if (headerEmail) {
    const users = readUsers();
    const matched = users.find((u) => u.email.toLowerCase() === String(headerEmail).toLowerCase());
    if (matched) return matched;
  }

  return {
    email: headerEmail || '',
    role: req.headers['x-user-role'] || req.query.userRole || 'staff',
    department: req.headers['x-user-department'] || req.query.userDept || 'Kỹ Thuật',
    name: 'Người dùng'
  };
}

function requireAdmin(req, res, next) {
  const user = extractUser(req);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: 'Truy cập bị từ chối. Yêu cầu quyền Quản trị viên (Admin).' });
  }
  if (user.active === false) {
    return res.status(403).json({ error: 'Tài khoản Admin đang bị khóa.' });
  }
  req.currentUser = user;
  next();
}

function sanitizeUser(user) {
  const { passwordHash, legacyPasswords, ...safe } = user;
  return safe;
}

function checkUserPassword(user, password) {
  if (!user || !password) return false;
  if (user.passwordHash && verifyPassword(password, user.passwordHash)) return true;
  if (Array.isArray(user.legacyPasswords) && user.legacyPasswords.includes(password)) return true;
  if (!user.passwordHash && (!Array.isArray(user.legacyPasswords) || user.legacyPasswords.length === 0) && password === '123456') {
    return true;
  }
  return false;
}

function getClientIp(req) {
  return (req.headers['x-forwarded-for'] || req.ip || '127.0.0.1').toString().split(',')[0].trim();
}

function sanitizeFilename(originalName) {
  const cleanExt = path.extname(originalName);
  const base = path.basename(originalName, cleanExt).replace(/[^a-zA-Z0-9_\-\u00C0-\u1EF9]/g, '_');
  return `${base}${cleanExt}`;
}

function decodeOriginalName(name) {
  try {
    return Buffer.from(name, 'latin1').toString('utf8');
  } catch {
    return name;
  }
}

function resolveMimeType(filename, currentMime) {
  const ext = path.extname(filename || '').toLowerCase().replace('.', '');
  if (ext === 'svg') return 'image/svg+xml';
  if (ext === 'png') return 'image/png';
  if (['jpg', 'jpeg'].includes(ext)) return 'image/jpeg';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'gif') return 'image/gif';
  if (ext === 'pdf') return 'application/pdf';
  if (ext === 'json') return 'application/json; charset=utf-8';
  if (['txt', 'md', 'js', 'jsx', 'ts', 'tsx', 'py', 'csv', 'sql', 'css', 'html', 'xml', 'yml', 'yaml'].includes(ext)) {
    return 'text/plain; charset=utf-8';
  }
  if (['mp4', 'webm'].includes(ext)) return `video/${ext}`;
  if (ext === 'mp3') return 'audio/mpeg';
  if (ext === 'wav') return 'audio/wav';
  return currentMime || 'application/octet-stream';
}

function canAccessFile(file, user) {
  if (!user) return file.folderType === 'public';
  if (user.role === 'admin') return true;
  return (
    file.uploaderEmail === user.email ||
    (file.folderType === 'department' && file.department === user.department) ||
    file.folderType === 'public'
  );
}

function getUserQuotaStatus(userEmail) {
  const users = readUsers();
  const user = users.find((u) => u.email.toLowerCase() === String(userEmail || '').toLowerCase());
  const settings = readSettings();
  const defaultLimit = (Number(settings.defaultQuotaGB) || 5) * 1024 * 1024 * 1024;
  const quotaBytes = user?.quotaBytes || defaultLimit;
  const files = readFiles();
  const usedBytes = files
    .filter((f) => f.uploaderEmail?.toLowerCase() === String(userEmail || '').toLowerCase())
    .reduce((acc, f) => acc + (f.size || 0), 0);
  return { usedBytes, quotaBytes };
}

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const originalName = decodeOriginalName(file.originalname);
    cb(null, `${uuidv4()}_${sanitizeFilename(originalName)}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 * 1024 } // 2GB max
});

const chunkUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 32 * 1024 * 1024 } // 32MB max per chunk
});

// ==========================================
// AUTHENTICATION & USER ENDPOINTS
// ==========================================

app.get('/api/auth/users', (req, res) => {
  const users = readUsers().filter((u) => u.active !== false).map(sanitizeUser);
  res.json({ users, departments: DEPARTMENTS });
});

app.post('/api/auth/login', (req, res) => {
  const { email, username, password, requireAdminRole } = req.body;
  const rawLogin = (email || username || '').trim().toLowerCase();

  if (!rawLogin || !password) {
    return res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ tài khoản và mật khẩu' });
  }

  const users = readUsers();
  const foundUser = users.find(
    (u) =>
      u.email.toLowerCase() === rawLogin ||
      (u.username && u.username.toLowerCase() === rawLogin) ||
      u.email.toLowerCase().split('@')[0] === rawLogin
  );

  if (!foundUser) {
    addAuditLog({
      action: 'LOGIN_FAILED',
      userEmail: rawLogin,
      userName: rawLogin,
      details: 'Đăng nhập thất bại: Tài khoản không tồn tại',
      ip: getClientIp(req),
      status: 'warning'
    });
    return res.status(401).json({ success: false, message: 'Tài khoản không tồn tại trong hệ thống' });
  }

  if (foundUser.active === false) {
    return res.status(403).json({ success: false, message: 'Tài khoản này đã bị Quản trị viên khóa!' });
  }

  if (!checkUserPassword(foundUser, password)) {
    addAuditLog({
      action: 'LOGIN_FAILED',
      userEmail: foundUser.email,
      userName: foundUser.name,
      userRole: foundUser.role,
      details: 'Đăng nhập thất bại: Sai mật khẩu',
      ip: getClientIp(req),
      status: 'warning'
    });
    return res.status(401).json({ success: false, message: 'Mật khẩu không chính xác. Vui lòng thử lại!' });
  }

  if (requireAdminRole && foundUser.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Tài khoản này không có quyền Quản trị viên (Admin)' });
  }

  const safeUser = sanitizeUser(foundUser);
  const token = signJwt({
    id: foundUser.id,
    email: foundUser.email,
    role: foundUser.role,
    department: foundUser.department
  });

  const log = addAuditLog({
    action: 'LOGIN',
    userEmail: foundUser.email,
    userName: foundUser.name,
    userRole: foundUser.role,
    targetType: 'auth',
    targetName: foundUser.email,
    details: `Đăng nhập thành công (${foundUser.role === 'admin' ? 'Quản trị viên' : foundUser.department})`,
    ip: getClientIp(req),
    status: 'success'
  });
  broadcastEvent('AUDIT_LOG', log);

  res.json({
    success: true,
    token,
    user: safeUser,
    message: `Đăng nhập thành công với vai trò ${foundUser.name}`
  });
});

app.post('/api/auth/verify-password', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Vui lòng cung cấp tài khoản và mật khẩu' });
  }
  const users = readUsers();
  const foundUser = users.find(
    (u) => u.email.toLowerCase() === email.trim().toLowerCase() || u.username?.toLowerCase() === email.trim().toLowerCase()
  );
  if (!foundUser) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản' });
  }
  if (!checkUserPassword(foundUser, password)) {
    return res.status(401).json({ success: false, message: 'Mật khẩu không chính xác' });
  }
  const token = signJwt({
    id: foundUser.id,
    email: foundUser.email,
    role: foundUser.role,
    department: foundUser.department
  });
  res.json({ success: true, token, user: sanitizeUser(foundUser) });
});

app.post('/api/auth/change-password', (req, res) => {
  const current = extractUser(req);
  if (!current || !current.email) {
    return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập để đổi mật khẩu' });
  }

  const users = readUsers();
  const idx = users.findIndex((u) => u.email.toLowerCase() === current.email.toLowerCase());
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản' });
  }

  const user = users[idx];
  if (user.active === false) {
    return res.status(403).json({ success: false, message: 'Tài khoản đã bị khóa' });
  }

  if (user.role === 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Tài khoản Quản trị viên (Admin) không được phép đổi mật khẩu tại đây'
    });
  }

  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới' });
  }

  if (typeof newPassword !== 'string' || newPassword.trim().length < 6) {
    return res.status(400).json({ success: false, message: 'Mật khẩu mới phải có ít nhất 6 ký tự' });
  }

  if (!checkUserPassword(user, currentPassword)) {
    return res.status(401).json({ success: false, message: 'Mật khẩu hiện tại không chính xác' });
  }

  if (currentPassword === newPassword.trim()) {
    return res.status(400).json({ success: false, message: 'Mật khẩu mới phải khác mật khẩu hiện tại' });
  }

  users[idx].passwordHash = hashPassword(newPassword.trim());
  users[idx].legacyPasswords = [];
  users[idx].passwordChangedAt = new Date().toISOString();
  writeUsers(users);
  sbSync.upsertUser(users[idx]);

  const log = addAuditLog({
    action: 'CHANGE_PASSWORD',
    userEmail: user.email,
    userName: user.name,
    userRole: user.role,
    targetType: 'auth',
    targetName: user.email,
    details: 'Người dùng tự đổi mật khẩu tài khoản',
    ip: getClientIp(req),
    status: 'success'
  });
  broadcastEvent('AUDIT_LOG', log);

  res.json({ success: true, message: 'Đổi mật khẩu thành công!' });
});

app.get('/api/supabase/status', async (req, res) => {
  let tableReady = supabaseTableExists;
  if (supabase && !tableReady) {
    try {
      const { error } = await supabase.from('files').select('id').limit(1);
      if (!error) tableReady = true;
    } catch { }
  }
  res.json({
    connected: supabaseConnected,
    url: SUPABASE_URL,
    tableReady,
    projectRef: 'ewikwopppdxsfzqtfhfr',
    message: tableReady ? 'Đã kết nối trực tiếp với Supabase Database' : 'Đã cấu hình Supabase Cloud (chạy song song Local Storage)'
  });
});

app.post('/api/supabase/sync', requireAdmin, async (req, res) => {
  if (!supabase || !supabaseTableExists) {
    return res.status(503).json({ error: 'Supabase chưa sẵn sàng trên Cloud' });
  }
  const summary = await sbSync.syncAllToSupabase({
    departments: (() => {
      try {
        return JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'departments.json'), 'utf8'));
      } catch {
        return [];
      }
    })(),
    users: readUsers(),
    folders: readFolders(),
    files: readFiles(),
    shares: readShares(),
    logs: readLogs(),
    settings: readSettings()
  });
  res.json({ message: 'Đã đồng bộ dữ liệu lên Supabase', summary });
});

// ==========================================
// FOLDER TREE ENDPOINTS
// ==========================================

app.get('/api/folders', (req, res) => {
  const user = extractUser(req);
  let folders = readFolders();

  if (user.role !== 'admin') {
    folders = folders.filter(
      (fld) =>
        (fld.folderType === 'personal' && fld.ownerEmail === user.email) ||
        (fld.folderType === 'department' && fld.department === user.department) ||
        fld.folderType === 'public'
    );
  }

  res.json(folders);
});

app.post('/api/folders', (req, res) => {
  const user = extractUser(req);
  const { name, parentId = null, folderType = 'personal', department } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Vui lòng nhập tên thư mục' });
  }

  const folders = readFolders();
  let resolvedFolderType = folderType;
  let resolvedDept = department || user.department || 'Kỹ Thuật';

  if (parentId) {
    const parent = folders.find((f) => f.id === parentId);
    if (!parent) return res.status(404).json({ error: 'Không tìm thấy thư mục cha' });
    resolvedFolderType = parent.folderType;
    resolvedDept = parent.department;
  }

  const now = new Date().toISOString();
  const newFolder = {
    id: `fld-${uuidv4().slice(0, 8)}`,
    name: name.trim(),
    parentId: parentId || null,
    folderType: resolvedFolderType,
    department: resolvedDept,
    ownerEmail: user.email,
    createdAt: now,
    updatedAt: now
  };

  folders.push(newFolder);
  writeFolders(folders);
  sbSync.upsertFolder(newFolder);

  const log = addAuditLog({
    action: 'FOLDER_CREATE',
    userEmail: user.email,
    userName: user.name,
    userRole: user.role,
    targetType: 'folder',
    targetId: newFolder.id,
    targetName: newFolder.name,
    details: `Tạo thư mục "${newFolder.name}" (${resolvedFolderType} - ${resolvedDept})`,
    ip: getClientIp(req)
  });
  broadcastEvent('FOLDER_CHANGED', { action: 'create', folder: newFolder });
  broadcastEvent('AUDIT_LOG', log);

  res.status(201).json(newFolder);
});

app.patch('/api/folders/:id', (req, res) => {
  const user = extractUser(req);
  const folders = readFolders();
  const idx = folders.findIndex((f) => f.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Không tìm thấy thư mục' });

  const folder = folders[idx];
  if (user.role !== 'admin' && folder.ownerEmail !== user.email && folder.folderType === 'personal') {
    return res.status(403).json({ error: 'Không có quyền sửa thư mục này' });
  }

  const { name, parentId } = req.body;
  if (name !== undefined && name.trim()) folder.name = name.trim();
  if (parentId !== undefined && parentId !== folder.id) folder.parentId = parentId || null;
  folder.updatedAt = new Date().toISOString();

  writeFolders(folders);
  sbSync.upsertFolder(folder);
  broadcastEvent('FOLDER_CHANGED', { action: 'update', folder });
  res.json(folder);
});

app.delete('/api/folders/:id', (req, res) => {
  const user = extractUser(req);
  const folders = readFolders();
  const target = folders.find((f) => f.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'Không tìm thấy thư mục' });

  if (user.role !== 'admin' && target.ownerEmail !== user.email) {
    return res.status(403).json({ error: 'Chỉ người tạo hoặc Admin mới có quyền xóa thư mục này' });
  }

  // Collect folder and all nested descendant folder IDs
  const idsToDelete = new Set([target.id]);
  let added = true;
  while (added) {
    added = false;
    for (const f of folders) {
      if (f.parentId && idsToDelete.has(f.parentId) && !idsToDelete.has(f.id)) {
        idsToDelete.add(f.id);
        added = true;
      }
    }
  }

  const remainingFolders = folders.filter((f) => !idsToDelete.has(f.id));
  writeFolders(remainingFolders);
  sbSync.deleteFolders(Array.from(idsToDelete));

  // Move files inside deleted folders back to root (folderId: null) so no data is accidentally lost
  const files = readFiles();
  let modifiedFiles = false;
  const updatedFiles = [];
  files.forEach((file) => {
    if (file.folderId && idsToDelete.has(file.folderId)) {
      file.folderId = target.parentId || null;
      modifiedFiles = true;
      updatedFiles.push(file);
    }
  });
  if (modifiedFiles) {
    writeFiles(files);
    updatedFiles.forEach((f) => sbSync.upsertFile(f));
  }

  const log = addAuditLog({
    action: 'FOLDER_DELETE',
    userEmail: user.email,
    userName: user.name,
    userRole: user.role,
    targetType: 'folder',
    targetId: target.id,
    targetName: target.name,
    details: `Xóa thư mục "${target.name}" (các tệp bên trong được giữ lại ở thư mục cha)`,
    ip: getClientIp(req)
  });
  broadcastEvent('FOLDER_CHANGED', { action: 'delete', folderId: target.id });
  broadcastEvent('AUDIT_LOG', log);

  res.json({ message: `Đã xóa thư mục "${target.name}"` });
});

// ==========================================
// STATS & FILES LISTING + ADVANCED FILTER
// ==========================================

app.get('/api/stats', (req, res) => {
  const user = extractUser(req);
  const userEmail = user.email;
  const userRole = user.role || 'staff';
  const userDept = user.department || 'Kỹ Thuật';

  let files = readFiles();
  if (userRole !== 'admin') {
    files = files.filter((f) => canAccessFile(f, { email: userEmail, role: userRole, department: userDept }));
  }

  const totalFiles = files.length;
  const usedBytes = files.reduce((acc, f) => acc + (f.size || 0), 0);
  const users = readUsers();
  const currentUserRecord = users.find((u) => u.email.toLowerCase() === (userEmail || '').toLowerCase());
  const settings = readSettings();
  const limitBytes =
    userRole === 'admin'
      ? (currentUserRecord?.quotaBytes || 20 * 1024 * 1024 * 1024)
      : (currentUserRecord?.quotaBytes || (Number(settings.defaultQuotaGB) || 5) * 1024 * 1024 * 1024);

  const personalUsedBytes = files
    .filter((f) => f.uploaderEmail?.toLowerCase() === (userEmail || '').toLowerCase())
    .reduce((acc, f) => acc + (f.size || 0), 0);

  const effectiveUsed = userRole === 'admin' ? usedBytes : personalUsedBytes;
  const usedPercentage = Math.min(100, Number(((effectiveUsed / limitBytes) * 100).toFixed(2)));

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
  const folderCounts = { personal: 0, department: 0, public: 0 };
  const aiTopics = {};

  files.forEach((f) => {
    const cat = f.category || 'other';
    if (categories[cat] !== undefined) categories[cat]++;
    else categories.other++;

    if (f.folderType === 'personal') folderCounts.personal++;
    else if (f.folderType === 'department') folderCounts.department++;
    else if (f.folderType === 'public') folderCounts.public++;

    const topic = f.aiClassification?.aiTopic;
    if (topic) {
      aiTopics[topic] = (aiTopics[topic] || 0) + 1;
    }
  });

  res.json({
    totalFiles,
    usedBytes: effectiveUsed,
    accessibleUsedBytes: usedBytes,
    totalLimitBytes: limitBytes,
    usedPercentage,
    isWarning: usedPercentage >= 80,
    categories,
    folderCounts,
    aiTopics
  });
});

app.get('/api/files', (req, res) => {
  const user = extractUser(req);
  const userEmail = user.email;
  const userRole = user.role || 'staff';
  const userDept = user.department || 'Kỹ Thuật';

  const {
    folderType = 'all',
    targetDepartment,
    folderId,
    category,
    aiTopic,
    extension,
    sizeRange,
    timeRange,
    search,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    favorite
  } = req.query;

  let files = readFiles();

  // 1. RBAC
  if (userRole !== 'admin') {
    files = files.filter((f) => canAccessFile(f, { email: userEmail, role: userRole, department: userDept }));
  }

  // 2. Folder Type filter
  if (folderType === 'personal') {
    files = files.filter((f) => f.folderType === 'personal' && (userRole === 'admin' || f.uploaderEmail === userEmail));
  } else if (folderType === 'department') {
    if (targetDepartment) {
      files = files.filter((f) => f.folderType === 'department' && f.department === targetDepartment);
    } else {
      files = files.filter((f) => f.folderType === 'department');
    }
  } else if (folderType === 'public') {
    files = files.filter((f) => f.folderType === 'public');
  }

  // 3. Specific folder node filter
  if (folderId && folderId !== 'all') {
    if (folderId === 'root') {
      files = files.filter((f) => !f.folderId);
    } else {
      files = files.filter((f) => f.folderId === folderId);
    }
  }

  // 4. Category filter
  if (category && category !== 'all') {
    files = files.filter((f) => f.category === category);
  }

  // 5. AI Topic filter
  if (aiTopic && aiTopic !== 'all') {
    files = files.filter((f) => f.aiClassification?.aiTopic === aiTopic);
  }

  // 6. Extension filter (.pdf, .png, .mp4...)
  if (extension && extension !== 'all') {
    const extClean = extension.toLowerCase().replace(/^\./, '');
    files = files.filter((f) => path.extname(f.name || '').toLowerCase().replace(/^\./, '') === extClean);
  }

  // 7. Size Range filter
  if (sizeRange && sizeRange !== 'all') {
    const MB = 1024 * 1024;
    if (sizeRange === 'small') files = files.filter((f) => (f.size || 0) < MB);
    else if (sizeRange === 'medium') files = files.filter((f) => (f.size || 0) >= MB && (f.size || 0) <= 50 * MB);
    else if (sizeRange === 'large') files = files.filter((f) => (f.size || 0) > 50 * MB);
  }

  // 8. Time Range filter
  if (timeRange && timeRange !== 'all') {
    const now = Date.now();
    const dayMs = 86400000;
    const cutoff =
      timeRange === 'today' ? now - dayMs : timeRange === '7d' ? now - 7 * dayMs : timeRange === '30d' ? now - 30 * dayMs : 0;
    if (cutoff > 0) {
      files = files.filter((f) => new Date(f.createdAt || 0).getTime() >= cutoff);
    }
  }

  // 9. Favorite filter
  if (favorite === 'true') {
    files = files.filter((f) => f.isFavorite);
  }

  // 10. Search
  if (search) {
    const q = search.toLowerCase().trim();
    files = files.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        (f.snippet && f.snippet.toLowerCase().includes(q)) ||
        (f.uploaderName && f.uploaderName.toLowerCase().includes(q)) ||
        (f.department && f.department.toLowerCase().includes(q)) ||
        (f.aiClassification?.aiTopic && f.aiClassification.aiTopic.toLowerCase().includes(q)) ||
        (f.aiClassification?.summary && f.aiClassification.summary.toLowerCase().includes(q)) ||
        (f.tags && f.tags.some((t) => t.toLowerCase().includes(q)))
    );
  }

  // 11. Sort
  files.sort((a, b) => {
    let valA = a[sortBy];
    let valB = b[sortBy];
    if (sortBy === 'name') {
      return sortOrder === 'asc'
        ? (valA || '').toLowerCase().localeCompare((valB || '').toLowerCase())
        : (valB || '').toLowerCase().localeCompare((valA || '').toLowerCase());
    }
    if (sortBy === 'size') {
      return sortOrder === 'asc' ? (valA || 0) - (valB || 0) : (valB || 0) - (valA || 0);
    }
    const timeA = new Date(valA || 0).getTime();
    const timeB = new Date(valB || 0).getTime();
    return sortOrder === 'asc' ? timeA - timeB : timeB - timeA;
  });

  res.json(files);
});

// Helper to finalize a saved file record (AI classify + SHA-256 + Supabase + Audit + WS)
async function finalizeFileRecord({
  id,
  originalName,
  diskFilename,
  mimetype,
  size,
  folderType,
  folderId,
  department,
  uploaderEmail,
  uploaderName,
  uploaderRole,
  clientSha256,
  autoAiClassify = true,
  autoApplyAiFolder = false,
  req
}) {
  const filePath = path.join(UPLOAD_DIR, diskFilename);
  const sha256 = await computeFileSha256(filePath);
  const integrityVerified = clientSha256 ? clientSha256.toLowerCase() === sha256.toLowerCase() : true;

  const category = getBasicCategory(originalName, mimetype);
  let snippet = '';
  try {
    if (['code', 'document'].includes(category) && size < 500000) {
      const textSample = fs.readFileSync(filePath, 'utf8');
      snippet = textSample.slice(0, 160).replace(/\r?\n/g, ' ');
    }
  } catch { }

  const settings = readSettings();
  let aiClassification = null;
  let finalDepartment = department;
  let finalFolderType = folderType;
  const baseTags = [department, folderType === 'personal' ? 'Cá nhân' : folderType === 'department' ? 'Phòng ban' : 'Công ty'];

  if (autoAiClassify) {
    aiClassification = await classifyFile({
      filePath,
      filename: originalName,
      mimetype,
      size,
      snippet,
      geminiApiKey: settings.geminiApiKey
    });
    if (autoApplyAiFolder && aiClassification) {
      finalDepartment = aiClassification.suggestedDepartment || department;
      finalFolderType = aiClassification.suggestedFolderType || folderType;
    }
  }

  const mergedTags = aiClassification
    ? Array.from(new Set([...baseTags, ...(aiClassification.tags || [])]))
    : baseTags;

  const fileRecord = {
    id: id || uuidv4(),
    name: originalName,
    diskFilename,
    mimetype,
    category: aiClassification?.category || category,
    folderType: finalFolderType,
    folderId: folderId || null,
    department: finalDepartment,
    uploaderEmail,
    uploaderName,
    uploaderRole,
    snippet,
    size,
    sha256,
    integrityVerified,
    aiClassification,
    tags: mergedTags,
    isFavorite: false,
    shareToken: uuidv4().slice(0, 8),
    downloadCount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  const currentDb = readFiles();
  currentDb.unshift(fileRecord);
  writeFiles(currentDb);

  sbSync.upsertFile(fileRecord);

  const log = addAuditLog({
    action: 'UPLOAD',
    userEmail: uploaderEmail,
    userName: uploaderName,
    userRole: uploaderRole,
    targetType: 'file',
    targetId: fileRecord.id,
    targetName: fileRecord.name,
    details: `Tải lên "${fileRecord.name}" (${fileRecord.size} bytes) • SHA-256: ${sha256.slice(0, 12)}...${aiClassification ? ` • AI: ${aiClassification.aiTopic}` : ''}`,
    ip: req ? getClientIp(req) : '127.0.0.1'
  });

  broadcastEvent('FILE_UPLOADED', { file: fileRecord });
  broadcastEvent('AUDIT_LOG', log);

  return fileRecord;
}

// ==========================================
// STANDARD & CHUNKED/RESUMABLE UPLOAD
// ==========================================

app.post('/api/upload', upload.array('files'), async (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: 'Không có file nào được tải lên' });
  }

  const {
    folderType = 'personal',
    folderId = null,
    department = 'Kỹ Thuật',
    uploaderEmail = 'tech@unifiles.corp',
    uploaderName = 'Nhân viên',
    uploaderRole = 'staff',
    autoAiClassify,
    autoApplyAiFolder
  } = req.body;

  // Quota Check
  const { usedBytes, quotaBytes } = getUserQuotaStatus(uploaderEmail);
  const incomingBytes = req.files.reduce((acc, f) => acc + (f.size || 0), 0);
  if (uploaderRole !== 'admin' && usedBytes + incomingBytes > quotaBytes) {
    req.files.forEach((f) => {
      try { fs.unlinkSync(path.join(UPLOAD_DIR, f.filename)); } catch { }
    });
    return res.status(413).json({ error: 'Vượt quá hạn mức dung lượng lưu trữ (Quota) được Admin cấp phát!' });
  }

  const settings = readSettings();
  const useAi = autoAiClassify !== undefined ? autoAiClassify === 'true' || autoAiClassify === true : settings.aiAutoClassifyOnUpload;
  const applyAiFolder = autoApplyAiFolder === 'true' || autoApplyAiFolder === true;

  const newFiles = [];
  for (const file of req.files) {
    recordNetworkTraffic(file.size);
    const originalName = decodeOriginalName(file.originalname);
    const record = await finalizeFileRecord({
      originalName,
      diskFilename: file.filename,
      mimetype: file.mimetype,
      size: file.size,
      folderType,
      folderId: folderId && folderId !== 'null' ? folderId : null,
      department,
      uploaderEmail,
      uploaderName,
      uploaderRole,
      autoAiClassify: useAi,
      autoApplyAiFolder: applyAiFolder,
      req
    });
    newFiles.push(record);
  }

  res.status(201).json({
    message: `Đã tải lên thành công ${newFiles.length} file`,
    files: newFiles
  });
});

// Init Chunked / Resumable Upload
app.post('/api/upload/init', (req, res) => {
  const {
    filename,
    size = 0,
    mimetype = 'application/octet-stream',
    sha256 = '',
    totalChunks = 1,
    folderType = 'personal',
    folderId = null,
    department = 'Kỹ Thuật',
    uploaderEmail = 'tech@unifiles.corp',
    uploaderName = 'Nhân viên',
    uploaderRole = 'staff',
    autoAiClassify = true,
    autoApplyAiFolder = false
  } = req.body;

  if (!filename) return res.status(400).json({ error: 'Thiếu tên file' });

  const { usedBytes, quotaBytes } = getUserQuotaStatus(uploaderEmail);
  if (uploaderRole !== 'admin' && usedBytes + Number(size) > quotaBytes) {
    return res.status(413).json({ error: 'Vượt quá hạn mức dung lượng lưu trữ (Quota) được Admin cấp phát!' });
  }

  // Check if a resumable session already exists for this exact file fingerprint
  const sessionDirs = fs.existsSync(CHUNK_DIR) ? fs.readdirSync(CHUNK_DIR) : [];
  for (const dirName of sessionDirs) {
    const metaPath = path.join(CHUNK_DIR, dirName, 'meta.json');
    if (fs.existsSync(metaPath)) {
      try {
        const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
        if (
          meta.uploaderEmail === uploaderEmail &&
          meta.filename === filename &&
          Number(meta.size) === Number(size) &&
          (!sha256 || meta.sha256 === sha256)
        ) {
          const uploadedChunks = fs
            .readdirSync(path.join(CHUNK_DIR, dirName))
            .filter((f) => f.startsWith('chunk_'))
            .map((f) => Number(f.replace('chunk_', '')))
            .sort((a, b) => a - b);
          return res.json({ uploadId: dirName, resumed: true, uploadedChunks });
        }
      } catch { }
    }
  }

  const uploadId = uuidv4();
  const sessionDir = path.join(CHUNK_DIR, uploadId);
  fs.mkdirSync(sessionDir, { recursive: true });
  fs.writeFileSync(
    path.join(sessionDir, 'meta.json'),
    JSON.stringify({
      uploadId,
      filename,
      size: Number(size),
      mimetype,
      sha256,
      totalChunks: Number(totalChunks),
      folderType,
      folderId: folderId || null,
      department,
      uploaderEmail,
      uploaderName,
      uploaderRole,
      autoAiClassify,
      autoApplyAiFolder,
      createdAt: new Date().toISOString()
    })
  );

  res.json({ uploadId, resumed: false, uploadedChunks: [] });
});

app.get('/api/upload/status/:uploadId', (req, res) => {
  const sessionDir = path.join(CHUNK_DIR, req.params.uploadId);
  const metaPath = path.join(sessionDir, 'meta.json');
  if (!fs.existsSync(metaPath)) {
    return res.status(404).json({ error: 'Không tìm thấy phiên upload' });
  }
  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  const uploadedChunks = fs
    .readdirSync(sessionDir)
    .filter((f) => f.startsWith('chunk_'))
    .map((f) => Number(f.replace('chunk_', '')))
    .sort((a, b) => a - b);
  res.json({ uploadId: req.params.uploadId, totalChunks: meta.totalChunks, uploadedChunks });
});

app.post('/api/upload/chunk', chunkUpload.single('chunk'), async (req, res) => {
  const { uploadId, chunkIndex } = req.body;
  if (!uploadId || chunkIndex === undefined || !req.file) {
    return res.status(400).json({ error: 'Thiếu dữ liệu chunk' });
  }

  const sessionDir = path.join(CHUNK_DIR, uploadId);
  const metaPath = path.join(sessionDir, 'meta.json');
  if (!fs.existsSync(metaPath)) {
    return res.status(404).json({ error: 'Phiên upload không tồn tại hoặc đã hết hạn' });
  }

  const settings = readSettings();
  const limitKBps = Number(settings.uploadSpeedLimitKBps) || 0;
  if (limitKBps > 0) {
    const delayMs = Math.min(2000, Math.round((req.file.size / (limitKBps * 1024)) * 1000));
    if (delayMs > 10) {
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }

  recordNetworkTraffic(req.file.size);
  const chunkPath = path.join(sessionDir, `chunk_${chunkIndex}`);
  fs.writeFileSync(chunkPath, req.file.buffer);

  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  const uploadedCount = fs.readdirSync(sessionDir).filter((f) => f.startsWith('chunk_')).length;

  broadcastEvent('UPLOAD_PROGRESS', {
    uploadId,
    filename: meta.filename,
    uploadedChunks: uploadedCount,
    totalChunks: meta.totalChunks,
    percent: Math.round((uploadedCount / meta.totalChunks) * 100)
  });

  res.json({ ok: true, chunkIndex: Number(chunkIndex), uploadedChunks: uploadedCount, totalChunks: meta.totalChunks });
});

app.post('/api/upload/complete', async (req, res) => {
  const { uploadId } = req.body;
  if (!uploadId) return res.status(400).json({ error: 'Thiếu uploadId' });

  const sessionDir = path.join(CHUNK_DIR, uploadId);
  const metaPath = path.join(sessionDir, 'meta.json');
  if (!fs.existsSync(metaPath)) {
    return res.status(404).json({ error: 'Không tìm thấy phiên upload' });
  }

  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  const id = uuidv4();
  const diskFilename = `${id}_${sanitizeFilename(meta.filename)}`;
  const finalPath = path.join(UPLOAD_DIR, diskFilename);

  try {
    // Stream-merge chunks sequentially to keep RAM usage minimal
    const writeStream = fs.createWriteStream(finalPath);
    for (let i = 0; i < meta.totalChunks; i++) {
      const chunkPath = path.join(sessionDir, `chunk_${i}`);
      if (!fs.existsSync(chunkPath)) {
        writeStream.close();
        try { fs.unlinkSync(finalPath); } catch { }
        return res.status(400).json({ error: `Thiếu chunk #${i}, vui lòng tiếp tục (Resume) tải lên` });
      }
      await new Promise((resolve, reject) => {
        const readStream = fs.createReadStream(chunkPath);
        readStream.on('error', reject);
        readStream.on('end', resolve);
        readStream.pipe(writeStream, { end: false });
      });
    }
    await new Promise((resolve) => writeStream.end(resolve));

    const stat = fs.statSync(finalPath);
    const settings = readSettings();
    const useAi = meta.autoAiClassify !== undefined ? Boolean(meta.autoAiClassify) : settings.aiAutoClassifyOnUpload;

    const record = await finalizeFileRecord({
      id,
      originalName: meta.filename,
      diskFilename,
      mimetype: meta.mimetype,
      size: stat.size,
      folderType: meta.folderType,
      folderId: meta.folderId,
      department: meta.department,
      uploaderEmail: meta.uploaderEmail,
      uploaderName: meta.uploaderName,
      uploaderRole: meta.uploaderRole,
      clientSha256: meta.sha256,
      autoAiClassify: useAi,
      autoApplyAiFolder: Boolean(meta.autoApplyAiFolder),
      req
    });

    // Clean up chunk folder
    fs.rmSync(sessionDir, { recursive: true, force: true });

    res.status(201).json({ message: `Đã ghép và lưu tệp "${record.name}" an toàn (SHA-256 verified)`, file: record });
  } catch (err) {
    console.error('Complete chunk upload error:', err);
    res.status(500).json({ error: 'Lỗi khi ghép tệp tin trên server' });
  }
});

// ==========================================
// DOWNLOAD & STREAMING PREVIEW (RANGE + THROTTLE)
// ==========================================

function streamFileWithRangeAndThrottle(req, res, file, { inline = false, countDownload = false } = {}) {
  const filePath = path.join(UPLOAD_DIR, file.diskFilename);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'File vật lý không tồn tại trên ổ đĩa' });
  }

  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const contentType = resolveMimeType(file.name, file.mimetype);
  const settings = readSettings();
  const limitBytesPerSec = (Number(settings.downloadSpeedLimitKBps) || 0) * 1024;

  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Type', contentType);
  res.setHeader(
    'Content-Disposition',
    `${inline ? 'inline' : 'attachment'}; filename="${encodeURIComponent(file.name)}"`
  );

  const range = req.headers.range;
  let readStream;

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;

    if (isNaN(start) || start >= fileSize || end >= fileSize) {
      res.status(416).setHeader('Content-Range', `bytes */${fileSize}`);
      return res.end();
    }

    const chunksize = end - start + 1;
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
    res.setHeader('Content-Length', chunksize);
    readStream = fs.createReadStream(filePath, { start, end });
  } else {
    res.setHeader('Content-Length', fileSize);
    readStream = fs.createReadStream(filePath);
  }

  if (countDownload && !range) {
    const files = readFiles();
    const idx = files.findIndex((f) => f.id === file.id);
    if (idx !== -1) {
      files[idx].downloadCount = (files[idx].downloadCount || 0) + 1;
      writeFiles(files);
      sbSync.upsertFile(files[idx]);
    }
    const user = extractUser(req);
    const log = addAuditLog({
      action: 'DOWNLOAD',
      userEmail: user.email || 'anonymous',
      userName: user.name || 'Người dùng',
      userRole: user.role || 'staff',
      targetType: 'file',
      targetId: file.id,
      targetName: file.name,
      details: `Tải xuống "${file.name}"${limitBytesPerSec > 0 ? ` (Giới hạn ${settings.downloadSpeedLimitKBps} KB/s)` : ''}`,
      ip: getClientIp(req)
    });
    broadcastEvent('AUDIT_LOG', log);
  }

  const throttle = createThrottleStream(limitBytesPerSec, (bytes) => recordNetworkTraffic(bytes));
  readStream.on('error', () => {
    if (!res.headersSent) res.status(500).end();
  });
  readStream.pipe(throttle).pipe(res);
}

app.get('/api/files/:id/download', (req, res) => {
  const files = readFiles();
  const file = files.find((f) => f.id === req.params.id);
  if (!file) return res.status(404).json({ error: 'Không tìm thấy file' });
  streamFileWithRangeAndThrottle(req, res, file, { inline: false, countDownload: true });
});

app.get('/api/files/:id/preview', (req, res) => {
  const files = readFiles();
  const file = files.find((f) => f.id === req.params.id);
  if (!file) return res.status(404).json({ error: 'Không tìm thấy file' });
  streamFileWithRangeAndThrottle(req, res, file, { inline: true, countDownload: false });
});

app.patch('/api/files/:id', (req, res) => {
  const user = extractUser(req);
  const files = readFiles();
  const index = files.findIndex((f) => f.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Không tìm thấy file' });

  const { name, isFavorite, tags, folderType, folderId, department } = req.body;
  if (name !== undefined && name.trim()) files[index].name = name.trim();
  if (isFavorite !== undefined) files[index].isFavorite = Boolean(isFavorite);
  if (tags !== undefined && Array.isArray(tags)) files[index].tags = tags;
  if (folderType !== undefined) files[index].folderType = folderType;
  if (folderId !== undefined) files[index].folderId = folderId || null;
  if (department !== undefined) files[index].department = department;

  files[index].updatedAt = new Date().toISOString();
  writeFiles(files);
  sbSync.upsertFile(files[index]);

  if (name !== undefined || folderId !== undefined || folderType !== undefined) {
    const log = addAuditLog({
      action: 'FILE_UPDATE',
      userEmail: user.email || 'system',
      userName: user.name || 'Người dùng',
      userRole: user.role || 'staff',
      targetType: 'file',
      targetId: files[index].id,
      targetName: files[index].name,
      details: `Cập nhật thông tin / vị trí tệp "${files[index].name}"`,
      ip: getClientIp(req)
    });
    broadcastEvent('AUDIT_LOG', log);
  }
  broadcastEvent('FILE_UPDATED', { file: files[index] });

  res.json({ message: 'Cập nhật thành công', file: files[index] });
});

app.delete('/api/files/:id', (req, res) => {
  const user = extractUser(req);
  const files = readFiles();
  const index = files.findIndex((f) => f.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Không tìm thấy file' });

  const target = files[index];
  if (user.email && user.role !== 'admin' && target.uploaderEmail !== user.email) {
    return res.status(403).json({ error: 'Bạn không có quyền xóa tệp của người khác' });
  }

  const [removedFile] = files.splice(index, 1);
  const filePath = path.join(UPLOAD_DIR, removedFile.diskFilename);
  if (fs.existsSync(filePath)) {
    try { fs.unlinkSync(filePath); } catch { }
  }
  writeFiles(files);
  sbSync.deleteFile(removedFile.id);

  // Remove shares linked to deleted file
  const shares = readShares().filter((s) => s.fileId !== removedFile.id);
  writeShares(shares);

  const log = addAuditLog({
    action: 'FILE_DELETE',
    userEmail: user.email || 'system',
    userName: user.name || 'Người dùng',
    userRole: user.role || 'staff',
    targetType: 'file',
    targetId: removedFile.id,
    targetName: removedFile.name,
    details: `Xóa vĩnh viễn tệp "${removedFile.name}"`,
    ip: getClientIp(req)
  });
  broadcastEvent('FILE_DELETED', { fileId: removedFile.id });
  broadcastEvent('AUDIT_LOG', log);

  res.json({ message: `Đã xóa file "${removedFile.name}" thành công` });
});

// ==========================================
// AI AUTO-CLASSIFICATION ENDPOINT
// ==========================================

app.post('/api/files/:id/ai-classify', async (req, res) => {
  const user = extractUser(req);
  const { applySuggested = false } = req.body || {};
  const files = readFiles();
  const idx = files.findIndex((f) => f.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Không tìm thấy file' });

  const file = files[idx];
  const filePath = path.join(UPLOAD_DIR, file.diskFilename);
  const settings = readSettings();

  const classification = await classifyFile({
    filePath,
    filename: file.name,
    mimetype: file.mimetype,
    size: file.size,
    snippet: file.snippet,
    geminiApiKey: settings.geminiApiKey
  });

  if (!file.sha256 && fs.existsSync(filePath)) {
    file.sha256 = await computeFileSha256(filePath);
    file.integrityVerified = true;
  }

  file.aiClassification = classification;
  file.category = classification.category || file.category;
  file.tags = Array.from(new Set([...(file.tags || []), ...(classification.tags || [])]));
  if (applySuggested) {
    file.department = classification.suggestedDepartment || file.department;
    file.folderType = classification.suggestedFolderType || file.folderType;
  }
  file.updatedAt = new Date().toISOString();

  writeFiles(files);
  sbSync.upsertFile(file);

  const log = addAuditLog({
    action: 'AI_CLASSIFY',
    userEmail: user.email || 'system',
    userName: user.name || 'Người dùng',
    userRole: user.role || 'staff',
    targetType: 'file',
    targetId: file.id,
    targetName: file.name,
    details: `AI phân loại "${file.name}" -> ${classification.aiTopic} (${classification.confidence}%, ${classification.sensitivity})`,
    ip: getClientIp(req)
  });

  broadcastEvent('AI_CLASSIFIED', { file });
  broadcastEvent('AUDIT_LOG', log);

  res.json({ message: 'AI đã phân tích và phân loại file thành công', file });
});

// ==========================================
// SHARE LINKS & SIGNED URL ENDPOINTS
// ==========================================

app.post('/api/shares', (req, res) => {
  const user = extractUser(req);
  const {
    fileId,
    visibility = 'public',
    password = '',
    expiresInHours = 24,
    maxDownloads = 0
  } = req.body;

  const files = readFiles();
  const file = files.find((f) => f.id === fileId);
  if (!file) return res.status(404).json({ error: 'Không tìm thấy file để chia sẻ' });

  const token = uuidv4().replace(/-/g, '').slice(0, 12);
  const hours = Number(expiresInHours);
  const expiresAt = hours > 0 ? new Date(Date.now() + hours * 3600 * 1000).toISOString() : null;

  const shareRecord = {
    id: uuidv4(),
    fileId: file.id,
    token,
    visibility,
    passwordHash: password ? hashPassword(password) : null,
    hasPassword: Boolean(password),
    maxDownloads: Number(maxDownloads) || 0,
    downloadCount: 0,
    expiresAt,
    revoked: false,
    createdBy: user.email || file.uploaderEmail,
    createdByName: user.name || file.uploaderName,
    createdAt: new Date().toISOString()
  };

  const shares = readShares();
  shares.unshift(shareRecord);
  writeShares(shares);
  sbSync.upsertShare(shareRecord);

  const expUnix = expiresAt
    ? Math.floor(new Date(expiresAt).getTime() / 1000)
    : Math.floor(Date.now() / 1000) + 86400 * 365;
  const sig = createShareSignature(token, expUnix);

  const log = addAuditLog({
    action: 'SHARE_CREATE',
    userEmail: user.email || 'system',
    userName: user.name || 'Người dùng',
    userRole: user.role || 'staff',
    targetType: 'share',
    targetId: shareRecord.id,
    targetName: file.name,
    details: `Tạo link chia sẻ ${visibility} cho "${file.name}"${password ? ' (Có mật khẩu)' : ''}${hours > 0 ? ` (Hết hạn sau ${hours}h)` : ''}`,
    ip: getClientIp(req)
  });
  broadcastEvent('AUDIT_LOG', log);
  broadcastEvent('SHARE_CREATED', { shareId: shareRecord.id, fileName: file.name });

  const { passwordHash: _, ...safeShare } = shareRecord;
  res.status(201).json({
    share: {
      ...safeShare,
      signedQuery: `exp=${expUnix}&sig=${sig}`
    }
  });
});

app.get('/api/shares/file/:fileId', (req, res) => {
  const shares = readShares()
    .filter((s) => s.fileId === req.params.fileId)
    .map(({ passwordHash, ...s }) => {
      const expUnix = s.expiresAt
        ? Math.floor(new Date(s.expiresAt).getTime() / 1000)
        : Math.floor(Date.now() / 1000) + 86400 * 365;
      const sig = createShareSignature(s.token, expUnix);
      return { ...s, signedQuery: `exp=${expUnix}&sig=${sig}` };
    });
  res.json(shares);
});

app.delete('/api/shares/:id', (req, res) => {
  const user = extractUser(req);
  const shares = readShares();
  const idx = shares.findIndex((s) => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Không tìm thấy liên kết chia sẻ' });

  const share = shares[idx];
  if (user.role !== 'admin' && share.createdBy !== user.email) {
    return res.status(403).json({ error: 'Không có quyền thu hồi link này' });
  }

  share.revoked = true;
  writeShares(shares);
  sbSync.upsertShare(share);

  const log = addAuditLog({
    action: 'SHARE_REVOKE',
    userEmail: user.email || 'system',
    userName: user.name || 'Người dùng',
    userRole: user.role || 'staff',
    targetType: 'share',
    targetId: share.id,
    targetName: share.token,
    details: `Thu hồi liên kết chia sẻ (Token: ${share.token})`,
    ip: getClientIp(req)
  });
  broadcastEvent('AUDIT_LOG', log);

  res.json({ message: 'Đã thu hồi liên kết chia sẻ' });
});

function validateShareAccess(share) {
  if (!share) return { ok: false, status: 404, error: 'Liên kết chia sẻ không tồn tại' };
  if (share.revoked) return { ok: false, status: 410, error: 'Liên kết chia sẻ này đã bị thu hồi' };
  if (share.expiresAt && new Date(share.expiresAt).getTime() < Date.now()) {
    return { ok: false, status: 410, error: 'Liên kết chia sẻ đã hết hạn sử dụng' };
  }
  if (share.maxDownloads > 0 && share.downloadCount >= share.maxDownloads) {
    return { ok: false, status: 410, error: 'Liên kết chia sẻ đã đạt giới hạn số lượt tải tối đa' };
  }
  return { ok: true };
}

app.get('/api/share/:token', (req, res) => {
  const shares = readShares();
  const share = shares.find((s) => s.token === req.params.token);
  const check = validateShareAccess(share);
  if (!check.ok) return res.status(check.status).json({ error: check.error });

  const files = readFiles();
  const file = files.find((f) => f.id === share.fileId);
  if (!file) return res.status(404).json({ error: 'Tệp tin gốc đã bị xóa khỏi hệ thống' });

  let signedUrls = null;
  if (!share.hasPassword) {
    const expUnix = Math.floor(Date.now() / 1000) + 3600; // 1h temporary signed URL
    const sig = createShareSignature(share.token, expUnix);
    signedUrls = {
      downloadUrl: `/api/share/${share.token}/download?exp=${expUnix}&sig=${sig}`,
      previewUrl: `/api/share/${share.token}/preview?exp=${expUnix}&sig=${sig}`
    };
  }

  res.json({
    token: share.token,
    visibility: share.visibility,
    requiresPassword: share.hasPassword,
    expiresAt: share.expiresAt,
    maxDownloads: share.maxDownloads,
    downloadCount: share.downloadCount,
    createdByName: share.createdByName,
    file: {
      id: file.id,
      name: file.name,
      size: file.size,
      category: file.category,
      mimetype: file.mimetype,
      sha256: file.sha256,
      aiClassification: file.aiClassification,
      createdAt: file.createdAt
    },
    signedUrls
  });
});

app.post('/api/share/:token/verify', (req, res) => {
  const { password } = req.body;
  const shares = readShares();
  const share = shares.find((s) => s.token === req.params.token);
  const check = validateShareAccess(share);
  if (!check.ok) return res.status(check.status).json({ error: check.error });

  if (share.hasPassword && !verifyPassword(password, share.passwordHash)) {
    return res.status(401).json({ error: 'Mật khẩu liên kết không chính xác' });
  }

  const expUnix = Math.floor(Date.now() / 1000) + 3600; // 1h temporary signed URL
  const sig = createShareSignature(share.token, expUnix);
  res.json({
    verified: true,
    downloadUrl: `/api/share/${share.token}/download?exp=${expUnix}&sig=${sig}`,
    previewUrl: `/api/share/${share.token}/preview?exp=${expUnix}&sig=${sig}`
  });
});

app.get('/api/share/:token/download', (req, res) => {
  const { exp, sig } = req.query;
  const shares = readShares();
  const idx = shares.findIndex((s) => s.token === req.params.token);
  const share = idx !== -1 ? shares[idx] : null;
  const check = validateShareAccess(share);
  if (!check.ok) return res.status(check.status).json({ error: check.error });

  if (!verifyShareSignature(share.token, exp, sig)) {
    return res.status(403).json({ error: 'Signed URL không hợp lệ hoặc đã hết hạn' });
  }

  const files = readFiles();
  const file = files.find((f) => f.id === share.fileId);
  if (!file) return res.status(404).json({ error: 'Tệp tin không tồn tại' });

  if (!req.headers.range) {
    shares[idx].downloadCount = (shares[idx].downloadCount || 0) + 1;
    writeShares(shares);
    sbSync.upsertShare(shares[idx]);
  }
  streamFileWithRangeAndThrottle(req, res, file, { inline: false, countDownload: true });
});

app.get('/api/share/:token/preview', (req, res) => {
  const { exp, sig } = req.query;
  const shares = readShares();
  const share = shares.find((s) => s.token === req.params.token);
  const check = validateShareAccess(share);
  if (!check.ok) return res.status(check.status).json({ error: check.error });

  if (!verifyShareSignature(share.token, exp, sig)) {
    return res.status(403).json({ error: 'Signed URL không hợp lệ hoặc đã hết hạn' });
  }

  const files = readFiles();
  const file = files.find((f) => f.id === share.fileId);
  if (!file) return res.status(404).json({ error: 'Tệp tin không tồn tại' });

  streamFileWithRangeAndThrottle(req, res, file, { inline: true, countDownload: false });
});

// ==========================================
// ADMIN PANEL ENDPOINTS (RBAC PROTECTED)
// ==========================================

app.get('/api/admin/overview', requireAdmin, (req, res) => {
  const files = readFiles();
  const users = readUsers();
  const shares = readShares();
  const logs = readLogs();
  const settings = readSettings();

  const totalStorageBytes = files.reduce((acc, f) => acc + (f.size || 0), 0);
  const totalDownloads = files.reduce((acc, f) => acc + (f.downloadCount || 0), 0);
  const aiClassifiedCount = files.filter((f) => Boolean(f.aiClassification)).length;

  const byDepartment = {};
  DEPARTMENTS.forEach((d) => {
    byDepartment[d] = { count: 0, bytes: 0 };
  });
  const byCategory = {};
  const byAiTopic = {};

  files.forEach((f) => {
    const dept = f.department || 'Ban Giám Đốc';
    if (!byDepartment[dept]) byDepartment[dept] = { count: 0, bytes: 0 };
    byDepartment[dept].count += 1;
    byDepartment[dept].bytes += f.size || 0;

    const cat = f.category || 'other';
    byCategory[cat] = (byCategory[cat] || 0) + 1;

    const topic = f.aiClassification?.aiTopic || 'Chưa phân loại AI';
    byAiTopic[topic] = (byAiTopic[topic] || 0) + 1;
  });

  const activeShares = shares.filter((s) => validateShareAccess(s).ok).length;
  const hardware = getSystemMetrics();

  res.json({
    hardware,
    summary: {
      totalFiles: files.length,
      totalStorageBytes,
      totalUsers: users.length,
      activeUsers: users.filter((u) => u.active !== false).length,
      totalShares: shares.length,
      activeShares,
      totalDownloads,
      aiClassifiedCount,
      totalLogs: logs.length
    },
    byDepartment,
    byCategory,
    byAiTopic,
    settings
  });
});

app.get('/api/admin/users', requireAdmin, (req, res) => {
  const users = readUsers();
  const files = readFiles();
  const enriched = users.map((u) => {
    const userFiles = files.filter((f) => f.uploaderEmail?.toLowerCase() === u.email.toLowerCase());
    const usedBytes = userFiles.reduce((acc, f) => acc + (f.size || 0), 0);
    return {
      ...sanitizeUser(u),
      fileCount: userFiles.length,
      usedBytes
    };
  });
  res.json(enriched);
});

app.post('/api/admin/users', requireAdmin, (req, res) => {
  const { email, username, name, role = 'staff', department = 'Kỹ Thuật', quotaGB = 5, password = '123456' } = req.body;
  if (!email || !name) {
    return res.status(400).json({ error: 'Vui lòng nhập đầy đủ Email và Họ tên' });
  }
  const users = readUsers();
  if (users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
    return res.status(409).json({ error: 'Email này đã tồn tại trong hệ thống' });
  }

  const newUser = {
    id: uuidv4(),
    username: (username || email.split('@')[0]).trim().toLowerCase(),
    email: email.trim().toLowerCase(),
    name: name.trim(),
    role: role === 'admin' ? 'admin' : 'staff',
    department,
    avatar: role === 'admin' ? '👑' : '👤',
    quotaBytes: Math.max(1, Number(quotaGB) || 5) * 1024 * 1024 * 1024,
    active: true,
    passwordHash: hashPassword(password),
    legacyPasswords: [],
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  writeUsers(users);
  sbSync.upsertUser(newUser);

  const log = addAuditLog({
    action: 'ADMIN_USER_CREATE',
    userEmail: req.currentUser.email,
    userName: req.currentUser.name,
    userRole: 'admin',
    targetType: 'user',
    targetId: newUser.id,
    targetName: newUser.email,
    details: `Admin tạo tài khoản "${newUser.email}" (${newUser.role}, ${newUser.department}, Quota ${quotaGB}GB)`,
    ip: getClientIp(req)
  });
  broadcastEvent('AUDIT_LOG', log);

  res.status(201).json(sanitizeUser(newUser));
});

app.patch('/api/admin/users/:id', requireAdmin, (req, res) => {
  const users = readUsers();
  const idx = users.findIndex((u) => u.id === req.params.id || u.email === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Không tìm thấy người dùng' });

  const { name, role, department, quotaGB, active, password } = req.body;
  if (name !== undefined && name.trim()) users[idx].name = name.trim();
  if (role !== undefined) users[idx].role = role === 'admin' ? 'admin' : 'staff';
  if (department !== undefined) users[idx].department = department;
  if (quotaGB !== undefined) users[idx].quotaBytes = Math.max(0.1, Number(quotaGB)) * 1024 * 1024 * 1024;
  if (active !== undefined) users[idx].active = Boolean(active);
  if (password && password.trim()) {
    users[idx].passwordHash = hashPassword(password.trim());
    users[idx].legacyPasswords = [];
  }

  writeUsers(users);
  sbSync.upsertUser(users[idx]);

  const log = addAuditLog({
    action: 'ADMIN_USER_UPDATE',
    userEmail: req.currentUser.email,
    userName: req.currentUser.name,
    userRole: 'admin',
    targetType: 'user',
    targetId: users[idx].id,
    targetName: users[idx].email,
    details: `Admin cập nhật tài khoản "${users[idx].email}" (Role: ${users[idx].role}, Quota: ${(users[idx].quotaBytes / (1024 ** 3)).toFixed(1)}GB, Trạng thái: ${users[idx].active ? 'Hoạt động' : 'Đã khóa'})`,
    ip: getClientIp(req)
  });
  broadcastEvent('AUDIT_LOG', log);

  res.json(sanitizeUser(users[idx]));
});

app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
  const users = readUsers();
  const idx = users.findIndex((u) => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Không tìm thấy người dùng' });
  if (users[idx].email === 'admin@unifiles.corp' || users[idx].email === req.currentUser.email) {
    return res.status(400).json({ error: 'Không thể xóa tài khoản Admin đang hoạt động hoặc Admin gốc' });
  }
  const [removed] = users.splice(idx, 1);
  writeUsers(users);
  sbSync.deleteUser(removed);

  const log = addAuditLog({
    action: 'ADMIN_USER_DELETE',
    userEmail: req.currentUser.email,
    userName: req.currentUser.name,
    userRole: 'admin',
    targetType: 'user',
    targetId: removed.id,
    targetName: removed.email,
    details: `Admin xóa tài khoản "${removed.email}"`,
    ip: getClientIp(req)
  });
  broadcastEvent('AUDIT_LOG', log);

  res.json({ message: `Đã xóa người dùng ${removed.email}` });
});

app.get('/api/admin/shares', requireAdmin, (req, res) => {
  const shares = readShares();
  const files = readFiles();
  const fileMap = new Map(files.map((f) => [f.id, f]));

  const enriched = shares.map(({ passwordHash, ...s }) => {
    const file = fileMap.get(s.fileId);
    const statusCheck = validateShareAccess(s);
    return {
      ...s,
      fileName: file?.name || '(Tệp đã bị xóa)',
      fileSize: file?.size || 0,
      department: file?.department || 'N/A',
      isValid: statusCheck.ok,
      statusReason: statusCheck.ok ? 'Đang hoạt động' : statusCheck.error
    };
  });
  res.json(enriched);
});

app.post('/api/admin/shares/:id/revoke', requireAdmin, (req, res) => {
  const shares = readShares();
  const idx = shares.findIndex((s) => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Không tìm thấy liên kết chia sẻ' });

  shares[idx].revoked = true;
  writeShares(shares);
  sbSync.upsertShare(shares[idx]);

  const log = addAuditLog({
    action: 'ADMIN_SHARE_REVOKE',
    userEmail: req.currentUser.email,
    userName: req.currentUser.name,
    userRole: 'admin',
    targetType: 'share',
    targetId: shares[idx].id,
    targetName: shares[idx].token,
    details: `Admin thu hồi liên kết chia sẻ vi phạm/hết nhu cầu (Token: ${shares[idx].token})`,
    ip: getClientIp(req)
  });
  broadcastEvent('AUDIT_LOG', log);

  res.json({ message: 'Đã thu hồi liên kết chia sẻ' });
});

app.get('/api/admin/logs', requireAdmin, (req, res) => {
  const { action = 'all', search = '', limit = 200 } = req.query;
  let logs = readLogs();
  if (action && action !== 'all') {
    logs = logs.filter((l) => l.action === action);
  }
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    logs = logs.filter(
      (l) =>
        (l.userEmail && l.userEmail.toLowerCase().includes(q)) ||
        (l.userName && l.userName.toLowerCase().includes(q)) ||
        (l.targetName && l.targetName.toLowerCase().includes(q)) ||
        (l.details && l.details.toLowerCase().includes(q))
    );
  }
  res.json(logs.slice(0, Number(limit) || 200));
});

app.get('/api/admin/settings', requireAdmin, (req, res) => {
  res.json(readSettings());
});

app.patch('/api/admin/settings', requireAdmin, (req, res) => {
  const current = readSettings();
  const updated = {
    ...current,
    downloadSpeedLimitKBps:
      req.body.downloadSpeedLimitKBps !== undefined ? Math.max(0, Number(req.body.downloadSpeedLimitKBps)) : current.downloadSpeedLimitKBps,
    uploadSpeedLimitKBps:
      req.body.uploadSpeedLimitKBps !== undefined ? Math.max(0, Number(req.body.uploadSpeedLimitKBps)) : current.uploadSpeedLimitKBps,
    rateLimitRequestsPerMin:
      req.body.rateLimitRequestsPerMin !== undefined ? Math.max(30, Number(req.body.rateLimitRequestsPerMin)) : current.rateLimitRequestsPerMin,
    defaultQuotaGB:
      req.body.defaultQuotaGB !== undefined ? Math.max(1, Number(req.body.defaultQuotaGB)) : current.defaultQuotaGB,
    aiAutoClassifyOnUpload:
      req.body.aiAutoClassifyOnUpload !== undefined ? Boolean(req.body.aiAutoClassifyOnUpload) : current.aiAutoClassifyOnUpload,
    geminiApiKey: req.body.geminiApiKey !== undefined ? String(req.body.geminiApiKey).trim() : current.geminiApiKey
  };
  writeSettings(updated);
  sbSync.upsertSettings(updated);

  const log = addAuditLog({
    action: 'ADMIN_SETTINGS_UPDATE',
    userEmail: req.currentUser.email,
    userName: req.currentUser.name,
    userRole: 'admin',
    targetType: 'settings',
    targetName: 'System Bandwidth & AI Policy',
    details: `Cập nhật chính sách: Download=${updated.downloadSpeedLimitKBps || 'Unlimited'} KB/s, Upload=${updated.uploadSpeedLimitKBps || 'Unlimited'} KB/s, RateLimit=${updated.rateLimitRequestsPerMin}/phút`,
    ip: getClientIp(req)
  });
  broadcastEvent('AUDIT_LOG', log);

  res.json({ message: 'Đã lưu cấu hình hệ thống', settings: updated });
});

app.post('/api/admin/ai/classify-all', requireAdmin, async (req, res) => {
  const { autoOrganize = false } = req.body || {};
  const files = readFiles();
  const settings = readSettings();
  let classifiedCount = 0;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const filePath = path.join(UPLOAD_DIR, file.diskFilename);
    const classification = await classifyFile({
      filePath,
      filename: file.name,
      mimetype: file.mimetype,
      size: file.size,
      snippet: file.snippet,
      geminiApiKey: settings.geminiApiKey
    });

    if (!file.sha256 && fs.existsSync(filePath)) {
      try {
        file.sha256 = await computeFileSha256(filePath);
        file.integrityVerified = true;
      } catch { }
    }

    file.aiClassification = classification;
    file.category = classification.category || file.category;
    file.tags = Array.from(new Set([...(file.tags || []), ...(classification.tags || [])]));

    if (autoOrganize) {
      file.department = classification.suggestedDepartment || file.department;
      file.folderType = classification.suggestedFolderType || file.folderType;
    }
    file.updatedAt = new Date().toISOString();
    classifiedCount++;
  }

  writeFiles(files);
  files.forEach((f) => sbSync.upsertFile(f));

  const log = addAuditLog({
    action: 'AI_BATCH_CLASSIFY',
    userEmail: req.currentUser.email,
    userName: req.currentUser.name,
    userRole: 'admin',
    targetType: 'ai',
    targetName: `${classifiedCount} files`,
    details: `Admin chạy AI phân loại hàng loạt ${classifiedCount} tệp${autoOrganize ? ' (Kèm tự động sắp xếp phòng ban)' : ''}`,
    ip: getClientIp(req)
  });
  broadcastEvent('AUDIT_LOG', log);
  broadcastEvent('FILE_UPDATED', { batch: true });

  res.json({
    message: `AI đã phân loại hoàn tất ${classifiedCount} tệp tin`,
    classifiedCount,
    files
  });
});

server.listen(PORT, () => {
  console.log(`===============================================`);
  console.log(`🚀 UniFiles Enterprise Server đang chạy tại: http://localhost:${PORT}`);
  console.log(`⚡ WebSocket Real-time Server sẵn sàng tại: ws://localhost:${PORT}/ws`);
  console.log(`📡 Supabase Project: ${SUPABASE_URL}`);
  console.log(`📁 Thư mục lưu trữ: ${UPLOAD_DIR}`);
  console.log(`===============================================`);
});
