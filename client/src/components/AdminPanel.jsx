import React, { useState, useEffect, useCallback } from 'react';
import {
  Tabs,
  Table,
  Tag,
  Progress,
  Button,
  Modal,
  Input,
  InputNumber,
  Select,
  Switch,
  Popconfirm,
  Tooltip,
  Badge,
  message,
  Card,
  Alert
} from 'antd';
import {
  DashboardOutlined,
  TeamOutlined,
  ShareAltOutlined,
  ThunderboltOutlined,
  AuditOutlined,
  RobotOutlined,
  PlusOutlined,
  StopOutlined,
  ReloadOutlined,
  CheckCircleFilled,
  LockOutlined,
  UnlockOutlined,
  DeleteOutlined,
  EditOutlined,
  DownloadOutlined,
  SafetyCertificateOutlined,
  KeyOutlined
} from '@ant-design/icons';
import axios from 'axios';
import { formatBytes, formatDate } from '../utils/fileHelpers';

export default function AdminPanel({
  activeTab,
  onTabChange,
  authHeaders,
  liveMetrics,
  liveLogs,
  onFilesUpdated,
  onBackToDrive
}) {
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [shares, setShares] = useState([]);
  const [logs, setLogs] = useState([]);
  const [files, setFiles] = useState([]);
  const [settings, setSettings] = useState({
    downloadSpeedLimitKBps: 0,
    uploadSpeedLimitKBps: 0,
    rateLimitRequestsPerMin: 300,
    defaultQuotaGB: 5,
    aiAutoClassifyOnUpload: true,
    geminiApiKey: ''
  });
  const [loading, setLoading] = useState(false);

  // User Create/Edit Modal
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState({
    email: '',
    username: '',
    name: '',
    role: 'staff',
    department: 'Kỹ Thuật',
    quotaGB: 5,
    password: ''
  });

  // Logs filter
  const [logActionFilter, setLogActionFilter] = useState('all');
  const [logSearch, setLogSearch] = useState('');

  // AI batch state
  const [aiRunning, setAiRunning] = useState(false);
  const [autoOrganizeAi, setAutoOrganizeAi] = useState(false);

  const fetchOverview = useCallback(async () => {
    try {
      const res = await axios.get('/api/admin/overview', { headers: authHeaders });
      setOverview(res.data);
      if (res.data?.settings) setSettings(res.data.settings);
    } catch (err) {
      message.error(err.response?.data?.error || 'Không tải được tổng quan Admin');
    }
  }, [authHeaders]);

  const fetchUsers = useCallback(async () => {
    try {
      const res = await axios.get('/api/admin/users', { headers: authHeaders });
      setUsers(res.data);
    } catch {}
  }, [authHeaders]);

  const fetchShares = useCallback(async () => {
    try {
      const res = await axios.get('/api/admin/shares', { headers: authHeaders });
      setShares(res.data);
    } catch {}
  }, [authHeaders]);

  const fetchLogs = useCallback(async () => {
    try {
      const res = await axios.get('/api/admin/logs', {
        headers: authHeaders,
        params: { action: logActionFilter, search: logSearch, limit: 200 }
      });
      setLogs(res.data);
    } catch {}
  }, [authHeaders, logActionFilter, logSearch]);

  const fetchAllFiles = useCallback(async () => {
    try {
      const res = await axios.get('/api/files', { headers: authHeaders });
      setFiles(res.data);
    } catch {}
  }, [authHeaders]);

  const refreshActiveTab = useCallback(async () => {
    setLoading(true);
    await Promise.all([fetchOverview(), fetchUsers(), fetchShares(), fetchLogs(), fetchAllFiles()]);
    setLoading(false);
  }, [fetchOverview, fetchUsers, fetchShares, fetchLogs, fetchAllFiles]);

  useEffect(() => {
    let cancelled = false;
    async function initLoad() {
      if (cancelled) return;
      await Promise.all([fetchOverview(), fetchUsers(), fetchShares(), fetchLogs(), fetchAllFiles()]);
    }
    initLoad();
    return () => {
      cancelled = true;
    };
  }, [fetchOverview, fetchUsers, fetchShares, fetchLogs, fetchAllFiles]);

  // Merge real-time WS logs into log table
  const mergedLogs = React.useMemo(() => {
    if (!liveLogs || liveLogs.length === 0) return logs;
    const existingIds = new Set(logs.map((l) => l.id));
    const fresh = liveLogs.filter((l) => !existingIds.has(l.id));
    return [...fresh, ...logs].slice(0, 250);
  }, [liveLogs, logs]);

  const hw = liveMetrics || overview?.hardware || {};

  // User CRUD
  const openCreateUser = () => {
    setEditingUser(null);
    setUserForm({
      email: '',
      username: '',
      name: '',
      role: 'staff',
      department: 'Kỹ Thuật',
      quotaGB: settings.defaultQuotaGB || 5,
      password: ''
    });
    setUserModalOpen(true);
  };

  const openEditUser = (u) => {
    setEditingUser(u);
    setUserForm({
      email: u.email,
      username: u.username || u.email.split('@')[0],
      name: u.name,
      role: u.role,
      department: u.department,
      quotaGB: Number(((u.quotaBytes || 5 * 1024 ** 3) / 1024 ** 3).toFixed(1)),
      password: ''
    });
    setUserModalOpen(true);
  };

  const handleSaveUser = async () => {
    try {
      if (editingUser) {
        await axios.patch(`/api/admin/users/${editingUser.id}`, userForm, { headers: authHeaders });
        message.success('Đã cập nhật tài khoản & Quota');
      } else {
        if (!userForm.email || !userForm.name) {
          message.error('Vui lòng nhập Email và Họ tên');
          return;
        }
        await axios.post(
          '/api/admin/users',
          { ...userForm, password: userForm.password || '123456' },
          { headers: authHeaders }
        );
        message.success('Đã tạo tài khoản nhân viên mới');
      }
      setUserModalOpen(false);
      fetchUsers();
      fetchOverview();
    } catch (err) {
      message.error(err.response?.data?.error || 'Lỗi lưu tài khoản');
    }
  };

  const handleToggleUserActive = async (u) => {
    try {
      await axios.patch(`/api/admin/users/${u.id}`, { active: u.active === false }, { headers: authHeaders });
      message.success(u.active === false ? `Đã mở khóa ${u.email}` : `Đã khóa ${u.email}`);
      fetchUsers();
    } catch (err) {
      message.error(err.response?.data?.error || 'Không thể cập nhật trạng thái');
    }
  };

  const handleDeleteUser = async (u) => {
    try {
      await axios.delete(`/api/admin/users/${u.id}`, { headers: authHeaders });
      message.success(`Đã xóa tài khoản ${u.email}`);
      fetchUsers();
    } catch (err) {
      message.error(err.response?.data?.error || 'Không thể xóa tài khoản');
    }
  };

  // Share Revoke
  const handleRevokeShare = async (shareId) => {
    try {
      await axios.post(`/api/admin/shares/${shareId}/revoke`, {}, { headers: authHeaders });
      message.success('Đã thu hồi liên kết chia sẻ');
      fetchShares();
      fetchOverview();
    } catch (err) {
      message.error(err.response?.data?.error || 'Lỗi thu hồi liên kết');
    }
  };

  // Save Settings (Bandwidth, Rate Limit, AI)
  const handleSaveSettings = async () => {
    try {
      const res = await axios.patch('/api/admin/settings', settings, { headers: authHeaders });
      setSettings(res.data.settings);
      message.success('Đã áp dụng cấu hình băng thông, bảo mật & AI ngay lập tức!');
      fetchOverview();
    } catch (err) {
      message.error(err.response?.data?.error || 'Không thể lưu cấu hình');
    }
  };

  // Batch AI Classify
  const handleRunBatchAi = async () => {
    setAiRunning(true);
    try {
      const res = await axios.post(
        '/api/admin/ai/classify-all',
        { autoOrganize: autoOrganizeAi },
        { headers: authHeaders }
      );
      message.success(res.data.message);
      await Promise.all([fetchAllFiles(), fetchOverview(), fetchLogs()]);
      if (onFilesUpdated) onFilesUpdated();
    } catch (err) {
      message.error(err.response?.data?.error || 'Lỗi chạy AI phân loại');
    } finally {
      setAiRunning(false);
    }
  };

  const handleExportLogs = () => {
    const blob = new Blob([JSON.stringify(mergedLogs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `unifiles-audit-logs-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const departments = ['Ban Giám Đốc', 'Kỹ Thuật', 'Kế Toán', 'Marketing', 'Nhân Sự'];

  return (
    <div style={{ paddingBottom: 32 }}>
      {/* Admin Top Banner */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 20,
          padding: '16px 20px',
          backgroundColor: '#FFFFFF',
          borderRadius: 12,
          border: '1px solid #E2E8F0'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Tag color="red" style={{ fontWeight: 700, margin: 0 }}>ADMIN CONSOLE</Tag>
            <h1 className="text-h1" style={{ margin: 0, fontSize: 20 }}>
              Trung tâm Quản trị Hệ thống UniFiles
            </h1>
          </div>
          <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 4 }}>
            Giám sát tài nguyên phần cứng Real-time • Quản lý Quota & User • Kiểm soát Băng thông • Thu hồi Link • Audit Log • Trợ lý AI
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn-secondary-custom" onClick={refreshActiveTab} disabled={loading}>
            <ReloadOutlined spin={loading} />
            <span>Làm mới</span>
          </button>
          <button className="btn-primary-custom" onClick={onBackToDrive}>
            <span>Quay lại Kho lưu trữ</span>
          </button>
        </div>
      </div>

      <Tabs
        activeKey={activeTab}
        onChange={onTabChange}
        type="card"
        items={[
          {
            key: 'overview',
            label: (
              <span><DashboardOutlined /> Tổng quan & Tài nguyên</span>
            ),
            children: (
              <div>
                {/* Hardware Telemetry Cards */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: 16,
                    marginBottom: 20
                  }}
                >
                  <Card size="small" style={{ borderRadius: 12, borderColor: '#E2E8F0' }}>
                    <div style={{ fontSize: 12, color: '#64748B', marginBottom: 4 }}>CPU Server ({hw.cpuCores || 0} nhân)</div>
                    <div style={{ fontSize: 24, fontWeight: 700, color: (hw.cpuPercent || 0) > 80 ? '#DC2626' : '#0F172A' }}>
                      {hw.cpuPercent || 0}%
                    </div>
                    <Progress percent={hw.cpuPercent || 0} showInfo={false} size="small" strokeColor={(hw.cpuPercent || 0) > 80 ? '#DC2626' : '#2563EB'} />
                    <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 4 }}>{hw.hostname || 'localhost'} • Real-time</div>
                  </Card>

                  <Card size="small" style={{ borderRadius: 12, borderColor: '#E2E8F0' }}>
                    <div style={{ fontSize: 12, color: '#64748B', marginBottom: 4 }}>Bộ nhớ RAM</div>
                    <div style={{ fontSize: 24, fontWeight: 700, color: '#0F172A' }}>
                      {hw.memPercent || 0}%
                    </div>
                    <Progress percent={hw.memPercent || 0} showInfo={false} size="small" strokeColor="#7C3AED" />
                    <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 4 }}>
                      {formatBytes(hw.memUsedBytes || 0)} / {formatBytes(hw.memTotalBytes || 0)}
                    </div>
                  </Card>

                  <Card size="small" style={{ borderRadius: 12, borderColor: '#E2E8F0' }}>
                    <div style={{ fontSize: 12, color: '#64748B', marginBottom: 4 }}>Lưu lượng mạng I/O & WebSocket</div>
                    <div style={{ fontSize: 24, fontWeight: 700, color: '#0D9488' }}>
                      {formatBytes(hw.throughputBytesPerSec || 0)}/s
                    </div>
                    <div style={{ fontSize: 12, color: '#475569', marginTop: 8 }}>
                      <Badge status="processing" color="#16A34A" text={`${hw.wsClients || 0} phiên WebSocket đang kết nối`} />
                    </div>
                  </Card>

                  <Card size="small" style={{ borderRadius: 12, borderColor: '#E2E8F0' }}>
                    <div style={{ fontSize: 12, color: '#64748B', marginBottom: 4 }}>Kho lưu trữ & AI</div>
                    <div style={{ fontSize: 24, fontWeight: 700, color: '#2563EB' }}>
                      {formatBytes(overview?.summary?.totalStorageBytes || 0)}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#475569', marginTop: 8 }}>
                      {overview?.summary?.totalFiles || 0} tệp • {overview?.summary?.aiClassifiedCount || 0} tệp đã phân loại AI
                    </div>
                  </Card>
                </div>

                {/* Department Storage & AI Topic Summary */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
                  <Card title="Phân bổ dung lượng theo Phòng ban" size="small" style={{ borderRadius: 12 }}>
                    {overview?.byDepartment &&
                      Object.entries(overview.byDepartment).map(([dept, info]) => {
                        const pct = overview.summary.totalStorageBytes
                          ? Math.round((info.bytes / overview.summary.totalStorageBytes) * 100)
                          : 0;
                        return (
                          <div key={dept} style={{ marginBottom: 12 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                              <span style={{ fontWeight: 600 }}>{dept}</span>
                              <span style={{ color: '#64748B' }}>
                                {info.count} tệp ({formatBytes(info.bytes)})
                              </span>
                            </div>
                            <Progress percent={pct} size="small" strokeColor="#2563EB" />
                          </div>
                        );
                      })}
                  </Card>

                  <Card title="Thống kê phân loại chủ đề AI & Chỉ số hệ thống" size="small" style={{ borderRadius: 12 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                      {overview?.byAiTopic &&
                        Object.entries(overview.byAiTopic).map(([topic, count]) => (
                          <Tag key={topic} color="blue" style={{ padding: '4px 10px', fontSize: 12.5 }}>
                            🤖 {topic}: <b>{count}</b>
                          </Tag>
                        ))}
                    </div>

                    <div style={{ borderTop: '1px solid #F1F5F9', paddingTop: 12, fontSize: 13, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div>Tổng người dùng: <b>{overview?.summary?.totalUsers || 0}</b></div>
                      <div>Link chia sẻ hoạt động: <b>{overview?.summary?.activeShares || 0}</b></div>
                      <div>Tổng lượt tải: <b>{overview?.summary?.totalDownloads || 0}</b></div>
                      <div>Số bản ghi Audit Log: <b>{overview?.summary?.totalLogs || 0}</b></div>
                    </div>
                  </Card>
                </div>
              </div>
            )
          },
          {
            key: 'users',
            label: (
              <span><TeamOutlined /> Người dùng & Quota ({users.length})</span>
            ),
            children: (
              <Card
                size="small"
                style={{ borderRadius: 12 }}
                title="Quản lý Tài khoản, Phân quyền RBAC & Hạn mức Dung lượng (Quota)"
                extra={
                  <Button type="primary" icon={<PlusOutlined />} onClick={openCreateUser}>
                    Thêm tài khoản
                  </Button>
                }
              >
                <Table
                  dataSource={users}
                  rowKey="id"
                  pagination={{ pageSize: 8 }}
                  columns={[
                    {
                      title: 'Người dùng',
                      key: 'name',
                      render: (_, u) => (
                        <div>
                          <div style={{ fontWeight: 600, color: '#0F172A' }}>{u.avatar} {u.name}</div>
                          <div style={{ fontSize: 12, color: '#64748B' }}>{u.email} (user: {u.username || u.email.split('@')[0]})</div>
                        </div>
                      )
                    },
                    {
                      title: 'Vai trò & Phòng ban',
                      key: 'role',
                      render: (_, u) => (
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <Tag color={u.role === 'admin' ? 'red' : 'blue'}>{u.role === 'admin' ? 'ADMIN' : 'STAFF'}</Tag>
                          <Tag>{u.department}</Tag>
                        </div>
                      )
                    },
                    {
                      title: 'Dung lượng / Quota',
                      key: 'quota',
                      width: 220,
                      render: (_, u) => {
                        const pct = u.quotaBytes ? Math.min(100, Math.round((u.usedBytes / u.quotaBytes) * 100)) : 0;
                        return (
                          <div>
                            <div style={{ fontSize: 12, marginBottom: 2 }}>
                              <b>{formatBytes(u.usedBytes || 0)}</b> / {formatBytes(u.quotaBytes || 0)} ({u.fileCount || 0} tệp)
                            </div>
                            <Progress percent={pct} size="small" status={pct >= 85 ? 'exception' : 'normal'} />
                          </div>
                        );
                      }
                    },
                    {
                      title: 'Trạng thái',
                      key: 'active',
                      render: (_, u) =>
                        u.active !== false ? <Tag color="green">Hoạt động</Tag> : <Tag color="default">Đã khóa</Tag>
                    },
                    {
                      title: 'Thao tác',
                      key: 'actions',
                      align: 'right',
                      render: (_, u) => (
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                          <Tooltip title="Sửa quyền / Quota / Mật khẩu">
                            <Button size="small" icon={<EditOutlined />} onClick={() => openEditUser(u)} />
                          </Tooltip>
                          <Tooltip title={u.active === false ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}>
                            <Button
                              size="small"
                              icon={u.active === false ? <UnlockOutlined /> : <LockOutlined />}
                              onClick={() => handleToggleUserActive(u)}
                              disabled={u.email === 'admin@unifiles.corp'}
                            />
                          </Tooltip>
                          <Popconfirm
                            title={`Xóa tài khoản ${u.email}?`}
                            onConfirm={() => handleDeleteUser(u)}
                            disabled={u.email === 'admin@unifiles.corp'}
                          >
                            <Button size="small" danger icon={<DeleteOutlined />} disabled={u.email === 'admin@unifiles.corp'} />
                          </Popconfirm>
                        </div>
                      )
                    }
                  ]}
                />
              </Card>
            )
          },
          {
            key: 'shares',
            label: (
              <span><ShareAltOutlined /> Quản lý Chia sẻ ({shares.length})</span>
            ),
            children: (
              <Card size="small" style={{ borderRadius: 12 }} title="Kiểm soát & Thu hồi Liên kết Chia sẻ (Signed URLs)">
                <Table
                  dataSource={shares}
                  rowKey="id"
                  pagination={{ pageSize: 8 }}
                  columns={[
                    {
                      title: 'Tệp tin chia sẻ',
                      key: 'fileName',
                      render: (_, s) => (
                        <div>
                          <div style={{ fontWeight: 600 }}>{s.fileName}</div>
                          <div style={{ fontSize: 11.5, color: '#64748B', fontFamily: 'monospace' }}>
                            Token: {s.token} • Tạo bởi: {s.createdBy}
                          </div>
                        </div>
                      )
                    },
                    {
                      title: 'Bảo mật & Giới hạn',
                      key: 'sec',
                      render: (_, s) => (
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                          <Tag color={s.visibility === 'public' ? 'cyan' : 'purple'}>
                            {s.visibility === 'public' ? 'Công khai' : 'Nội bộ'}
                          </Tag>
                          {s.hasPassword && <Tag color="orange">Có mật khẩu</Tag>}
                          <Tag>
                            Tải: {s.downloadCount}/{s.maxDownloads > 0 ? s.maxDownloads : '∞'}
                          </Tag>
                        </div>
                      )
                    },
                    {
                      title: 'Hết hạn',
                      dataIndex: 'expiresAt',
                      render: (v) => (v ? formatDate(v) : 'Không giới hạn')
                    },
                    {
                      title: 'Trạng thái',
                      key: 'status',
                      render: (_, s) =>
                        s.isValid ? <Tag color="green">Đang hoạt động</Tag> : <Tag color="red">{s.statusReason}</Tag>
                    },
                    {
                      title: 'Thao tác',
                      key: 'actions',
                      align: 'right',
                      render: (_, s) => (
                        <Popconfirm
                          title="Thu hồi liên kết này ngay lập tức?"
                          onConfirm={() => handleRevokeShare(s.id)}
                          disabled={s.revoked}
                        >
                          <Button size="small" danger icon={<StopOutlined />} disabled={s.revoked}>
                            {s.revoked ? 'Đã thu hồi' : 'Thu hồi link'}
                          </Button>
                        </Popconfirm>
                      )
                    }
                  ]}
                />
              </Card>
            )
          },
          {
            key: 'bandwidth',
            label: (
              <span><ThunderboltOutlined /> Băng thông & Bảo mật</span>
            ),
            children: (
              <Card size="small" style={{ borderRadius: 12 }} title="Cấu hình Kiểm soát Băng thông (Throttling), Rate Limit & AI Engine">
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}>
                      Giới hạn tốc độ Tải xuống (Download KB/s)
                    </label>
                    <InputNumber
                      min={0}
                      max={102400}
                      step={128}
                      value={settings.downloadSpeedLimitKBps}
                      onChange={(v) => setSettings((s) => ({ ...s, downloadSpeedLimitKBps: v || 0 }))}
                      style={{ width: '100%' }}
                      addonAfter="KB/s (0 = Không giới hạn)"
                    />
                    <div style={{ fontSize: 12, color: '#64748B', marginTop: 4 }}>
                      Áp dụng Bandwidth Throttling trên luồng Stream tải về để tránh nghẽn mạng.
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}>
                      Giới hạn tốc độ Tải lên (Upload Chunk KB/s)
                    </label>
                    <InputNumber
                      min={0}
                      max={102400}
                      step={128}
                      value={settings.uploadSpeedLimitKBps}
                      onChange={(v) => setSettings((s) => ({ ...s, uploadSpeedLimitKBps: v || 0 }))}
                      style={{ width: '100%' }}
                      addonAfter="KB/s (0 = Không giới hạn)"
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}>
                      Rate Limit API (Số request / phút / IP)
                    </label>
                    <InputNumber
                      min={30}
                      max={5000}
                      step={50}
                      value={settings.rateLimitRequestsPerMin}
                      onChange={(v) => setSettings((s) => ({ ...s, rateLimitRequestsPerMin: v || 300 }))}
                      style={{ width: '100%' }}
                      addonAfter="req/phút"
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}>
                      Hạn mức mặc định tài khoản mới (GB)
                    </label>
                    <InputNumber
                      min={1}
                      max={500}
                      value={settings.defaultQuotaGB}
                      onChange={(v) => setSettings((s) => ({ ...s, defaultQuotaGB: v || 5 }))}
                      style={{ width: '100%' }}
                      addonAfter="GB"
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}>
                      Tự động chạy AI phân loại khi tải file lên
                    </label>
                    <Switch
                      checked={settings.aiAutoClassifyOnUpload}
                      onChange={(checked) => setSettings((s) => ({ ...s, aiAutoClassifyOnUpload: checked }))}
                      checkedChildren="BẬT"
                      unCheckedChildren="TẮT"
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}>
                      <KeyOutlined /> Google Gemini API Key
                    </label>
                    <Input.Password
                      placeholder="Để trống sẽ dùng UniFiles AI Semantic Engine tích hợp sẵn"
                      value={settings.geminiApiKey}
                      onChange={(e) => setSettings((s) => ({ ...s, geminiApiKey: e.target.value }))}
                    />
                  </div>
                </div>

                <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end' }}>
                  <Button type="primary" icon={<CheckCircleFilled />} onClick={handleSaveSettings}>
                    Lưu & Áp dụng chính sách ngay
                  </Button>
                </div>
              </Card>
            )
          },
          {
            key: 'logs',
            label: (
              <span><AuditOutlined /> Nhật ký Hệ thống ({mergedLogs.length})</span>
            ),
            children: (
              <Card
                size="small"
                style={{ borderRadius: 12 }}
                title="Nhật ký Hệ thống & Audit Security"
                extra={
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <Input
                      placeholder="Tìm theo user, file, chi tiết..."
                      value={logSearch}
                      onChange={(e) => setLogSearch(e.target.value)}
                      style={{ width: 200 }}
                      allowClear
                    />
                    <Select
                      value={logActionFilter}
                      onChange={setLogActionFilter}
                      style={{ width: 170 }}
                      options={[
                        { value: 'all', label: 'Tất cả hành động' },
                        { value: 'LOGIN', label: 'Đăng nhập (LOGIN)' },
                        { value: 'LOGIN_FAILED', label: 'Đăng nhập lỗi' },
                        { value: 'UPLOAD', label: 'Tải lên (UPLOAD)' },
                        { value: 'DOWNLOAD', label: 'Tải xuống (DOWNLOAD)' },
                        { value: 'SHARE_CREATE', label: 'Tạo Share Link' },
                        { value: 'SHARE_REVOKE', label: 'Thu hồi Share' },
                        { value: 'AI_CLASSIFY', label: 'AI Phân loại' },
                        { value: 'FILE_DELETE', label: 'Xóa tệp' }
                      ]}
                    />
                    <Button icon={<DownloadOutlined />} onClick={handleExportLogs}>
                      Xuất JSON
                    </Button>
                  </div>
                }
              >
                <Table
                  dataSource={mergedLogs}
                  rowKey="id"
                  size="small"
                  pagination={{ pageSize: 10 }}
                  columns={[
                    {
                      title: 'Thời gian',
                      dataIndex: 'timestamp',
                      width: 150,
                      render: (t) => <span style={{ fontSize: 12 }}>{formatDate(t)}</span>
                    },
                    {
                      title: 'Hành động',
                      dataIndex: 'action',
                      width: 150,
                      render: (act, r) => (
                        <Tag color={r.status === 'warning' ? 'red' : act.includes('AI') ? 'purple' : act.includes('ADMIN') ? 'volcano' : 'blue'}>
                          {act}
                        </Tag>
                      )
                    },
                    {
                      title: 'Người thực hiện',
                      key: 'user',
                      width: 190,
                      render: (_, r) => (
                        <div style={{ fontSize: 12 }}>
                          <div style={{ fontWeight: 600 }}>{r.userName}</div>
                          <div style={{ color: '#64748B' }}>{r.userEmail} • {r.ip}</div>
                        </div>
                      )
                    },
                    {
                      title: 'Chi tiết sự kiện',
                      dataIndex: 'details',
                      render: (d) => <span style={{ fontSize: 12.5 }}>{d}</span>
                    }
                  ]}
                />
              </Card>
            )
          },
          {
            key: 'ai',
            label: (
              <span><RobotOutlined /> AI Phân loại File</span>
            ),
            children: (
              <Card
                size="small"
                style={{ borderRadius: 12 }}
                title="Trợ lý AI Tự động Phân loại, Gắn thẻ & Đánh giá Bảo mật Kho Dữ liệu"
                extra={
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ fontSize: 12.5, color: '#475569' }}>
                      Tự sắp xếp lại phòng ban theo AI:
                      <Switch
                        size="small"
                        checked={autoOrganizeAi}
                        onChange={setAutoOrganizeAi}
                        style={{ marginLeft: 8 }}
                      />
                    </span>
                    <Button
                      type="primary"
                      icon={<RobotOutlined />}
                      loading={aiRunning}
                      onClick={handleRunBatchAi}
                    >
                      Quét & Phân loại toàn bộ ({files.length} tệp)
                    </Button>
                  </div>
                }
              >
                <Table
                  dataSource={files}
                  rowKey="id"
                  size="small"
                  pagination={{ pageSize: 8 }}
                  columns={[
                    {
                      title: 'Tên tệp & SHA-256',
                      key: 'name',
                      width: 220,
                      render: (_, f) => {
                        const displayName =
                          f.name && f.name.length > 24 ? `${f.name.slice(0, 24)}...` : f.name;
                        return (
                          <div>
                            <Tooltip title={f.name}>
                              <div style={{ fontWeight: 600, color: '#0F172A' }}>{displayName}</div>
                            </Tooltip>
                            <div style={{ fontSize: 11, color: '#64748B', fontFamily: 'monospace' }}>
                              {f.sha256 ? (
                                <span style={{ color: '#16A34A' }}>
                                  <SafetyCertificateOutlined /> SHA-256: {f.sha256.slice(0, 16)}...
                                </span>
                              ) : (
                                'Chưa tính SHA-256'
                              )}
                            </div>
                          </div>
                        );
                      }
                    },
                    {
                      title: 'Chủ đề AI & Độ tin cậy',
                      key: 'topic',
                      width: 200,
                      render: (_, f) =>
                        f.aiClassification ? (
                          <div>
                            <Tag color="geekblue">🤖 {f.aiClassification.aiTopic}</Tag>
                            <Tag color="green">{f.aiClassification.confidence}%</Tag>
                          </div>
                        ) : (
                          <Tag color="default">Chưa phân loại</Tag>
                        )
                    },
                    {
                      title: 'Độ bảo mật',
                      key: 'sens',
                      width: 100,
                      render: (_, f) => {
                        const s = f.aiClassification?.sensitivity;
                        if (!s) return '--';
                        const color = s === 'Tuyệt mật' ? 'red' : s === 'Bảo mật' ? 'orange' : s === 'Công khai' ? 'green' : 'blue';
                        return <Tag color={color}>{s}</Tag>;
                      }
                    },
                    {
                      title: 'Phòng ban hiện tại / Đề xuất AI',
                      key: 'dept',
                      width: 250,
                      onHeaderCell: () => ({ style: { whiteSpace: 'nowrap' } }),
                      render: (_, f) => (
                        <div style={{ fontSize: 12 }}>
                          <div>Hiện tại: <b>{f.department}</b></div>
                          {f.aiClassification?.suggestedDepartment && (
                            <div style={{ color: '#2563EB' }}>Đề xuất AI: <b>{f.aiClassification.suggestedDepartment}</b></div>
                          )}
                        </div>
                      )
                    },
                    {
                      title: 'Tóm tắt AI',
                      key: 'summary',
                      width: 370,
                      render: (_, f) => (
                        <span style={{ fontSize: 12, color: '#475569' }}>
                          {f.aiClassification?.summary || 'Nhấn Quét AI để tạo tóm tắt nội dung'}
                        </span>
                      )
                    }
                  ]}
                />
              </Card>
            )
          }
        ]}
      />

      {/* Modal Add/Edit User */}
      <Modal
        open={userModalOpen}
        onCancel={() => setUserModalOpen(false)}
        onOk={handleSaveUser}
        okText={editingUser ? 'Lưu thay đổi' : 'Tạo tài khoản'}
        cancelText="Hủy"
        title={editingUser ? `Chỉnh sửa tài khoản: ${editingUser.email}` : 'Thêm người dùng & Cấp Quota'}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 12 }}>
          <div>
            <label style={{ fontSize: 12.5, fontWeight: 600 }}>Email đăng nhập</label>
            <Input
              value={userForm.email}
              disabled={Boolean(editingUser)}
              onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
              placeholder="vd: nhanvien@unifiles.corp"
            />
          </div>
          <div>
            <label style={{ fontSize: 12.5, fontWeight: 600 }}>Tên hiển thị</label>
            <Input
              value={userForm.name}
              onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
              placeholder="Nguyễn Văn A"
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 600 }}>Vai trò (Role)</label>
              <Select
                value={userForm.role}
                onChange={(v) => setUserForm({ ...userForm, role: v })}
                style={{ width: '100%' }}
                options={[
                  { value: 'staff', label: 'Nhân viên (Staff)' },
                  { value: 'admin', label: 'Quản trị viên' }
                ]}
              />
            </div>
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 600 }}>Phòng ban</label>
              <Select
                value={userForm.department}
                onChange={(v) => setUserForm({ ...userForm, department: v })}
                style={{ width: '100%' }}
                options={departments.map((d) => ({ value: d, label: d }))}
              />
            </div>
          </div>
          <div>
            <label style={{ fontSize: 12.5, fontWeight: 600 }}>Hạn mức lưu trữ (Quota GB)</label>
            <InputNumber
              min={0.5}
              max={1000}
              step={1}
              value={userForm.quotaGB}
              onChange={(v) => setUserForm({ ...userForm, quotaGB: v || 5 })}
              style={{ width: '100%' }}
              addonAfter="GB"
            />
          </div>
          <div>
            <label style={{ fontSize: 12.5, fontWeight: 600 }}>
              {editingUser ? 'Đặt lại mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu khởi tạo'}
            </label>
            <Input.Password
              value={userForm.password}
              onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
              placeholder={editingUser ? 'Nhập mật khẩu mới nếu muốn đổi' : 'Mặc định: 123456'}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}

