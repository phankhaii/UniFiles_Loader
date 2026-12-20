import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { ConfigProvider, message, Spin, Breadcrumb, Modal, Input, Popconfirm, Tooltip } from 'antd';
import axios from 'axios';
import {
  CloudUploadOutlined,
  InboxOutlined,
  FolderAddOutlined,
  FolderFilled,
  HomeOutlined,
  DeleteOutlined,
  EditOutlined
} from '@ant-design/icons';

import Sidebar from './components/Sidebar';
import Header from './components/Header';
import DropzoneArea from './components/DropzoneArea';
import FileCard from './components/FileCard';
import FileTable from './components/FileTable';
import QuickPeekDrawer from './components/QuickPeekDrawer';
import FloatingUploadPanel from './components/FloatingUploadPanel';
import UploadModal from './components/UploadModal';
import PreviewModal from './components/PreviewModal';
import ShareModal from './components/ShareModal';
import RenameModal from './components/RenameModal';
import DeleteConfirmModal from './components/DeleteConfirmModal';
import UserLoginModal from './components/UserLoginModal';
import LoginPage from './components/LoginPage';
import AdminLoginModal from './components/AdminLoginModal';
import ChangePasswordModal from './components/ChangePasswordModal';
import AdminPanel from './components/AdminPanel';
import MoveFileModal from './components/MoveFileModal';
import ShareAccessPage from './components/ShareAccessPage';
import { uploadFileChunked } from './utils/uploadManager';

const antdTheme = {
  token: {
    fontFamily: "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    colorPrimary: '#2563EB',
    colorPrimaryHover: '#1D4ED8',
    colorSuccess: '#16A34A',
    colorWarning: '#CA8A04',
    colorError: '#DC2626',
    colorBgBase: '#FFFFFF',
    colorBgLayout: '#F8FAFC',
    colorTextBase: '#0F172A',
    colorTextSecondary: '#64748B',
    colorBorder: '#E2E8F0',
    borderRadius: 8,
    fontSize: 14
  },
  components: {
    Button: { borderRadius: 8, controlHeight: 38 },
    Input: { borderRadius: 8, controlHeight: 38 },
    Select: { borderRadius: 8, controlHeight: 38 },
    Modal: { borderRadiusLG: 12 },
    Table: { borderRadius: 12, headerBg: '#F8FAFC', headerColor: '#475569', rowHoverBg: '#F8FAFC' }
  }
};

export default function App() {
  const [shareTokenParam, setShareTokenParam] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('share') || null;
  });

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('unifiles_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [authToken, setAuthToken] = useState(() => localStorage.getItem('unifiles_token') || '');
  const [availableUsers, setAvailableUsers] = useState([]);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [adminLoginModalOpen, setAdminLoginModalOpen] = useState(false);
  const [changePasswordModalOpen, setChangePasswordModalOpen] = useState(false);

  const [activeView, setActiveView] = useState('drive');
  const [adminTab, setAdminTab] = useState('overview');

  const [wsConnected, setWsConnected] = useState(false);
  const [liveMetrics, setLiveMetrics] = useState(null);
  const [liveLogs, setLiveLogs] = useState([]);

  const [files, setFiles] = useState([]);
  const [folders, setFolders] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const [currentFolderType, setCurrentFolderType] = useState('all');
  const [selectedDepartment, setSelectedDepartment] = useState(currentUser?.department || 'Kỹ Thuật');
  const [currentFolderId, setCurrentFolderId] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedAiTopic, setSelectedAiTopic] = useState('all');
  const [isFavoriteFilter, setIsFavoriteFilter] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [extensionFilter, setExtensionFilter] = useState('all');
  const [sizeRangeFilter, setSizeRangeFilter] = useState('all');
  const [timeRangeFilter, setTimeRangeFilter] = useState('all');
  const [viewMode, setViewMode] = useState('grid');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  const [createFolderOpen, setCreateFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [renameFolderTarget, setRenameFolderTarget] = useState(null);

  const [showQuickPeek, setShowQuickPeek] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploads, setUploads] = useState([]);
  const uploadControllersRef = useRef({});
  const [showUploadPanel, setShowUploadPanel] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [previewModalFile, setPreviewModalFile] = useState(null);
  const [shareFile, setShareFile] = useState(null);
  const [renameFile, setRenameFile] = useState(null);
  const [moveFile, setMoveFile] = useState(null);
  const [deleteTargetFile, setDeleteTargetFile] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const authHeaders = useMemo(() => {
    if (!currentUser) return {};
    return {
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      'x-user-email': currentUser.email,
      'x-user-role': currentUser.role,
      'x-user-department': currentUser.department
    };
  }, [currentUser, authToken]);

  const handleSwitchUser = (user, token = '') => {
    setCurrentUser(user);
    localStorage.setItem('unifiles_user', JSON.stringify(user));
    if (token) {
      setAuthToken(token);
      localStorage.setItem('unifiles_token', token);
    }
    setCurrentFolderId(null);
    if (user.role !== 'admin') {
      setSelectedDepartment(user.department);
      if (activeView === 'admin') setActiveView('drive');
    }
    message.success(
      `Đã đăng nhập: ${user.name} (${user.role === 'admin' ? 'Quản Trị Viên' : `Phòng ${user.department}`})`
    );
  };

  const handleAdminAuthenticated = (user, token) => {
    handleSwitchUser(user, token);
    setActiveView('admin');
    setAdminTab('overview');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setAuthToken('');
    setActiveView('drive');
    localStorage.removeItem('unifiles_user');
    localStorage.removeItem('unifiles_token');
    message.info('Đã đăng xuất khỏi hệ thống');
  };

  useEffect(() => {
    axios
      .get('/api/auth/users')
      .then((res) => {
        if (res.data?.users) setAvailableUsers(res.data.users);
      })
      .catch(() => {});
  }, []);

  const fetchStats = useCallback(async () => {
    if (!currentUser) return;
    try {
      const res = await axios.get('/api/stats', { headers: authHeaders });
      setStats(res.data);
    } catch {}
  }, [currentUser, authHeaders]);

  const fetchFolders = useCallback(async () => {
    if (!currentUser) return;
    try {
      const res = await axios.get('/api/folders', { headers: authHeaders });
      setFolders(res.data || []);
    } catch {}
  }, [currentUser, authHeaders]);

  const fetchFiles = useCallback(async () => {
    if (!currentUser) return;
    try {
      const params = {
        folderType: currentFolderType,
        targetDepartment: selectedDepartment,
        category: selectedCategory,
        aiTopic: selectedAiTopic,
        extension: extensionFilter,
        sizeRange: sizeRangeFilter,
        timeRange: timeRangeFilter,
        sortBy,
        sortOrder
      };
      if (currentFolderId) {
        params.folderId = currentFolderId;
      } else if (currentFolderType !== 'all' && !searchQuery.trim() && !isFavoriteFilter && selectedAiTopic === 'all') {
        params.folderId = 'root';
      }
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (isFavoriteFilter) params.favorite = 'true';

      const res = await axios.get('/api/files', { params, headers: authHeaders });
      setFiles(res.data);
      setSelectedFile((prev) => {
        if (!prev) return null;
        return res.data.find((f) => f.id === prev.id) || prev;
      });
    } catch {
      message.error('Không thể kết nối đến máy chủ local');
    } finally {
      setLoading(false);
    }
  }, [
    currentFolderType,
    selectedDepartment,
    currentFolderId,
    selectedCategory,
    selectedAiTopic,
    extensionFilter,
    sizeRangeFilter,
    timeRangeFilter,
    isFavoriteFilter,
    searchQuery,
    sortBy,
    sortOrder,
    currentUser,
    authHeaders
  ]);

  useEffect(() => {
    let cancelled = false;
    async function loadInitial() {
      if (cancelled) return;
      await Promise.all([fetchStats(), fetchFolders(), fetchFiles()]);
    }
    loadInitial();
    return () => {
      cancelled = true;
    };
  }, [fetchFiles, fetchStats, fetchFolders]);

  useEffect(() => {
    if (!currentUser) return;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    let ws;
    let reconnectTimer;

    const connect = () => {
      ws = new WebSocket(wsUrl);
      ws.onopen = () => setWsConnected(true);
      ws.onclose = () => {
        setWsConnected(false);
        reconnectTimer = setTimeout(connect, 4000);
      };
      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'SYSTEM_METRICS') {
            setLiveMetrics(msg.payload);
          } else if (msg.type === 'AUDIT_LOG') {
            setLiveLogs((prev) => [msg.payload, ...prev].slice(0, 50));
          } else if (
            ['FILE_UPLOADED', 'FILE_UPDATED', 'FILE_DELETED', 'AI_CLASSIFIED'].includes(msg.type)
          ) {
            fetchFiles();
            fetchStats();
          } else if (msg.type === 'FOLDER_CHANGED') {
            fetchFolders();
          }
        } catch {}
      };
    };

    connect();
    return () => {
      clearTimeout(reconnectTimer);
      if (ws) ws.close();
    };
  }, [currentUser, fetchFiles, fetchStats, fetchFolders]);

  const handleStartUpload = async (fileList, meta = {}) => {
    if (!fileList || fileList.length === 0) return;
    setShowUploadPanel(true);

    const newQueueItems = fileList.map((f, i) => {
      const id = `${Date.now()}_${i}_${f.name}`;
      uploadControllersRef.current[id] = { paused: false, aborted: false };
      return {
        id,
        name: f.name,
        size: f.size,
        progress: 0,
        status: 'uploading',
        speedBps: 0,
        etaSeconds: 0,
        uploadedChunks: 0,
        totalChunks: Math.max(1, Math.ceil(f.size / (1024 * 1024)))
      };
    });

    setUploads((prev) => [...newQueueItems, ...prev]);

    const resolvedFolderType =
      meta.folderType || (currentFolderType === 'all' ? 'personal' : currentFolderType);

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      const queueId = newQueueItems[i].id;
      const controller = uploadControllersRef.current[queueId];

      try {
        await uploadFileChunked({
          file,
          meta: {
            folderType: resolvedFolderType,
            folderId: meta.folderId !== undefined ? meta.folderId : currentFolderId,
            department: meta.department || (resolvedFolderType === 'department' ? selectedDepartment : currentUser.department),
            uploaderEmail: currentUser.email,
            uploaderName: currentUser.name,
            uploaderRole: currentUser.role,
            autoAiClassify: meta.autoAiClassify !== false,
            autoApplyAiFolder: Boolean(meta.autoApplyAiFolder)
          },
          authHeaders,
          controller,
          onProgress: (info) => {
            setUploads((prev) =>
              prev.map((item) => (item.id === queueId ? { ...item, ...info } : item))
            );
          }
        });
        message.success(`Đã tải lên & kiểm tra SHA-256 thành công: "${file.name}"`);
      } catch (err) {
        setUploads((prev) =>
          prev.map((item) =>
            item.id === queueId
              ? { ...item, status: 'error', errorMessage: err.response?.data?.error || err.message || 'Lỗi mạng' }
              : item
          )
        );
        message.error(`Tải lên "${file.name}" thất bại!`);
      }
    }

    fetchFiles();
    fetchStats();
  };

  const handleTogglePauseUpload = (queueId) => {
    const ctrl = uploadControllersRef.current[queueId];
    if (!ctrl) return;
    ctrl.paused = !ctrl.paused;
    setUploads((prev) =>
      prev.map((u) => (u.id === queueId ? { ...u, status: ctrl.paused ? 'paused' : 'uploading' } : u))
    );
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) {
      message.error('Vui lòng nhập tên thư mục');
      return;
    }
    const targetType = currentFolderType === 'all' ? 'personal' : currentFolderType;
    try {
      await axios.post(
        '/api/folders',
        {
          name: newFolderName.trim(),
          parentId: currentFolderId,
          folderType: targetType,
          department: targetType === 'department' ? selectedDepartment : currentUser.department
        },
        { headers: authHeaders }
      );
      message.success(`Đã tạo thư mục "${newFolderName.trim()}"`);
      setNewFolderName('');
      setCreateFolderOpen(false);
      fetchFolders();
    } catch (err) {
      message.error(err.response?.data?.error || 'Không thể tạo thư mục');
    }
  };

  const handleRenameFolder = async () => {
    if (!renameFolderTarget || !renameFolderTarget.name.trim()) return;
    try {
      await axios.patch(
        `/api/folders/${renameFolderTarget.id}`,
        { name: renameFolderTarget.name.trim() },
        { headers: authHeaders }
      );
      message.success('Đã đổi tên thư mục');
      setRenameFolderTarget(null);
      fetchFolders();
    } catch (err) {
      message.error(err.response?.data?.error || 'Không thể đổi tên thư mục');
    }
  };

  const handleDeleteFolder = async (folder) => {
    try {
      await axios.delete(`/api/folders/${folder.id}`, { headers: authHeaders });
      message.success(`Đã xóa thư mục "${folder.name}"`);
      if (currentFolderId === folder.id) setCurrentFolderId(folder.parentId || null);
      fetchFolders();
      fetchFiles();
    } catch (err) {
      message.error(err.response?.data?.error || 'Không thể xóa thư mục');
    }
  };

  const handleDownloadFile = (file) => {
    const link = document.createElement('a');
    link.href = `/api/files/${file.id}/download`;
    link.setAttribute('download', file.name);
    document.body.appendChild(link);
    link.click();
    link.remove();
    setFiles((prev) =>
      prev.map((f) => (f.id === file.id ? { ...f, downloadCount: (f.downloadCount || 0) + 1 } : f))
    );
  };

  const handleToggleFavorite = async (file) => {
    const updatedStatus = !file.isFavorite;
    try {
      await axios.patch(`/api/files/${file.id}`, { isFavorite: updatedStatus }, { headers: authHeaders });
      setFiles((prev) => prev.map((f) => (f.id === file.id ? { ...f, isFavorite: updatedStatus } : f)));
      if (selectedFile?.id === file.id) setSelectedFile((prev) => ({ ...prev, isFavorite: updatedStatus }));
      message.success(updatedStatus ? 'Đã thêm vào yêu thích' : 'Đã bỏ yêu thích');
    } catch {
      message.error('Không thể cập nhật trạng thái');
    }
  };

  const handleConfirmRename = async (fileId, newName) => {
    try {
      await axios.patch(`/api/files/${fileId}`, { name: newName }, { headers: authHeaders });
      setFiles((prev) => prev.map((f) => (f.id === fileId ? { ...f, name: newName } : f)));
      if (selectedFile?.id === fileId) setSelectedFile((prev) => ({ ...prev, name: newName }));
      message.success('Đổi tên file thành công');
    } catch {
      message.error('Không thể đổi tên file');
    }
  };

  const handleMoveFile = async (fileId, targetMeta) => {
    try {
      await axios.patch(`/api/files/${fileId}`, targetMeta, { headers: authHeaders });
      message.success('Đã di chuyển tệp tin');
      fetchFiles();
      fetchStats();
    } catch {
      message.error('Không thể di chuyển tệp');
    }
  };

  const handleAiClassifyFile = async (file) => {
    const hide = message.loading(`AI đang phân tích "${file.name}"...`, 0);
    try {
      const res = await axios.post(`/api/files/${file.id}/ai-classify`, {}, { headers: authHeaders });
      hide();
      const updated = res.data.file;
      setFiles((prev) => prev.map((f) => (f.id === file.id ? updated : f)));
      if (selectedFile?.id === file.id) setSelectedFile(updated);
      fetchStats();
      message.success(
        `AI phân loại: ${updated.aiClassification?.aiTopic} (${updated.aiClassification?.confidence}% • ${updated.aiClassification?.sensitivity})`
      );
    } catch {
      hide();
      message.error('AI phân tích thất bại');
    }
  };

  const handleConfirmDelete = async (fileId) => {
    setIsDeleting(true);
    try {
      await axios.delete(`/api/files/${fileId}`, { headers: authHeaders });
      setFiles((prev) => prev.filter((f) => f.id !== fileId));
      if (selectedFile?.id === fileId) setSelectedFile(null);
      message.success('Đã xóa file thành công');
      setDeleteTargetFile(null);
      fetchStats();
    } catch (err) {
      message.error(err.response?.data?.error || 'Không thể xóa file');
    } finally {
      setIsDeleting(false);
    }
  };

  const childFolders = useMemo(() => {
    if (searchQuery.trim() || isFavoriteFilter || selectedAiTopic !== 'all') return [];
    return folders.filter((fld) => {
      if ((fld.parentId || null) !== (currentFolderId || null)) return false;
      if (currentFolderType === 'personal') return fld.folderType === 'personal';
      if (currentFolderType === 'department') {
        return fld.folderType === 'department' && fld.department === selectedDepartment;
      }
      if (currentFolderType === 'public') return fld.folderType === 'public';
      return currentFolderId === null;
    });
  }, [folders, currentFolderId, currentFolderType, selectedDepartment, searchQuery, isFavoriteFilter, selectedAiTopic]);

  const folderBreadcrumbs = useMemo(() => {
    const chain = [];
    let curId = currentFolderId;
    while (curId) {
      const found = folders.find((f) => f.id === curId);
      if (!found) break;
      chain.unshift(found);
      curId = found.parentId;
    }
    return chain;
  }, [folders, currentFolderId]);

  const getHeaderTitle = () => {
    if (selectedAiTopic !== 'all') return `AI Chủ đề: ${selectedAiTopic}`;
    if (isFavoriteFilter) return 'Tập tin yêu thích';
    if (currentFolderType === 'personal') return 'Thư mục cá nhân (My Drive)';
    if (currentFolderType === 'department') return `Thư mục Phòng ${selectedDepartment}`;
    if (currentFolderType === 'public') return 'Tài liệu toàn công ty (Public)';
    switch (selectedCategory) {
      case 'document': return 'Tài liệu văn phòng';
      case 'image': return 'Thư viện hình ảnh';
      case 'video': return 'Tệp video';
      case 'audio': return 'Tệp âm thanh';
      case 'archive': return 'Tệp nén sao lưu';
      case 'code': return 'Mã nguồn & script';
      default: return 'Tất cả tập tin công ty';
    }
  };

  if (shareTokenParam) {
    return (
      <ConfigProvider theme={antdTheme}>
        <ShareAccessPage
          token={shareTokenParam}
          onBackHome={() => {
            window.history.replaceState({}, '', '/');
            setShareTokenParam(null);
          }}
        />
      </ConfigProvider>
    );
  }

  if (!currentUser) {
    return (
      <ConfigProvider theme={antdTheme}>
        <LoginPage onLogin={handleSwitchUser} availableUsers={availableUsers} />
      </ConfigProvider>
    );
  }

  return (
    <ConfigProvider theme={antdTheme}>
      <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#F8FAFC' }}>
        <Sidebar
          currentUser={currentUser}
          currentFolderType={currentFolderType}
          onSelectFolderType={(ft) => {
            setActiveView('drive');
            setCurrentFolderType(ft);
            setCurrentFolderId(null);
          }}
          selectedDepartment={selectedDepartment}
          onSelectDepartment={(dept) => {
            setActiveView('drive');
            setSelectedDepartment(dept);
            setCurrentFolderId(null);
          }}
          selectedCategory={selectedCategory}
          onSelectCategory={(cat) => {
            setActiveView('drive');
            setSelectedCategory(cat);
            setCurrentFolderId(null);
          }}
          selectedAiTopic={selectedAiTopic}
          onSelectAiTopic={(topic) => {
            setActiveView('drive');
            setSelectedAiTopic(topic);
            setCurrentFolderId(null);
          }}
          isFavoriteFilter={isFavoriteFilter}
          onToggleFavoriteFilter={(val) => {
            setActiveView('drive');
            setIsFavoriteFilter(val);
          }}
          stats={stats}
          onOpenUploadModal={() => setUploadModalOpen(true)}
          activeView={activeView}
          adminTab={adminTab}
          onOpenAdminTab={(tabKey) => {
            setActiveView('admin');
            setAdminTab(tabKey);
          }}
          onOpenAdminLogin={() => setAdminLoginModalOpen(true)}
        />

        <main style={{ flex: 1, padding: 24, overflowY: 'auto', height: '100vh', boxSizing: 'border-box' }}>
          <Header
            title={activeView === 'admin' ? 'Quản trị Hệ thống (Admin)' : getHeaderTitle()}
            currentUser={currentUser}
            onOpenLoginModal={() => setLoginModalOpen(true)}
            onOpenChangePasswordModal={() => setChangePasswordModalOpen(true)}
            onLogout={handleLogout}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSortChange={(by, order) => {
              setSortBy(by);
              setSortOrder(order);
            }}
            onRefresh={() => {
              setLoading(true);
              fetchFiles();
              fetchFolders();
              fetchStats();
            }}
            loading={loading}
            onOpenUploadModal={() => setUploadModalOpen(true)}
            showQuickPeek={showQuickPeek}
            onToggleQuickPeek={() => setShowQuickPeek(!showQuickPeek)}
            wsConnected={wsConnected}
            extensionFilter={extensionFilter}
            onExtensionFilterChange={setExtensionFilter}
            sizeRangeFilter={sizeRangeFilter}
            onSizeRangeFilterChange={setSizeRangeFilter}
            timeRangeFilter={timeRangeFilter}
            onTimeRangeFilterChange={setTimeRangeFilter}
            onOpenAdminPanel={() => setActiveView('admin')}
            onOpenAdminLogin={() => setAdminLoginModalOpen(true)}
          />

          {activeView === 'admin' && currentUser.role === 'admin' ? (
            <AdminPanel
              activeTab={adminTab}
              onTabChange={setAdminTab}
              authHeaders={authHeaders}
              liveMetrics={liveMetrics}
              liveLogs={liveLogs}
              onFilesUpdated={() => {
                fetchFiles();
                fetchStats();
              }}
              onBackToDrive={() => setActiveView('drive')}
            />
          ) : (
            <>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 10,
                  marginBottom: 14,
                  padding: '10px 14px',
                  backgroundColor: '#FFFFFF',
                  borderRadius: 10,
                  border: '1px solid #E2E8F0'
                }}
              >
                <Breadcrumb
                  items={[
                    {
                      title: (
                        <span style={{ cursor: 'pointer', color: '#2563EB', fontWeight: 600 }} onClick={() => setCurrentFolderId(null)}>
                          <HomeOutlined /> Thư mục gốc
                        </span>
                      )
                    },
                    ...folderBreadcrumbs.map((fld) => ({
                      title: (
                        <span style={{ cursor: 'pointer', fontWeight: 500 }} onClick={() => setCurrentFolderId(fld.id)}>
                          📁 {fld.name}
                        </span>
                      )
                    }))
                  ]}
                />

                <button
                  id="btn-create-folder"
                  className="btn-secondary-custom"
                  style={{ padding: '5px 12px', fontSize: 12.5 }}
                  onClick={() => setCreateFolderOpen(true)}
                >
                  <FolderAddOutlined style={{ color: '#2563EB' }} />
                  <span>Tạo thư mục mới</span>
                </button>
              </div>

              <DropzoneArea onFilesSelected={(dropped) => handleStartUpload(dropped)} />

              {childFolders.length > 0 && (
                <div style={{ marginBottom: 18 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#64748B', textTransform: 'uppercase', marginBottom: 8 }}>
                    Thư mục ({childFolders.length})
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
                    {childFolders.map((fld) => (
                      <div
                        key={fld.id}
                        onClick={() => setCurrentFolderId(fld.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '10px 14px',
                          backgroundColor: '#FFFFFF',
                          borderRadius: 10,
                          border: '1px solid #E2E8F0',
                          cursor: 'pointer'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                          <FolderFilled style={{ fontSize: 22, color: '#F59E0B' }} />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 600, fontSize: 13.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {fld.name}
                            </div>
                            <div style={{ fontSize: 11, color: '#94A3B8' }}>
                              {fld.folderType === 'public' ? 'Công ty' : fld.folderType === 'department' ? fld.department : 'Cá nhân'}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: 4 }} onClick={(e) => e.stopPropagation()}>
                          <Tooltip title="Đổi tên thư mục">
                            <button
                              onClick={() => setRenameFolderTarget({ ...fld })}
                              style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748B', padding: 4 }}
                            >
                              <EditOutlined />
                            </button>
                          </Tooltip>
                          {(currentUser.role === 'admin' || fld.ownerEmail === currentUser.email) && (
                            <Popconfirm title={`Xóa thư mục "${fld.name}"?`} onConfirm={() => handleDeleteFolder(fld)}>
                              <button style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#DC2626', padding: 4 }}>
                                <DeleteOutlined />
                              </button>
                            </Popconfirm>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {loading ? (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 240 }}>
                  <Spin size="large" tip="Đang tải dữ liệu từ máy chủ..." />
                </div>
              ) : files.length === 0 ? (
                <div style={{ backgroundColor: '#FFFFFF', borderRadius: 12, border: '1px solid #E2E8F0', padding: '50px 24px', textAlign: 'center' }}>
                  <div
                    style={{
                      width: 60,
                      height: 60,
                      borderRadius: 16,
                      backgroundColor: '#EFF6FF',
                      color: '#2563EB',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 14px auto'
                    }}
                  >
                    <InboxOutlined style={{ fontSize: 30 }} />
                  </div>
                  <h2 className="text-h2" style={{ marginBottom: 6 }}>Không tìm thấy tập tin nào</h2>
                  <p className="text-caption" style={{ marginBottom: 18 }}>
                    {searchQuery ? `Không có kết quả nào khớp với "${searchQuery}"` : 'Thư mục này chưa có tệp tin nào. Hãy kéo thả hoặc nhấn tải lên!'}
                  </p>
                  <button className="btn-primary-custom" onClick={() => setUploadModalOpen(true)} style={{ margin: '0 auto' }}>
                    <CloudUploadOutlined />
                    <span>Tải lên ngay</span>
                  </button>
                </div>
              ) : viewMode === 'grid' ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
                  {files.map((file) => (
                    <FileCard
                      key={file.id}
                      file={file}
                      isSelected={selectedFile?.id === file.id}
                      onSelect={(f) => setSelectedFile(f)}
                      onPreview={(f) => setPreviewModalFile(f)}
                      onDownload={handleDownloadFile}
                      onShare={(f) => setShareFile(f)}
                      onRename={(f) => setRenameFile(f)}
                      onMove={(f) => setMoveFile(f)}
                      onAiClassify={handleAiClassifyFile}
                      onDelete={(f) => setDeleteTargetFile(f)}
                      onToggleFavorite={handleToggleFavorite}
                      canDelete={currentUser.role === 'admin' || file.uploaderEmail === currentUser.email}
                    />
                  ))}
                </div>
              ) : (
                <FileTable
                  files={files}
                  selectedFileId={selectedFile?.id}
                  onSelect={(f) => setSelectedFile(f)}
                  loading={loading}
                  onPreview={(f) => setPreviewModalFile(f)}
                  onDownload={handleDownloadFile}
                  onShare={(f) => setShareFile(f)}
                  onRename={(f) => setRenameFile(f)}
                  onMove={(f) => setMoveFile(f)}
                  onAiClassify={handleAiClassifyFile}
                  onDelete={(f) => setDeleteTargetFile(f)}
                  onToggleFavorite={handleToggleFavorite}
                  currentUser={currentUser}
                />
              )}
            </>
          )}
        </main>

        {showQuickPeek && selectedFile && activeView === 'drive' && (
          <QuickPeekDrawer
            file={selectedFile}
            visible={showQuickPeek}
            onClose={() => setShowQuickPeek(false)}
            onDownload={handleDownloadFile}
            onShare={(f) => setShareFile(f)}
            onAiClassify={handleAiClassifyFile}
          />
        )}

        {showUploadPanel && (
          <FloatingUploadPanel
            uploads={uploads}
            onClose={() => setShowUploadPanel(false)}
            onTogglePause={handleTogglePauseUpload}
          />
        )}

        <UploadModal
          key={uploadModalOpen ? `upload-open-${currentFolderType}-${currentFolderId || 'root'}` : 'upload-closed'}
          visible={uploadModalOpen}
          currentUser={currentUser}
          folders={folders}
          defaultFolderType={currentFolderType}
          defaultFolderId={currentFolderId}
          defaultDepartment={selectedDepartment}
          onCancel={() => setUploadModalOpen(false)}
          onStartUpload={handleStartUpload}
        />

        <PreviewModal
          visible={Boolean(previewModalFile)}
          file={previewModalFile}
          onCancel={() => setPreviewModalFile(null)}
          onDownload={handleDownloadFile}
          onShare={(f) => {
            setPreviewModalFile(null);
            setShareFile(f);
          }}
        />

        <ShareModal
          key={shareFile?.id || 'share-none'}
          visible={Boolean(shareFile)}
          file={shareFile}
          authHeaders={authHeaders}
          onCancel={() => setShareFile(null)}
        />

        <RenameModal
          key={renameFile?.id || 'rename-none'}
          visible={Boolean(renameFile)}
          file={renameFile}
          onCancel={() => setRenameFile(null)}
          onConfirm={handleConfirmRename}
        />

        <MoveFileModal
          key={moveFile?.id || 'move-none'}
          visible={Boolean(moveFile)}
          file={moveFile}
          folders={folders}
          currentUser={currentUser}
          onCancel={() => setMoveFile(null)}
          onConfirm={handleMoveFile}
        />

        <DeleteConfirmModal
          visible={Boolean(deleteTargetFile)}
          file={deleteTargetFile}
          onCancel={() => setDeleteTargetFile(null)}
          onConfirm={handleConfirmDelete}
          loading={isDeleting}
        />

        <UserLoginModal
          visible={loginModalOpen}
          availableUsers={availableUsers}
          onCancel={() => setLoginModalOpen(false)}
          onLogin={handleSwitchUser}
        />

        <AdminLoginModal
          visible={adminLoginModalOpen}
          onCancel={() => setAdminLoginModalOpen(false)}
          onSuccess={handleAdminAuthenticated}
        />

        {currentUser?.role !== 'admin' && (
          <ChangePasswordModal
            visible={changePasswordModalOpen}
            onCancel={() => setChangePasswordModalOpen(false)}
            currentUser={currentUser}
            authHeaders={authHeaders}
          />
        )}

        <Modal
          open={createFolderOpen}
          onCancel={() => setCreateFolderOpen(false)}
          onOk={handleCreateFolder}
          okText="Tạo thư mục"
          cancelText="Hủy"
          title="Tạo thư mục mới"
        >
          <Input
            placeholder="Nhập tên thư mục..."
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            onPressEnter={handleCreateFolder}
            autoFocus
            style={{ marginTop: 10 }}
          />
        </Modal>

        <Modal
          open={Boolean(renameFolderTarget)}
          onCancel={() => setRenameFolderTarget(null)}
          onOk={handleRenameFolder}
          okText="Lưu tên mới"
          cancelText="Hủy"
          title="Đổi tên thư mục"
        >
          <Input
            value={renameFolderTarget?.name || ''}
            onChange={(e) => setRenameFolderTarget((prev) => ({ ...prev, name: e.target.value }))}
            onPressEnter={handleRenameFolder}
            autoFocus
            style={{ marginTop: 10 }}
          />
        </Modal>
      </div>
    </ConfigProvider>
  );
}
