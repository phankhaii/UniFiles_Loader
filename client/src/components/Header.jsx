import React from 'react';
import {
  SearchOutlined,
  AppstoreOutlined,
  BarsOutlined,
  ReloadOutlined,
  CloudUploadOutlined,
  UserSwitchOutlined,
  EyeOutlined,
  CrownOutlined
} from '@ant-design/icons';
import { Input, Select, Tooltip, Tag } from 'antd';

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
  onLogout
}) {
  const sortOptions = [
    { value: 'createdAt-desc', label: 'Mới tải lên nhất' },
    { value: 'createdAt-asc', label: 'Cũ nhất' },
    { value: 'name-asc', label: 'Tên file (A - Z)' },
    { value: 'name-desc', label: 'Tên file (Z - A)' },
    { value: 'size-desc', label: 'Dung lượng lớn nhất' },
    { value: 'size-asc', label: 'Dung lượng nhỏ nhất' },
  ];

  const currentSortKey = `${sortBy}-${sortOrder}`;

  const handleSelectSort = (value) => {
    const [newSortBy, newSortOrder] = value.split('-');
    onSortChange(newSortBy, newSortOrder);
  };

  const isAdmin = currentUser?.role === 'admin';

  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 16,
        marginBottom: 20,
        paddingBottom: 16,
        borderBottom: '1px solid #E2E8F0'
      }}
    >
      <div>
        <h1 className="text-h1" style={{ margin: 0, letterSpacing: '-0.3px', fontSize: 22, fontWeight: 700, color: '#0F172A' }}>
          {title}
        </h1>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        {/* Current User & Role Switcher */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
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
              padding: '6px 14px',
              cursor: 'pointer',
              transition: 'border-color 150ms ease'
            }}
            onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#2563EB')}
            onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#E2E8F0')}
          >
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#0F172A', lineHeight: 1.2 }}>
                {currentUser?.name || 'Nhân viên'}
              </div>
              <div style={{ fontSize: 11, color: '#64748B', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                <span style={{ color: isAdmin ? '#DC2626' : '#2563EB', fontWeight: 600 }}>
                  {isAdmin ? 'Admin' : 'Nhân viên'}
                </span>
                <span>• {currentUser?.department}</span>
              </div>
            </div>
          </div>

          {/* Logout Button */}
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
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                transition: 'all 150ms ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#DC2626';
                e.currentTarget.style.color = '#FFFFFF';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = '#FEF2F2';
                e.currentTarget.style.color = '#DC2626';
              }}
            >
              <span>Đăng xuất</span>
            </button>
          </Tooltip>
        </div>

        {/* Search Input */}
        <Input
          id="input-search-files"
          placeholder="Tìm kiếm file, người tạo..."
          prefix={<SearchOutlined style={{ color: '#94A3B8' }} />}
          allowClear
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          style={{
            width: 210,
            borderRadius: 8,
            backgroundColor: '#FFFFFF',
            borderColor: '#E2E8F0',
            height: 38
          }}
        />

        {/* Sort Select */}
        <Select
          id="select-sort-files"
          value={currentSortKey}
          onChange={handleSelectSort}
          options={sortOptions}
          style={{ width: 165, height: 38 }}
          dropdownStyle={{ borderRadius: 8 }}
        />

        {/* Quick Peek Split-View Toggle Button */}
        <Tooltip title={showQuickPeek ? 'Ẩn thanh xem nhanh' : 'Bật thanh xem nhanh bên phải'}>
          <button
            id="btn-toggle-quick-peek"
            onClick={onToggleQuickPeek}
            style={{
              border: `1px solid ${showQuickPeek ? '#2563EB' : '#E2E8F0'}`,
              background: showQuickPeek ? '#EFF6FF' : '#FFFFFF',
              color: showQuickPeek ? '#2563EB' : '#475569',
              borderRadius: 8,
              padding: '8px 12px',
              height: 38,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 13,
              fontWeight: 500
            }}
          >
            <EyeOutlined />
            <span>Xem nhanh</span>
          </button>
        </Tooltip>

        {/* View Switcher: Grid vs Table */}
        <div
          style={{
            display: 'flex',
            backgroundColor: '#F1F5F9',
            borderRadius: 8,
            padding: 3,
            border: '1px solid #E2E8F0'
          }}
        >
          <Tooltip title="Chế độ Lưới (Grid)">
            <button
              id="btn-view-grid"
              onClick={() => onViewModeChange('grid')}
              style={{
                border: 'none',
                background: viewMode === 'grid' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'grid' ? '#2563EB' : '#64748B',
                boxShadow: viewMode === 'grid' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                borderRadius: 6,
                padding: '6px 10px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center'
              }}
            >
              <AppstoreOutlined style={{ fontSize: 16 }} />
            </button>
          </Tooltip>
          <Tooltip title="Chế độ Danh sách (Table)">
            <button
              id="btn-view-table"
              onClick={() => onViewModeChange('table')}
              style={{
                border: 'none',
                background: viewMode === 'table' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'table' ? '#2563EB' : '#64748B',
                boxShadow: viewMode === 'table' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                borderRadius: 6,
                padding: '6px 10px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center'
              }}
            >
              <BarsOutlined style={{ fontSize: 16 }} />
            </button>
          </Tooltip>
        </div>

        {/* Refresh button */}
        <Tooltip title="Làm mới dữ liệu">
          <button
            id="btn-refresh-files"
            className="btn-secondary-custom"
            onClick={onRefresh}
            style={{ padding: '8px 12px', height: 38 }}
            disabled={loading}
          >
            <ReloadOutlined spin={loading} style={{ fontSize: 14 }} />
          </button>
        </Tooltip>

        {/* Primary Upload Button in Header */}
        <button
          id="btn-header-upload"
          className="btn-primary-custom"
          onClick={onOpenUploadModal}
          style={{ height: 38 }}
        >
          <CloudUploadOutlined style={{ fontSize: 16 }} />
          <span>Tải file lên</span>
        </button>
      </div>
    </header>
  );
}
