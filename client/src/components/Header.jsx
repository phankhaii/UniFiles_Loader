import React, { useState } from 'react';
import {
  SearchOutlined,
  AppstoreOutlined,
  BarsOutlined,
  ReloadOutlined,
  CloudUploadOutlined,
  EyeOutlined,
  FilterOutlined,
  CrownOutlined,
  WifiOutlined,
  KeyOutlined
} from '@ant-design/icons';
import { Input, Select, Tooltip, Badge, Tag } from 'antd';

export default function Header({
  title,
  currentUser,
  onOpenLoginModal,
  searchQuery,
  onSearchChange,
  viewMode,
  onViewModeChange,
  sortBy,
  sortOrder,
  onSortChange,
  onRefresh,
  loading,
  onOpenUploadModal,
  showQuickPeek,
  onToggleQuickPeek,
  onLogout,
  wsConnected,
  extensionFilter,
  onExtensionFilterChange,
  sizeRangeFilter,
  onSizeRangeFilterChange,
  timeRangeFilter,
  onTimeRangeFilterChange,
  onOpenAdminPanel,
  onOpenAdminLogin,
  onOpenChangePasswordModal
}) {
  const [showFilters, setShowFilters] = useState(false);

  const sortOptions = [
    { value: 'createdAt-desc', label: 'Mới tải lên nhất' },
    { value: 'createdAt-asc', label: 'Cũ nhất' },
    { value: 'name-asc', label: 'Tên file (A - Z)' },
    { value: 'name-desc', label: 'Tên file (Z - A)' },
    { value: 'size-desc', label: 'Dung lượng lớn nhất' },
    { value: 'size-asc', label: 'Dung lượng nhỏ nhất' }
  ];

  const currentSortKey = `${sortBy}-${sortOrder}`;
  const handleSelectSort = (value) => {
    const [newSortBy, newSortOrder] = value.split('-');
    onSortChange(newSortBy, newSortOrder);
  };

  const isAdmin = currentUser?.role === 'admin';
  const hasActiveAdvFilter = extensionFilter !== 'all' || sizeRangeFilter !== 'all' || timeRangeFilter !== 'all';

  return (
    <header style={{ marginBottom: 18, paddingBottom: 14, borderBottom: '1px solid #E2E8F0' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h1 className="text-h1" style={{ margin: 0, letterSpacing: '-0.3px', fontSize: 21, fontWeight: 700, color: '#0F172A' }}>
              {title}
            </h1>
            <Tooltip title={wsConnected ? 'Kết nối Real-time WebSocket đang hoạt động' : 'Đang kết nối lại WebSocket'}>
              <Tag color={wsConnected ? 'green' : 'default'} style={{ margin: 0, fontSize: 11 }}>
                <WifiOutlined /> {wsConnected ? 'Live' : 'Offline'}
              </Tag>
            </Tooltip>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {/* Quick Admin Button */}
          <Tooltip title={isAdmin ? 'Mở bảng điều khiển Admin' : 'Đăng nhập vào Menu Admin'}>
            <button
              id="btn-header-admin"
              onClick={isAdmin ? onOpenAdminPanel : onOpenAdminLogin}
              style={{
                border: '1px solid #FECACA',
                background: isAdmin ? '#DC2626' : '#FEF2F2',
                color: isAdmin ? '#FFFFFF' : '#DC2626',
                borderRadius: 8,
                padding: '6px 12px',
                height: 38,
                cursor: 'pointer',
                fontSize: 12.5,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}
            >
              <CrownOutlined />
              <span>{isAdmin ? 'Menu Admin' : 'Admin'}</span>
            </button>
          </Tooltip>

          {/* User Switcher */}
          <div
            id="btn-switch-user"
            onClick={onOpenLoginModal}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              backgroundColor: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: 8,
              padding: '5px 12px',
              cursor: 'pointer'
            }}
          >
            <div>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: '#0F172A', lineHeight: 1.2 }}>
                {currentUser?.name || 'Nhân viên'}
              </div>
              <div style={{ fontSize: 11, color: '#64748B', display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ color: isAdmin ? '#DC2626' : '#2563EB', fontWeight: 600 }}>
                  {isAdmin ? 'Admin' : 'Nhân viên'}
                </span>
                <span>• {currentUser?.department}</span>
              </div>
            </div>
          </div>

          {!isAdmin && (
            <Tooltip title="Đổi mật khẩu tài khoản">
              <button
                id="btn-header-change-password"
                onClick={onOpenChangePasswordModal}
                style={{
                  border: '1px solid #BFDBFE',
                  background: '#EFF6FF',
                  color: '#2563EB',
                  borderRadius: 8,
                  padding: '8px 10px',
                  height: 38,
                  cursor: 'pointer',
                  fontSize: 12.5,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5
                }}
              >
                <KeyOutlined />
                <span>Đổi mật khẩu</span>
              </button>
            </Tooltip>
          )}

          <Tooltip title="Đăng xuất khỏi hệ thống">
            <button
              id="btn-header-logout"
              onClick={onLogout}
              style={{
                border: '1px solid #FECACA',
                background: '#FEF2F2',
                color: '#DC2626',
                borderRadius: 8,
                padding: '8px 10px',
                height: 38,
                cursor: 'pointer',
                fontSize: 12.5,
                fontWeight: 600
              }}
            >
              Đăng xuất
            </button>
          </Tooltip>

          {/* Search Input */}
          <Input
            id="input-search-files"
            placeholder="Tìm tên file, tag, AI..."
            prefix={<SearchOutlined style={{ color: '#94A3B8' }} />}
            allowClear
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            style={{ width: 200, borderRadius: 8, height: 38 }}
          />

          {/* Advanced Filter Toggle */}
          <Tooltip title="Bộ lọc nâng cao (Định dạng, Kích thước, Thời gian)">
            <Badge dot={hasActiveAdvFilter}>
              <button
                onClick={() => setShowFilters(!showFilters)}
                style={{
                  border: `1px solid ${showFilters || hasActiveAdvFilter ? '#2563EB' : '#E2E8F0'}`,
                  background: showFilters || hasActiveAdvFilter ? '#EFF6FF' : '#FFFFFF',
                  color: showFilters || hasActiveAdvFilter ? '#2563EB' : '#475569',
                  borderRadius: 8,
                  padding: '8px 10px',
                  height: 38,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: 13
                }}
              >
                <FilterOutlined />
                <span>Lọc</span>
              </button>
            </Badge>
          </Tooltip>

          {/* Sort Select */}
          <Select
            id="select-sort-files"
            value={currentSortKey}
            onChange={handleSelectSort}
            options={sortOptions}
            style={{ width: 160, height: 38 }}
          />

          {/* Quick Peek Toggle */}
          <Tooltip title={showQuickPeek ? 'Ẩn thanh xem nhanh' : 'Bật thanh xem nhanh'}>
            <button
              id="btn-toggle-quick-peek"
              onClick={onToggleQuickPeek}
              style={{
                border: `1px solid ${showQuickPeek ? '#2563EB' : '#E2E8F0'}`,
                background: showQuickPeek ? '#EFF6FF' : '#FFFFFF',
                color: showQuickPeek ? '#2563EB' : '#475569',
                borderRadius: 8,
                padding: '8px 10px',
                height: 38,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                fontSize: 13
              }}
            >
              <EyeOutlined />
            </button>
          </Tooltip>

          {/* Grid vs Table */}
          <div style={{ display: 'flex', backgroundColor: '#F1F5F9', borderRadius: 8, padding: 3, border: '1px solid #E2E8F0' }}>
            <button
              id="btn-view-grid"
              onClick={() => onViewModeChange('grid')}
              style={{
                border: 'none',
                background: viewMode === 'grid' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'grid' ? '#2563EB' : '#64748B',
                borderRadius: 6,
                padding: '6px 9px',
                cursor: 'pointer'
              }}
            >
              <AppstoreOutlined />
            </button>
            <button
              id="btn-view-table"
              onClick={() => onViewModeChange('table')}
              style={{
                border: 'none',
                background: viewMode === 'table' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'table' ? '#2563EB' : '#64748B',
                borderRadius: 6,
                padding: '6px 9px',
                cursor: 'pointer'
              }}
            >
              <BarsOutlined />
            </button>
          </div>

          <Tooltip title="Làm mới">
            <button className="btn-secondary-custom" onClick={onRefresh} style={{ padding: '8px 10px', height: 38 }} disabled={loading}>
              <ReloadOutlined spin={loading} />
            </button>
          </Tooltip>

          <button id="btn-header-upload" className="btn-primary-custom" onClick={onOpenUploadModal} style={{ height: 38 }}>
            <CloudUploadOutlined />
            <span>Tải file lên</span>
          </button>
        </div>
      </div>

      {/* Collapsible Advanced Filters Row */}
      {showFilters && (
        <div
          style={{
            marginTop: 12,
            padding: '10px 14px',
            backgroundColor: '#FFFFFF',
            borderRadius: 10,
            border: '1px solid #E2E8F0',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap'
          }}
        >
          <span style={{ fontSize: 12.5, fontWeight: 600, color: '#475569' }}>Bộ lọc nâng cao:</span>

          <Select
            value={extensionFilter}
            onChange={onExtensionFilterChange}
            style={{ width: 150 }}
            options={[
              { value: 'all', label: 'Đuôi file: Tất cả' },
              { value: 'pdf', label: '.pdf' },
              { value: 'png', label: '.png' },
              { value: 'jpg', label: '.jpg' },
              { value: 'mp4', label: '.mp4' },
              { value: 'xlsx', label: '.xlsx' },
              { value: 'docx', label: '.docx' },
              { value: 'json', label: '.json' },
              { value: 'txt', label: '.txt' },
              { value: 'zip', label: '.zip' }
            ]}
          />

          <Select
            value={sizeRangeFilter}
            onChange={onSizeRangeFilterChange}
            style={{ width: 170 }}
            options={[
              { value: 'all', label: 'Kích thước: Tất cả' },
              { value: 'small', label: 'Nhỏ (< 1 MB)' },
              { value: 'medium', label: 'Trung bình (1 - 50 MB)' },
              { value: 'large', label: 'Lớn (> 50 MB)' }
            ]}
          />

          <Select
            value={timeRangeFilter}
            onChange={onTimeRangeFilterChange}
            style={{ width: 165 }}
            options={[
              { value: 'all', label: 'Thời gian: Tất cả' },
              { value: 'today', label: 'Hôm nay (24h)' },
              { value: '7d', label: '7 ngày gần đây' },
              { value: '30d', label: '30 ngày gần đây' }
            ]}
          />

          {hasActiveAdvFilter && (
            <button
              className="btn-secondary-custom"
              style={{ padding: '4px 10px', fontSize: 12 }}
              onClick={() => {
                onExtensionFilterChange('all');
                onSizeRangeFilterChange('all');
                onTimeRangeFilterChange('all');
              }}
            >
              Xóa bộ lọc
            </button>
          )}
        </div>
      )}
    </header>
  );
}
