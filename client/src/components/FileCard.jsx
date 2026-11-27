import React from 'react';
import {
  StarOutlined,
  StarFilled,
  DownloadOutlined,
  EyeOutlined,
  ShareAltOutlined,
  MoreOutlined,
  EditOutlined,
  DeleteOutlined,
  RobotOutlined,
  FolderOpenOutlined,
  SafetyCertificateOutlined
} from '@ant-design/icons';
import { Dropdown, Tooltip, Tag } from 'antd';
import { formatBytes, formatDate, getCategoryInfo } from '../utils/fileHelpers';

export default function FileCard({
  file,
  isSelected,
  onSelect,
  onPreview,
  onDownload,
  onShare,
  onRename,
  onMove,
  onAiClassify,
  onDelete,
  onToggleFavorite,
  canDelete = true
}) {
  const catInfo = getCategoryInfo(file.category);
  const isImage = file.category === 'image';
  const previewUrl = `/api/files/${file.id}/preview`;

  const menuItems = [
    {
      key: 'preview',
      icon: <EyeOutlined />,
      label: 'Xem trước',
      onClick: () => onPreview(file)
    },
    {
      key: 'download',
      icon: <DownloadOutlined />,
      label: 'Tải về máy',
      onClick: () => onDownload(file)
    },
    {
      key: 'share',
      icon: <ShareAltOutlined />,
      label: 'Chia sẻ bảo mật & QR',
      onClick: () => onShare(file)
    },
    {
      key: 'ai',
      icon: <RobotOutlined style={{ color: '#7C3AED' }} />,
      label: 'AI Phân loại & Tóm tắt',
      onClick: () => onAiClassify && onAiClassify(file)
    },
    {
      key: 'move',
      icon: <FolderOpenOutlined />,
      label: 'Di chuyển thư mục',
      onClick: () => onMove && onMove(file)
    },
    {
      key: 'rename',
      icon: <EditOutlined />,
      label: 'Đổi tên file',
      onClick: () => onRename(file)
    },
    ...(canDelete
      ? [
          { type: 'divider' },
          {
            key: 'delete',
            icon: <DeleteOutlined style={{ color: '#DC2626' }} />,
            label: <span style={{ color: '#DC2626' }}>Xóa file</span>,
            onClick: () => onDelete(file)
          }
        ]
      : [])
  ];

  return (
    <div
      className="file-card-item"
      id={`file-card-${file.id}`}
      onClick={() => onSelect(file)}
      style={{
        borderRadius: 10,
        padding: 12,
        backgroundColor: '#FFFFFF',
        border: isSelected ? '2px solid #2563EB' : '1px solid #E2E8F0',
        minHeight: 195,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        userSelect: 'none',
        boxShadow: isSelected ? '0 0 0 3px rgba(37, 99, 235, 0.12)' : '0 1px 3px rgba(0,0,0,0.02)',
        transition: 'border-color 150ms ease, box-shadow 150ms ease'
      }}
    >
      {/* Top row: Category tag & favorite & more */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 }}>
          <span
            style={{
              padding: '2px 8px',
              borderRadius: 4,
              backgroundColor: catInfo.bgColor,
              color: catInfo.color,
              fontSize: 11,
              fontWeight: 600,
              flexShrink: 0
            }}
          >
            {catInfo.label}
          </span>
          {file.sha256 && (
            <Tooltip title={`SHA-256: ${file.sha256}`}>
              <SafetyCertificateOutlined style={{ color: '#16A34A', fontSize: 13 }} />
            </Tooltip>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(file);
            }}
            style={{
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              padding: 4,
              display: 'flex',
              alignItems: 'center',
              color: file.isFavorite ? '#EAB308' : '#CBD5E1'
            }}
            title={file.isFavorite ? 'Bỏ yêu thích' : 'Thêm yêu thích'}
          >
            {file.isFavorite ? <StarFilled style={{ fontSize: 15, color: '#EAB308' }} /> : <StarOutlined style={{ fontSize: 15 }} />}
          </button>

          <Dropdown menu={{ items: menuItems }} trigger={['click']} placement="bottomRight">
            <button
              onClick={(e) => e.stopPropagation()}
              style={{
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                padding: '4px 6px',
                borderRadius: 6,
                color: '#64748B'
              }}
            >
              <MoreOutlined style={{ fontSize: 16 }} />
            </button>
          </Dropdown>
        </div>
      </div>

      {/* Thumbnail Preview */}
      <div
        onClick={(e) => {
          e.stopPropagation();
          onPreview(file);
        }}
        title="Nhấp để xem trước"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: 96,
          backgroundColor: isImage ? '#0F172A' : '#F8FAFC',
          borderRadius: 8,
          marginBottom: 10,
          overflow: 'hidden',
          cursor: 'pointer',
          position: 'relative',
          border: '1px solid #F1F5F9'
        }}
      >
        {isImage ? (
          <img
            src={previewUrl}
            alt={file.name}
            loading="lazy"
            style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 6 }}
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
            <div style={{ fontSize: 32, color: catInfo.color }}>{catInfo.icon}</div>
            <span style={{ fontSize: 11, color: '#94A3B8' }}>Nhấp để xem trước</span>
          </div>
        )}
      </div>

      {/* File Info + AI Badge */}
      <div>
        <Tooltip title={file.name} placement="topLeft">
          <div
            onClick={(e) => {
              e.stopPropagation();
              onPreview(file);
            }}
            style={{
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              marginBottom: 4,
              color: '#0F172A',
              fontSize: 13.5,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            {file.name}
          </div>
        </Tooltip>

        {file.aiClassification?.aiTopic && (
          <div style={{ marginBottom: 4 }}>
            <Tooltip title={file.aiClassification.summary}>
              <Tag color="purple" style={{ fontSize: 10.5, margin: 0, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                🤖 {file.aiClassification.aiTopic} ({file.aiClassification.confidence}%)
              </Tag>
            </Tooltip>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12, color: '#64748B' }}>
          <span>{formatBytes(file.size)}</span>
          <span style={{ color: '#94A3B8' }}>{formatDate(file.createdAt)}</span>
        </div>
      </div>

      {/* Action Footer */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: 10,
          paddingTop: 8,
          borderTop: '1px solid #F1F5F9'
        }}
      >
        <button
          onClick={(e) => {
            e.stopPropagation();
            onPreview(file);
          }}
          style={{
            border: 'none',
            background: '#EFF6FF',
            color: '#2563EB',
            fontSize: 12,
            fontWeight: 500,
            padding: '5px 10px',
            borderRadius: 6,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 5
          }}
        >
          <EyeOutlined />
          <span>Xem trước</span>
        </button>

        <div style={{ display: 'flex', gap: 5 }}>
          <Tooltip title="AI Phân loại">
            <button
            onClick={(e) => {
              e.stopPropagation();
              if (onAiClassify) onAiClassify(file);
            }}
              style={{
                border: 'none',
                background: '#F5F3FF',
                borderRadius: 6,
                padding: '5px 8px',
                cursor: 'pointer',
                color: '#7C3AED',
                fontSize: 12
              }}
            >
              <RobotOutlined />
            </button>
          </Tooltip>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onShare(file);
            }}
            style={{
              border: 'none',
              background: '#F1F5F9',
              borderRadius: 6,
              padding: '5px 8px',
              cursor: 'pointer',
              color: '#475569',
              fontSize: 12
            }}
            title="Chia sẻ"
          >
            <ShareAltOutlined />
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onDownload(file);
            }}
            style={{
              border: 'none',
              background: '#F1F5F9',
              borderRadius: 6,
              padding: '5px 8px',
              cursor: 'pointer',
              color: '#475569',
              fontSize: 12
            }}
            title="Tải về máy"
          >
            <DownloadOutlined />
          </button>
        </div>
      </div>
    </div>
  );
}
