import React, { useState, useEffect, useCallback } from 'react';
import { ConfigProvider, message, Spin, Empty } from 'antd';
import axios from 'axios';
import { CloudUploadOutlined, InboxOutlined, TeamOutlined, UserOutlined, GlobalOutlined } from '@ant-design/icons';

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
    Button: {
      borderRadius: 8,
      controlHeight: 38
    },
    Input: {
      borderRadius: 8,
      controlHeight: 38
    },
    Select: {
      borderRadius: 8,
      controlHeight: 38
    },
    Modal: {
      borderRadiusLG: 12
    },
    Table: {
      borderRadius: 12,
      headerBg: '#F8FAFC',
      headerColor: '#475569',
      rowHoverBg: '#F8FAFC'
    }
  }
};

export default function App() {
  // Current logged in user (persisted in localStorage, requires password to login)
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('unifiles_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [availableUsers, setAvailableUsers] = useState([]);
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  // Files & Stats
  const [files, setFiles] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [supabaseStatus, setSupabaseStatus] = useState(null);

  // Workspace Partitioning Filters
  const [currentFolderType, setCurrentFolderType] = useState('all'); // 'all', 'personal', 'department', 'public'
  const [selectedDepartment, setSelectedDepartment] = useState(currentUser?.department || 'Kỹ Thuật');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isFavoriteFilter, setIsFavoriteFilter] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  // Quick Peek Drawer
  const [showQuickPeek, setShowQuickPeek] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);

  // Uploads Queue & Modals
  const [uploads, setUploads] = useState([]);
  const [showUploadPanel, setShowUploadPanel] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [previewModalFile, setPreviewModalFile] = useState(null);
  const [shareFile, setShareFile] = useState(null);
  const [renameFile, setRenameFile] = useState(null);
  const [deleteTargetFile, setDeleteTargetFile] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Save user changes to localStorage
  const handleSwitchUser = (user) => {
    setCurrentUser(user);
    localStorage.setItem('unifiles_user', JSON.stringify(user));
    if (user.role !== 'admin') {
      setSelectedDepartment(user.department);
    }
    message.success(`Đã chuyển sang tài khoản: ${user.name} (${user.role === 'admin' ? 'Quản Trị Viên' : `Phòng ${user.department}`})`);
  };

  // Logout handler
  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('unifiles_user');
    message.info('Đã đăng xuất khỏi hệ thống');
  };

  // Fetch Users & Supabase Status
  useEffect(() => {
    axios
      .get('/api/auth/users')
      .then((res) => {
        if (res.data?.users) setAvailableUsers(res.data.users);
      })
      .catch(() => {});

    axios
      .get('/api/supabase/status')
      .then((res) => setSupabaseStatus(res.data))
      .catch(() => {});
  }, []);

  // Fetch Storage Stats
  const fetchStats = useCallback(async () => {
    if (!currentUser) return;
    try {
      const res = await axios.get('/api/stats', {
        headers: {
          'x-user-email': currentUser.email,
          'x-user-role': currentUser.role,
          'x-user-department': currentUser.department
        }
      });
      setStats(res.data);
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  }, [currentUser]);

  // Fetch Files with Role-based parameters
  const fetchFiles = useCallback(async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const params = {
        folderType: currentFolderType,
        targetDepartment: selectedDepartment,
        category: selectedCategory,
        sortBy,
        sortOrder
      };
      if (searchQuery.trim()) {
        params.search = searchQuery.trim();
      }
      if (isFavoriteFilter) {
        params.favorite = 'true';
      }

      const res = await axios.get('/api/files', {
        params,
        headers: {
          'x-user-email': currentUser.email,
          'x-user-role': currentUser.role,
          'x-user-department': currentUser.department
        }
      });

      setFiles(res.data);
      // Auto-select first file for Quick Peek if none selected
      if (res.data.length > 0 && !selectedFile) {
        setSelectedFile(res.data[0]);
      } else if (res.data.length > 0 && selectedFile) {
        // keep updated version
        const updated = res.data.find((f) => f.id === selectedFile.id);
        if (updated) setSelectedFile(updated);
      }
    } catch (err) {
      console.error('Error fetching files:', err);
      message.error('Không thể kết nối đến máy chủ local');
    } finally {
      setLoading(false);
    }
  }, [currentFolderType, selectedDepartment, selectedCategory, isFavoriteFilter, searchQuery, sortBy, sortOrder, currentUser]);

  useEffect(() => {
    fetchStats();
    fetchFiles();
  }, [fetchFiles, fetchStats]);

  // Upload handler with folder destination
  const handleStartUpload = async (fileList, meta = {}) => {
    if (!fileList || fileList.length === 0) return;

    setShowUploadPanel(true);
    const newQueueItems = fileList.map((f, i) => ({
      id: `${Date.now()}_${i}_${f.name}`,
      name: f.name,
      size: f.size,
      progress: 0,
      status: 'uploading'
    }));

    setUploads((prev) => [...newQueueItems, ...prev]);

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      const queueId = newQueueItems[i].id;
      const formData = new FormData();
      formData.append('files', file);
      formData.append('folderType', meta.folderType || currentFolderType === 'all' ? 'personal' : currentFolderType);
      formData.append('department', meta.department || currentUser.department);
      formData.append('uploaderEmail', currentUser.email);
      formData.append('uploaderName', currentUser.name);
      formData.append('uploaderRole', currentUser.role);

      try {
        await axios.post('/api/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (progressEvent) => {
            const percent = Math.round((progressEvent.loaded * 100) / (progressEvent.total || file.size));
            setUploads((prev) =>
              prev.map((item) =>
                item.id === queueId ? { ...item, progress: Math.min(percent, 95) } : item
              )
            );
          }
        });

        setUploads((prev) =>
          prev.map((item) =>
            item.id === queueId ? { ...item, progress: 100, status: 'success' } : item
          )
        );
        message.success(`Đã tải lên "${file.name}"`);
      } catch (err) {
        setUploads((prev) =>
          prev.map((item) =>
            item.id === queueId
              ? { ...item, status: 'error', errorMessage: err.response?.data?.error || 'Lỗi mạng' }
              : item
          )
        );
        message.error(`Tải lên "${file.name}" thất bại!`);
      }
    }

    fetchFiles();
    fetchStats();
  };

  // Download File
  const handleDownloadFile = (file) => {
    const downloadUrl = `/api/files/${file.id}/download`;
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.setAttribute('download', file.name);
    document.body.appendChild(link);
    link.click();
    link.remove();

    setFiles((prev) =>
      prev.map((f) => (f.id === file.id ? { ...f, downloadCount: (f.downloadCount || 0) + 1 } : f))
    );
  };

  // Toggle Favorite
  const handleToggleFavorite = async (file) => {
    const updatedStatus = !file.isFavorite;
    try {
      await axios.patch(`/api/files/${file.id}`, { isFavorite: updatedStatus });
      setFiles((prev) =>
        prev.map((f) => (f.id === file.id ? { ...f, isFavorite: updatedStatus } : f))
      );
      if (selectedFile?.id === file.id) {
        setSelectedFile((prev) => ({ ...prev, isFavorite: updatedStatus }));
      }
      message.success(updatedStatus ? 'Đã thêm vào yêu thích' : 'Đã bỏ yêu thích');
    } catch {
      message.error('Không thể cập nhật trạng thái');
    }
  };

  // Rename File
  const handleConfirmRename = async (fileId, newName) => {
    try {
      await axios.patch(`/api/files/${fileId}`, { name: newName });
      setFiles((prev) => prev.map((f) => (f.id === fileId ? { ...f, name: newName } : f)));
      if (selectedFile?.id === fileId) {
        setSelectedFile((prev) => ({ ...prev, name: newName }));
      }
      message.success('Đổi tên file thành công');
    } catch {
      message.error('Không thể đổi tên file');
    }
  };

  // Delete File
  const handleConfirmDelete = async (fileId) => {
    setIsDeleting(true);
    try {
      await axios.delete(`/api/files/${fileId}`);
      setFiles((prev) => prev.filter((f) => f.id !== fileId));
      if (selectedFile?.id === fileId) {
        setSelectedFile(null);
      }
      message.success('Đã xóa file thành công');
      setDeleteTargetFile(null);
      fetchStats();
    } catch {
      message.error('Không thể xóa file');
    } finally {
      setIsDeleting(false);
    }
  };

  // Header Title
  const getHeaderTitle = () => {
    if (isFavoriteFilter) return 'Tập tin yêu thích';
    if (currentFolderType === 'personal') return 'Thư mục cá nhân (My Drive)';
    if (currentFolderType === 'department') return `Thư mục Phòng ${selectedDepartment}`;
    if (currentFolderType === 'public') return 'Tài liệu toàn công ty (Public)';
    switch (selectedCategory) {
      case 'document':
        return 'Tài liệu văn phòng';
      case 'image':
        return 'Thư viện hình ảnh';
      case 'video':
        return 'Tệp video';
      case 'audio':
        return 'Tệp âm thanh';
      case 'archive':
        return 'Tệp nén sao lưu';
      case 'code':
        return 'Mã nguồn & script';
      default:
        return 'Tất cả tập tin công ty';
    }
  };

  // If not logged in, show full LoginPage
  if (!currentUser) {
    return (
      <ConfigProvider theme={antdTheme}>
        <LoginPage
          onLogin={handleSwitchUser}
          availableUsers={availableUsers}
        />
      </ConfigProvider>
    );
  }

  return (
    <ConfigProvider theme={antdTheme}>
      <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#F8FAFC' }}>
        {/* Sidebar Navigation */}
        <Sidebar
          currentUser={currentUser}
          currentFolderType={currentFolderType}
          onSelectFolderType={setCurrentFolderType}
          selectedDepartment={selectedDepartment}
          onSelectDepartment={setSelectedDepartment}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          isFavoriteFilter={isFavoriteFilter}
          onToggleFavoriteFilter={setIsFavoriteFilter}
          stats={stats}
          supabaseStatus={supabaseStatus}
          onOpenUploadModal={() => setUploadModalOpen(true)}
        />

        {/* Main Content Area */}
        <main
          style={{
            flex: 1,
            padding: 24,
            overflowY: 'auto',
            height: '100vh',
            boxSizing: 'border-box'
          }}
        >
          {/* Header */}
          <Header
            title={getHeaderTitle()}
            currentUser={currentUser}
            onOpenLoginModal={() => setLoginModalOpen(true)}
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
              fetchFiles();
              fetchStats();
            }}
            loading={loading}
            onOpenUploadModal={() => setUploadModalOpen(true)}
            showQuickPeek={showQuickPeek}
            onToggleQuickPeek={() => setShowQuickPeek(!showQuickPeek)}
          />

          {/* Inline Dropzone Area */}
          <DropzoneArea onFilesSelected={(files) => handleStartUpload(files)} />

          {/* Files List: Grid or Table */}
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 260 }}>
              <Spin size="large" tip="Đang tải dữ liệu từ máy chủ..." />
            </div>
          ) : files.length === 0 ? (
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 12,
                border: '1px solid #E2E8F0',
                padding: '60px 24px',
                textAlign: 'center'
              }}
            >
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 16,
                  backgroundColor: '#EFF6FF',
                  color: '#2563EB',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 16px auto'
                }}
              >
                <InboxOutlined style={{ fontSize: 32 }} />
              </div>
              <h2 className="text-h2" style={{ marginBottom: 6 }}>
                Không tìm thấy tập tin nào
              </h2>
              <p className="text-caption" style={{ marginBottom: 20 }}>
                {searchQuery
                  ? `Không có kết quả nào khớp với "${searchQuery}"`
                  : currentFolderType === 'personal'
                  ? 'Thư mục cá nhân của bạn hiện đang trống. Hãy tải lên file đầu tiên!'
                  : 'Chưa có tập tin nào trong không gian này.'}
              </p>
              <button
                className="btn-primary-custom"
                onClick={() => setUploadModalOpen(true)}
                style={{ margin: '0 auto' }}
              >
                <CloudUploadOutlined />
                <span>Tải lên ngay</span>
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                gap: 16
              }}
            >
              {files.map((file) => (
                <FileCard
                  key={file.id}
                  file={file}
                  isSelected={selectedFile?.id === file.id}
                  onSelect={(f) => {
                    setSelectedFile(f);
                  }}
                  onPreview={(f) => setPreviewModalFile(f)}
                  onDownload={handleDownloadFile}
                  onShare={(f) => setShareFile(f)}
                  onRename={(f) => setRenameFile(f)}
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
              onSelect={(f) => {
                setSelectedFile(f);
              }}
              loading={loading}
              onPreview={(f) => setPreviewModalFile(f)}
              onDownload={handleDownloadFile}
              onShare={(f) => setShareFile(f)}
              onRename={(f) => setRenameFile(f)}
              onDelete={(f) => setDeleteTargetFile(f)}
              onToggleFavorite={handleToggleFavorite}
              canDelete={currentUser.role === 'admin' || files.some(f => f.uploaderEmail === currentUser.email)}
            />
          )}
        </main>

        {/* Instant Quick Peek Drawer (Thanh xem nhanh bên phải) */}
        {showQuickPeek && selectedFile && (
          <QuickPeekDrawer
            file={selectedFile}
            visible={showQuickPeek}
            onClose={() => setShowQuickPeek(false)}
            onDownload={handleDownloadFile}
            onShare={(f) => setShareFile(f)}
          />
        )}

        {/* Floating Upload Progress Panel */}
        {showUploadPanel && (
          <FloatingUploadPanel
            uploads={uploads}
            onClose={() => setShowUploadPanel(false)}
            onClearCompleted={() => setUploads((prev) => prev.filter((u) => u.status !== 'success'))}
          />
        )}

        {/* Modals */}
        <UploadModal
          visible={uploadModalOpen}
          currentUser={currentUser}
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
          visible={Boolean(shareFile)}
          file={shareFile}
          onCancel={() => setShareFile(null)}
        />

        <RenameModal
          visible={Boolean(renameFile)}
          file={renameFile}
          onCancel={() => setRenameFile(null)}
          onConfirm={handleConfirmRename}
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
      </div>
    </ConfigProvider>
  );
}
