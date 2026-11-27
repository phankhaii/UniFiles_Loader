const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { hashPassword } = require('./security');

const DATA_DIR = path.join(__dirname, '..', 'data');
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const CHUNK_DIR = path.join(UPLOAD_DIR, 'chunks');

const FILES_DB = path.join(DATA_DIR, 'files.json');
const USERS_DB = path.join(DATA_DIR, 'users.json');
const FOLDERS_DB = path.join(DATA_DIR, 'folders.json');
const SHARES_DB = path.join(DATA_DIR, 'shares.json');
const LOGS_DB = path.join(DATA_DIR, 'logs.json');
const SETTINGS_DB = path.join(DATA_DIR, 'settings.json');

const DEPARTMENTS = ['Ban Giám Đốc', 'Kỹ Thuật', 'Kế Toán', 'Marketing', 'Nhân Sự'];
const DEFAULT_QUOTA_BYTES = 5 * 1024 * 1024 * 1024; // 5 GB

function ensureDirs() {
  [DATA_DIR, UPLOAD_DIR, CHUNK_DIR].forEach((dir) => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
}

function readJson(filePath, fallback) {
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf8');
      if (!raw.trim()) return fallback;
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error(`Error reading ${path.basename(filePath)}:`, err.message);
  }
  return fallback;
}

function writeJson(filePath, data) {
  ensureDirs();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

const DEFAULT_SETTINGS = {
  downloadSpeedLimitKBps: 0, // 0 = unlimited
  uploadSpeedLimitKBps: 0,   // 0 = unlimited
  rateLimitRequestsPerMin: 300,
  defaultQuotaGB: 5,
  aiAutoClassifyOnUpload: true,
  geminiApiKey: process.env.GEMINI_API_KEY || ''
};

function initUsersIfNeeded() {
  const existing = readJson(USERS_DB, null);
  if (Array.isArray(existing) && existing.length > 0) {
    return existing;
  }

  const defaultUsers = [
    {
      id: uuidv4(),
      username: 'admin',
      email: 'admin@unifiles.corp',
      name: 'Nguyễn Văn Quản Trị (CEO/Admin)',
      role: 'admin',
      department: 'Ban Giám Đốc',
      avatar: '👑',
      quotaBytes: 20 * 1024 * 1024 * 1024, // 20 GB
      active: true,
      passwordHash: hashPassword('admin123'),
      legacyPasswords: ['admin', 'admin123', '123456'],
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      username: 'tech',
      email: 'tech@unifiles.corp',
      name: 'Trần Kỹ Thuật (Senior Dev)',
      role: 'staff',
      department: 'Kỹ Thuật',
      avatar: '💻',
      quotaBytes: DEFAULT_QUOTA_BYTES,
      active: true,
      passwordHash: hashPassword('tech123'),
      legacyPasswords: ['tech123', '123456'],
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      username: 'ketoan',
      email: 'ketoan@unifiles.corp',
      name: 'Lê Thị Kế Toán (Finance)',
      role: 'staff',
      department: 'Kế Toán',
      avatar: '📊',
      quotaBytes: DEFAULT_QUOTA_BYTES,
      active: true,
      passwordHash: hashPassword('ketoan123'),
      legacyPasswords: ['ketoan123', '123456'],
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      username: 'marketing',
      email: 'marketing@unifiles.corp',
      name: 'Phạm Marketing (Lead Growth)',
      role: 'staff',
      department: 'Marketing',
      avatar: '🚀',
      quotaBytes: DEFAULT_QUOTA_BYTES,
      active: true,
      passwordHash: hashPassword('marketing123'),
      legacyPasswords: ['marketing123', '123456'],
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      username: 'hr',
      email: 'hr@unifiles.corp',
      name: 'Hoàng Nhân Sự (HR Manager)',
      role: 'staff',
      department: 'Nhân Sự',
      avatar: '👥',
      quotaBytes: DEFAULT_QUOTA_BYTES,
      active: true,
      passwordHash: hashPassword('hr123'),
      legacyPasswords: ['hr123', '123456'],
      createdAt: new Date().toISOString()
    }
  ];

  writeJson(USERS_DB, defaultUsers);
  return defaultUsers;
}

function initFoldersIfNeeded() {
  const existing = readJson(FOLDERS_DB, null);
  if (Array.isArray(existing) && existing.length > 0) {
    return existing;
  }

  const now = new Date().toISOString();
  const seededFolders = [
    {
      id: 'fld-public-policies',
      name: 'Quy chế & Biểu mẫu',
      parentId: null,
      folderType: 'public',
      department: 'Ban Giám Đốc',
      ownerEmail: 'admin@unifiles.corp',
      createdAt: now,
      updatedAt: now
    },
    {
      id: 'fld-dept-tech-docs',
      name: 'Tài liệu Kiến trúc & API',
      parentId: null,
      folderType: 'department',
      department: 'Kỹ Thuật',
      ownerEmail: 'tech@unifiles.corp',
      createdAt: now,
      updatedAt: now
    },
    {
      id: 'fld-dept-finance-reports',
      name: 'Báo cáo Tài chính 2026',
      parentId: null,
      folderType: 'department',
      department: 'Kế Toán',
      ownerEmail: 'ketoan@unifiles.corp',
      createdAt: now,
      updatedAt: now
    }
  ];

  writeJson(FOLDERS_DB, seededFolders);
  return seededFolders;
}

function initSettingsIfNeeded() {
  const existing = readJson(SETTINGS_DB, null);
  if (existing && typeof existing === 'object') {
    return { ...DEFAULT_SETTINGS, ...existing };
  }
  writeJson(SETTINGS_DB, DEFAULT_SETTINGS);
  return DEFAULT_SETTINGS;
}

function initLogsIfNeeded() {
  const existing = readJson(LOGS_DB, null);
  if (Array.isArray(existing)) return existing;
  const initialLogs = [
    {
      id: uuidv4(),
      timestamp: new Date().toISOString(),
      action: 'SYSTEM_BOOT',
      userEmail: 'system@unifiles.corp',
      userName: 'UniFiles Core Engine',
      userRole: 'system',
      targetType: 'system',
      targetId: 'core',
      targetName: 'UniFiles Enterprise Server',
      details: 'Khởi tạo hệ thống lưu trữ tập trung, WebSocket & AI Engine',
      ip: '127.0.0.1',
      status: 'success'
    }
  ];
  writeJson(LOGS_DB, initialLogs);
  return initialLogs;
}

function addAuditLog(entry) {
  const logs = readJson(LOGS_DB, []);
  const record = {
    id: uuidv4(),
    timestamp: new Date().toISOString(),
    action: entry.action || 'INFO',
    userEmail: entry.userEmail || 'anonymous',
    userName: entry.userName || 'Khách',
    userRole: entry.userRole || 'guest',
    targetType: entry.targetType || 'system',
    targetId: entry.targetId || '',
    targetName: entry.targetName || '',
    details: entry.details || '',
    ip: entry.ip || '127.0.0.1',
    status: entry.status || 'success'
  };
  logs.unshift(record);
  // Keep latest 1000 log entries
  if (logs.length > 1000) logs.length = 1000;
  writeJson(LOGS_DB, logs);
  return record;
}

module.exports = {
  DATA_DIR,
  UPLOAD_DIR,
  CHUNK_DIR,
  DEPARTMENTS,
  DEFAULT_QUOTA_BYTES,
  ensureDirs,
  readFiles: () => readJson(FILES_DB, []),
  writeFiles: (data) => writeJson(FILES_DB, data),
  readUsers: () => initUsersIfNeeded(),
  writeUsers: (data) => writeJson(USERS_DB, data),
  readFolders: () => initFoldersIfNeeded(),
  writeFolders: (data) => writeJson(FOLDERS_DB, data),
  readShares: () => readJson(SHARES_DB, []),
  writeShares: (data) => writeJson(SHARES_DB, data),
  readLogs: () => initLogsIfNeeded(),
  writeLogs: (data) => writeJson(LOGS_DB, data),
  addAuditLog,
  readSettings: () => initSettingsIfNeeded(),
  writeSettings: (data) => writeJson(SETTINGS_DB, { ...DEFAULT_SETTINGS, ...data })
};

