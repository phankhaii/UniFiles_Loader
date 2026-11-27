import React from 'react';
import {
  FolderOutlined,
  UserOutlined,
  TeamOutlined,
  GlobalOutlined,
  StarOutlined,
  FileTextOutlined,
  FileImageOutlined,
  VideoCameraOutlined,
  CustomerServiceOutlined,
  FileZipOutlined,
  CodeOutlined,
  CloudUploadOutlined,
  HddOutlined,
  WarningFilled,
  CrownOutlined,
  DashboardOutlined,
  ShareAltOutlined,
  ThunderboltOutlined,
  AuditOutlined,
  RobotOutlined,
  LockOutlined
} from '@ant-design/icons';
import { formatBytes } from '../utils/fileHelpers';

export default function Sidebar({
  currentUser,
  currentFolderType,
  onSelectFolderType,
  selectedDepartment,
  onSelectDepartment,
  selectedCategory,
  onSelectCategory,
  selectedAiTopic,
  onSelectAiTopic,
  isFavoriteFilter,
  onToggleFavoriteFilter,
  stats,
  onOpenUploadModal,
  activeView, // 'drive' | 'admin'
  adminTab,
  onOpenAdminTab,
  onOpenAdminLogin
}) {
  const departments = ['Ban Giám Đốc', 'Kỹ Thuật', 'Kế Toán', 'Marketing', 'Nhân Sự'];
  const isAdmin = currentUser?.role === 'admin';

  const categories = [
    { key: 'all', label: 'Tất cả định dạng', icon: <FolderOutlined />, count: stats?.totalFiles || 0 },
    { key: 'document', label: 'Tài liệu', icon: <FileTextOutlined />, count: stats?.categories?.document || 0 },
    { key: 'image', label: 'Hình ảnh', icon: <FileImageOutlined />, count: stats?.categories?.image || 0 },
    { key: 'video', label: 'Video', icon: <VideoCameraOutlined />, count: stats?.categories?.video || 0 },
    { key: 'audio', label: 'Âm thanh', icon: <CustomerServiceOutlined />, count: stats?.categories?.audio || 0 },
    { key: 'archive', label: 'Tệp nén', icon: <FileZipOutlined />, count: stats?.categories?.archive || 0 },
    { key: 'code', label: 'Mã nguồn', icon: <CodeOutlined />, count: stats?.categories?.code || 0 }
  ];

  const adminMenuItems = [
    { key: 'overview', label: 'Tổng quan & Server', icon: <DashboardOutlined /> },
    { key: 'users', label: 'Người dùng & Quota', icon: <TeamOutlined /> },
    { key: 'shares', label: 'Quản lý Chia sẻ', icon: <ShareAltOutlined /> },
    { key: 'bandwidth', label: 'Băng thông & Bảo mật', icon: <ThunderboltOutlined /> },
    { key: 'logs', label: 'Nhật ký Audit', icon: <AuditOutlined /> },
    { key: 'ai', label: 'AI Phân loại File', icon: <RobotOutlined /> }
  ];

  const aiTopics = stats?.aiTopics ? Object.entries(stats.aiTopics) : [];

  const usedBytes = stats?.usedBytes || 0;
  const totalLimitBytes = stats?.totalLimitBytes || 5 * 1024 * 1024 * 1024;
  const usedPercentage = stats?.usedPercentage || 0;
  const isWarning = stats?.isWarning || usedPercentage >= 80;

  return (
    <aside
      className="unifiles-sidebar"
      style={{
        width: 272,
        minWidth: 272,
        backgroundColor: '#FFFFFF',
        borderRight: '1px solid #E2E8F0',
        padding: '20px 14px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        height: '100vh',
        boxSizing: 'border-box',
        overflowY: 'auto'
      }}
    >
      <div>
        {/* Brand Logo & Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18, paddingLeft: 4 }}>
          <img src="/logo.svg" alt="UniFiles Logo" style={{ width: 34, height: 34 }} />
          <div>
            <div style={{ fontSize: 17, fontWeight: 700, color: '#0F172A', letterSpacing: '-0.3px', lineHeight: 1.2 }}>
              UniFiles <span style={{ color: '#2563EB' }}>Loader</span>
            </div>
            <div style={{ fontSize: 11, color: '#64748B' }}>Enterprise & AI Cloud</div>
          </div>
        </div>

        {/* Primary Action Button */}
        <div style={{ marginBottom: 18 }}>
          <button
            id="btn-sidebar-upload"
            className="btn-primary-custom"
            style={{ width: '100%', cursor: 'pointer', padding: '10px 14px' }}
            onClick={onOpenUploadModal}
          >
            <CloudUploadOutlined style={{ fontSize: 18 }} />
            <span>Tải lên file mới</span>
          </button>
        </div>

        {/* SECTION 0: ADMIN MENU */}
        <div
          style={{
            marginBottom: 18,
            padding: 10,
            borderRadius: 10,
            backgroundColor: isAdmin ? '#FEF2F2' : '#F8FAFC',
            border: isAdmin ? '1px solid #FECACA' : '1px solid #E2E8F0'
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              textTransform: 'uppercase',
              color: isAdmin ? '#DC2626' : '#64748B',
              letterSpacing: '0.05em',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 6
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <CrownOutlined /> Menu Quản trị (Admin)
            </span>
          </div>

          {isAdmin ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {adminMenuItems.map((item) => {
                const isActive = activeView === 'admin' && adminTab === item.key;
                return (
                  <button
                    key={item.key}
                    id={`nav-admin-${item.key}`}
                    onClick={() => onOpenAdminTab(item.key)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      width: '100%',
                      padding: '7px 10px',
                      borderRadius: 6,
                      border: 'none',
                      background: isActive ? '#DC2626' : 'transparent',
                      color: isActive ? '#FFFFFF' : '#7F1D1D',
                      fontWeight: isActive ? 600 : 500,
                      fontSize: 12.5,
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 150ms ease'
                    }}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <button
              id="btn-open-admin-login"
              onClick={onOpenAdminLogin}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                width: '100%',
                padding: '8px 10px',
                borderRadius: 8,
                border: '1px solid #FECACA',
                background: '#FFFFFF',
                color: '#DC2626',
                fontWeight: 600,
                fontSize: 12.5,
                cursor: 'pointer'
              }}
            >
              <LockOutlined />
              <span>Đăng nhập Menu Admin</span>
            </button>
          )}
        </div>

        {/* SECTION 1: WORKSPACES */}
        <div style={{ marginBottom: 16 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              textTransform: 'uppercase',
              color: '#94A3B8',
              letterSpacing: '0.05em',
              padding: '4px 10px',
              marginBottom: 4
            }}
          >
            Không gian lưu trữ
          </div>

          <button
            id="nav-folder-personal"
            onClick={() => {
              onSelectFolderType('personal');
              onToggleFavoriteFilter(false);
              onSelectAiTopic('all');
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              width: '100%',
              padding: '8px 12px',
              borderRadius: 8,
              border: 'none',
              background: activeView === 'drive' && !isFavoriteFilter && currentFolderType === 'personal' ? '#EFF6FF' : 'transparent',
              color: activeView === 'drive' && !isFavoriteFilter && currentFolderType === 'personal' ? '#2563EB' : '#334155',
              fontWeight: activeView === 'drive' && !isFavoriteFilter && currentFolderType === 'personal' ? 600 : 400,
              fontSize: 13.5,
              cursor: 'pointer',
              marginBottom: 2
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <UserOutlined style={{ fontSize: 15, color: currentFolderType === 'personal' ? '#2563EB' : '#64748B' }} />
              <span>Thư mục cá nhân</span>
            </div>
          </button>

          {/* Department Drives */}
          <div style={{ marginTop: 2 }}>
            {isAdmin ? (
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 9,
                    padding: '6px 12px 4px 12px',
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: '#475569'
                  }}
                >
                  <TeamOutlined style={{ color: '#2563EB' }} />
                  <span>Phòng ban:</span>
                </div>
                <div style={{ paddingLeft: 12, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {departments.map((dept) => {
                    const isActive = activeView === 'drive' && !isFavoriteFilter && currentFolderType === 'department' && selectedDepartment === dept;
                    return (
                      <button
                        key={dept}
                        onClick={() => {
                          onSelectFolderType('department');
                          onSelectDepartment(dept);
                          onToggleFavoriteFilter(false);
                          onSelectAiTopic('all');
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          width: '100%',
                          padding: '6px 10px',
                          borderRadius: 6,
                          border: 'none',
                          background: isActive ? '#EFF6FF' : 'transparent',
                          color: isActive ? '#2563EB' : '#475569',
                          fontWeight: isActive ? 600 : 400,
                          fontSize: 13,
                          cursor: 'pointer'
                        }}
                      >
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          📁 {dept}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <button
                id="nav-folder-department"
                onClick={() => {
                  onSelectFolderType('department');
                  onSelectDepartment(currentUser?.department);
                  onToggleFavoriteFilter(false);
                  onSelectAiTopic('all');
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 8,
                  border: 'none',
                  background: activeView === 'drive' && !isFavoriteFilter && currentFolderType === 'department' ? '#EFF6FF' : 'transparent',
                  color: activeView === 'drive' && !isFavoriteFilter && currentFolderType === 'department' ? '#2563EB' : '#334155',
                  fontWeight: activeView === 'drive' && !isFavoriteFilter && currentFolderType === 'department' ? 600 : 400,
                  fontSize: 13.5,
                  cursor: 'pointer',
                  marginBottom: 2
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <TeamOutlined style={{ fontSize: 15, color: currentFolderType === 'department' ? '#2563EB' : '#64748B' }} />
                  <span>Phòng {currentUser?.department}</span>
                </div>
              </button>
            )}
          </div>

          <button
            id="nav-folder-public"
            onClick={() => {
              onSelectFolderType('public');
              onToggleFavoriteFilter(false);
              onSelectAiTopic('all');
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              width: '100%',
              padding: '8px 12px',
              borderRadius: 8,
              border: 'none',
              marginTop: 2,
              background: activeView === 'drive' && !isFavoriteFilter && currentFolderType === 'public' ? '#EFF6FF' : 'transparent',
              color: activeView === 'drive' && !isFavoriteFilter && currentFolderType === 'public' ? '#2563EB' : '#334155',
              fontWeight: activeView === 'drive' && !isFavoriteFilter && currentFolderType === 'public' ? 600 : 400,
              fontSize: 13.5,
              cursor: 'pointer'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <GlobalOutlined style={{ fontSize: 15, color: currentFolderType === 'public' ? '#2563EB' : '#64748B' }} />
              <span>Tài liệu toàn công ty</span>
            </div>
          </button>

          <button
            id="nav-cat-favorites"
            onClick={() => {
              onToggleFavoriteFilter(!isFavoriteFilter);
              onSelectAiTopic('all');
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              padding: '8px 12px',
              borderRadius: 8,
              border: 'none',
              marginTop: 2,
              background: activeView === 'drive' && isFavoriteFilter ? '#FEF9C3' : 'transparent',
              color: activeView === 'drive' && isFavoriteFilter ? '#854D0E' : '#334155',
              fontWeight: activeView === 'drive' && isFavoriteFilter ? 600 : 400,
              fontSize: 13.5,
              cursor: 'pointer'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <StarOutlined style={{ fontSize: 15, color: isFavoriteFilter ? '#CA8A04' : '#64748B' }} />
              <span>Được gắn dấu sao</span>
            </div>
          </button>
        </div>

        {/* SECTION 2: AI SMART TOPICS */}
        {aiTopics.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                textTransform: 'uppercase',
                color: '#94A3B8',
                letterSpacing: '0.05em',
                padding: '4px 10px',
                marginBottom: 4,
                display: 'flex',
                alignItems: 'center',
                gap: 5
              }}
            >
              <RobotOutlined style={{ color: '#7C3AED' }} /> AI Tự phân loại
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {aiTopics.map(([topic, count]) => {
                const isActive = activeView === 'drive' && selectedAiTopic === topic;
                return (
                  <button
                    key={topic}
                    onClick={() => {
                      onSelectFolderType('all');
                      onSelectCategory('all');
                      onToggleFavoriteFilter(false);
                      onSelectAiTopic(isActive ? 'all' : topic);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      width: '100%',
                      padding: '6px 10px',
                      borderRadius: 6,
                      border: 'none',
                      background: isActive ? '#F5F3FF' : 'transparent',
                      color: isActive ? '#7C3AED' : '#475569',
                      fontWeight: isActive ? 600 : 400,
                      fontSize: 12.5,
                      cursor: 'pointer'
                    }}
                  >
                    <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 185 }}>
                      🤖 {topic}
                    </span>
                    <span style={{ fontSize: 11, padding: '1px 6px', borderRadius: 999, background: '#F1F5F9', color: '#64748B' }}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* SECTION 3: CATEGORY FILTERS */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              textTransform: 'uppercase',
              color: '#94A3B8',
              letterSpacing: '0.05em',
              padding: '4px 10px',
              marginBottom: 2
            }}
          >
            Định dạng tập tin
          </div>

          {categories.map((cat) => {
            const isActive =
              activeView === 'drive' && !isFavoriteFilter && currentFolderType === 'all' && selectedAiTopic === 'all' && selectedCategory === cat.key;
            return (
              <button
                key={cat.key}
                onClick={() => {
                  onSelectFolderType('all');
                  onSelectCategory(cat.key);
                  onToggleFavoriteFilter(false);
                  onSelectAiTopic('all');
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '100%',
                  padding: '6px 10px',
                  borderRadius: 6,
                  border: 'none',
                  background: isActive ? '#EFF6FF' : 'transparent',
                  color: isActive ? '#2563EB' : '#475569',
                  fontWeight: isActive ? 600 : 400,
                  fontSize: 13,
                  cursor: 'pointer'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 14, color: isActive ? '#2563EB' : '#64748B' }}>{cat.icon}</span>
                  <span>{cat.label}</span>
                </div>
                <span
                  style={{
                    fontSize: 11,
                    padding: '1px 6px',
                    borderRadius: 999,
                    backgroundColor: isActive ? '#DBEAFE' : '#F1F5F9',
                    color: isActive ? '#1D4ED8' : '#64748B',
                    fontWeight: 500
                  }}
                >
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION 4: STORAGE QUOTA */}
      <div style={{ marginTop: 16, paddingTop: 12 }}>
        <div
          style={{
            backgroundColor: isWarning ? '#FEFCE8' : '#F8FAFC',
            border: `1px solid ${isWarning ? '#FEF08A' : '#E2E8F0'}`,
            borderRadius: 10,
            padding: 12
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: '#0F172A' }}>
              <HddOutlined style={{ color: isWarning ? '#CA8A04' : '#2563EB' }} />
              <span>{isAdmin ? 'Dung lượng Server' : 'Quota của bạn'}</span>
            </div>
            <span style={{ fontSize: 11.5, fontWeight: 600, color: isWarning ? '#CA8A04' : '#2563EB' }}>
              {usedPercentage}%
            </span>
          </div>

          <div className="custom-progress-track" style={{ height: 6, marginBottom: 6 }}>
            <div
              className={`custom-progress-bar ${isWarning ? 'warning' : ''}`}
              style={{ width: `${Math.max(usedPercentage, 2)}%` }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="text-caption" style={{ fontSize: 11 }}>
              {formatBytes(usedBytes)} / {formatBytes(totalLimitBytes)}
            </span>
            {isWarning && (
              <span style={{ color: '#CA8A04', fontSize: 11, fontWeight: 500 }}>
                <WarningFilled /> Sắp hết
              </span>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
