/**
 * Supabase Cloud Sync Service
 * Đồng bộ dữ liệu từ Local JSON Storage lên Supabase PostgreSQL (chạy song song).
 */

function createSupabaseSync(getClient, isReady) {
  const safeRun = async (label, fn) => {
    const supabase = getClient();
    if (!supabase || !isReady()) return { skipped: true };
    try {
      const result = await fn(supabase);
      if (result && result.error) {
        console.warn(`⚠️ Supabase sync [${label}] thất bại:`, result.error.message);
        return { error: result.error };
      }
      return { ok: true, data: result?.data };
    } catch (err) {
      console.warn(`⚠️ Supabase sync [${label}] lỗi:`, err.message);
      return { error: err };
    }
  };

  const mapDepartment = (d) => ({
    id: d.id,
    name: d.name,
    code: d.code || null,
    description: d.description || null,
    created_at: d.createdAt || new Date().toISOString()
  });

  const mapSettings = (s) => ({
    id: 'default',
    download_speed_limit_kbps: Number(s.downloadSpeedLimitKBps) || 0,
    upload_speed_limit_kbps: Number(s.uploadSpeedLimitKBps) || 0,
    rate_limit_requests_per_min: Number(s.rateLimitRequestsPerMin) || 300,
    default_quota_gb: Number(s.defaultQuotaGB) || 5,
    ai_auto_classify_on_upload: s.aiAutoClassifyOnUpload !== false,
    updated_at: new Date().toISOString()
  });

  const mapUser = (u) => ({
    id: u.id,
    username: u.username || u.email.split('@')[0],
    email: u.email,
    name: u.name,
    role: u.role || 'staff',
    department: u.department || 'Kỹ Thuật',
    avatar: u.avatar || null,
    active: u.active !== false,
    storage_quota_bytes: Number(u.quotaBytes) || 5368709120,
    password_hash: u.passwordHash || null,
    created_at: u.createdAt || new Date().toISOString(),
    updated_at: u.passwordChangedAt || new Date().toISOString()
  });

  const mapFolder = (f) => ({
    id: f.id,
    name: f.name,
    parent_id: f.parentId || null,
    folder_type: f.folderType || 'personal',
    department: f.department || 'Kỹ Thuật',
    owner_email: f.ownerEmail || 'admin@unifiles.corp',
    created_at: f.createdAt || new Date().toISOString(),
    updated_at: f.updatedAt || new Date().toISOString()
  });

  const mapFile = (f, validFolderIds = null) => {
    const folderId = f.folderId && (!validFolderIds || validFolderIds.has(f.folderId)) ? f.folderId : null;
    return {
      id: f.id,
      name: f.name,
      disk_filename: f.diskFilename || null,
      mimetype: f.mimetype || null,
      category: f.category || 'document',
      size: Number(f.size) || 0,
      folder_type: f.folderType || 'personal',
      folder_id: folderId,
      department: f.department || 'Kỹ Thuật',
      uploader_email: f.uploaderEmail || 'admin@unifiles.corp',
      uploader_name: f.uploaderName || null,
      uploader_role: f.uploaderRole || 'staff',
      sha256: f.sha256 || null,
      integrity_verified: f.integrityVerified !== false,
      ai_topic: f.aiClassification?.aiTopic || null,
      ai_sensitivity: f.aiClassification?.sensitivity || null,
      ai_confidence: f.aiClassification?.confidence != null ? Math.round(Number(f.aiClassification.confidence)) : null,
      ai_summary: f.aiClassification?.summary || null,
      tags: Array.isArray(f.tags) ? f.tags : [],
      is_favorite: Boolean(f.isFavorite),
      share_token: f.shareToken || null,
      download_count: Number(f.downloadCount) || 0,
      created_at: f.createdAt || new Date().toISOString(),
      updated_at: f.updatedAt || new Date().toISOString()
    };
  };

  const mapShare = (s) => ({
    id: s.id,
    file_id: s.fileId,
    token: s.token,
    visibility: s.visibility || 'public',
    password_hash: s.passwordHash || null,
    max_downloads: Number(s.maxDownloads) || 0,
    download_count: Number(s.downloadCount) || 0,
    expires_at: s.expiresAt || null,
    revoked: Boolean(s.revoked),
    created_by: s.createdBy || 'admin@unifiles.corp',
    created_at: s.createdAt || new Date().toISOString()
  });

  const mapLog = (l) => ({
    id: l.id,
    action: l.action,
    user_email: l.userEmail || null,
    user_name: l.userName || null,
    user_role: l.userRole || null,
    target_type: l.targetType || null,
    target_id: l.targetId ? String(l.targetId) : null,
    target_name: l.targetName || null,
    details: l.details || null,
    ip: l.ip || null,
    status: l.status || 'success',
    created_at: l.timestamp || l.createdAt || new Date().toISOString()
  });

  const sortFoldersTopologically = (folders) => {
    const byId = new Map(folders.map((f) => [f.id, f]));
    const visited = new Set();
    const sorted = [];
    const visit = (f) => {
      if (!f || visited.has(f.id)) return;
      visited.add(f.id);
      if (f.parentId && byId.has(f.parentId)) {
        visit(byId.get(f.parentId));
      }
      sorted.push(f);
    };
    folders.forEach(visit);
    return sorted;
  };

  return {
    upsertUser: (user) =>
      safeRun(`upsertUser:${user.email}`, (sb) =>
        sb.from('company_users').upsert([mapUser(user)], { onConflict: 'email' })
      ),

    deleteUser: (user) =>
      safeRun(`deleteUser:${user.email || user.id}`, (sb) =>
        sb.from('company_users').delete().eq('email', user.email)
      ),

    upsertFolder: (folder) =>
      safeRun(`upsertFolder:${folder.id}`, (sb) =>
        sb.from('folders').upsert([mapFolder(folder)], { onConflict: 'id' })
      ),

    deleteFolders: (ids) => {
      if (!ids || ids.length === 0) return Promise.resolve({ skipped: true });
      return safeRun(`deleteFolders:${ids.length}`, (sb) =>
        sb.from('folders').delete().in('id', ids)
      );
    },

    upsertFile: (file) =>
      safeRun(`upsertFile:${file.id}`, (sb) =>
        sb.from('files').upsert([mapFile(file)], { onConflict: 'id' })
      ),

    deleteFile: (id) =>
      safeRun(`deleteFile:${id}`, (sb) =>
        sb.from('files').delete().eq('id', id)
      ),

    upsertShare: (share) =>
      safeRun(`upsertShare:${share.id}`, (sb) =>
        sb.from('shares').upsert([mapShare(share)], { onConflict: 'id' })
      ),

    deleteShare: (id) =>
      safeRun(`deleteShare:${id}`, (sb) =>
        sb.from('shares').delete().eq('id', id)
      ),

    insertAuditLog: (log) =>
      safeRun(`insertAuditLog:${log.action}`, (sb) =>
        sb.from('audit_logs').upsert([mapLog(log)], { onConflict: 'id' })
      ),

    upsertSettings: (settings) =>
      safeRun('upsertSettings:default', (sb) =>
        sb.from('system_settings').upsert([mapSettings(settings)], { onConflict: 'id' })
      ),

    syncAllToSupabase: async ({ departments = [], users = [], folders = [], files = [], shares = [], logs = [], settings = null }) => {
      const supabase = getClient();
      if (!supabase || !isReady()) return { skipped: true };

      const summary = { departments: 0, users: 0, folders: 0, files: 0, shares: 0, logs: 0, settings: 0, errors: [] };

      if (departments.length > 0) {
        const res = await safeRun('syncAll:departments', (sb) =>
          sb.from('departments').upsert(departments.map(mapDepartment), { onConflict: 'name' })
        );
        if (res.error) summary.errors.push(`departments: ${res.error.message}`);
        else summary.departments = departments.length;
      }

      if (users.length > 0) {
        const res = await safeRun('syncAll:company_users', (sb) =>
          sb.from('company_users').upsert(users.map(mapUser), { onConflict: 'email' })
        );
        if (res.error) summary.errors.push(`company_users: ${res.error.message}`);
        else summary.users = users.length;
      }

      const validFolderIds = new Set(folders.map((f) => f.id));
      if (folders.length > 0) {
        const orderedFolders = sortFoldersTopologically(folders);
        for (const f of orderedFolders) {
          const res = await safeRun(`syncAll:folder:${f.id}`, (sb) =>
            sb.from('folders').upsert([mapFolder(f)], { onConflict: 'id' })
          );
          if (res.error) summary.errors.push(`folders(${f.id}): ${res.error.message}`);
          else summary.folders += 1;
        }
      }

      const validFileIds = new Set(files.map((f) => f.id));
      if (files.length > 0) {
        const res = await safeRun('syncAll:files', (sb) =>
          sb.from('files').upsert(files.map((f) => mapFile(f, validFolderIds)), { onConflict: 'id' })
        );
        if (res.error) summary.errors.push(`files: ${res.error.message}`);
        else summary.files = files.length;
      }

      const validShares = shares.filter((s) => validFileIds.has(s.fileId));
      if (validShares.length > 0) {
        const res = await safeRun('syncAll:shares', (sb) =>
          sb.from('shares').upsert(validShares.map(mapShare), { onConflict: 'token' })
        );
        if (res.error) summary.errors.push(`shares: ${res.error.message}`);
        else summary.shares = validShares.length;
      }

      if (logs.length > 0) {
        const recentLogs = logs.slice(0, 200);
        const res = await safeRun('syncAll:audit_logs', (sb) =>
          sb.from('audit_logs').upsert(recentLogs.map(mapLog), { onConflict: 'id' })
        );
        if (res.error) summary.errors.push(`audit_logs: ${res.error.message}`);
        else summary.logs = recentLogs.length;
      }

      if (settings) {
        const res = await safeRun('syncAll:system_settings', (sb) =>
          sb.from('system_settings').upsert([mapSettings(settings)], { onConflict: 'id' })
        );
        if (res.error) summary.errors.push(`system_settings: ${res.error.message}`);
        else summary.settings = 1;
      }

      if (summary.errors.length === 0) {
        console.log(
          `☁️  Supabase Sync hoàn tất: ${summary.departments} departments, ${summary.users} users, ${summary.folders} folders, ${summary.files} files, ${summary.shares} shares, ${summary.logs} logs.`
        );
      } else {
        console.warn('⚠️ Supabase Sync có một số lỗi:', summary.errors.join(' | '));
      }

      return summary;
    }
  };
}

module.exports = { createSupabaseSync };

