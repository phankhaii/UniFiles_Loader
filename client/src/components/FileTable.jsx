import React from 'react';
import { Table, Tooltip, Dropdown, Tag } from 'antd';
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
import { formatBytes, formatDate, getCategoryInfo } from '../utils/fileHelpers';

export default function FileTable({
  files,
  selectedFileId,
  onSelect,
  loading,
  onPreview,
  onDownload,
  onShare,
  onRename,
  onMove,
  onAiClassify,
  onDelete,
  onToggleFavorite,
  currentUser
}) {
  const columns = [
    {
      title: 'Tên tập tin & Phân loại AI',
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => {
        const catInfo = getCategoryInfo(record.category);
        const isImage = record.category === 'image';
        const previewUrl = `/api/files/${record.id}/preview`;

        return (
          <div
            style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}
            onClick={() => onPreview(record)}
          >
            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(record);
              }}
              style={{
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                padding: 0,
                color: record.isFavorite ? '#EAB308' : '#CBD5E1',
                fontSize: 16
              }}
            >
              {record.isFavorite ? <StarFilled style={{ color: '#EAB308' }} /> : <StarOutlined />}
            </button>

            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                backgroundColor: isImage ? '#0F172A' : catInfo.bgColor,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                overflow: 'hidden'
              }}
            >
              {isImage ? (
                <img src={previewUrl} alt={text} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                React.cloneElement(catInfo.icon, { style: { fontSize: 18, color: catInfo.color } })
              )}
            </div>

            <div style={{ minWidth: 0 }}>
              <div
                className="text-body-medium"
                style={{
                  color: '#0F172A',
                  fontWeight: 600,
                  maxWidth: 280,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{text}</span>
                {record.sha256 && (
                  <Tooltip title={`SHA-256: ${record.sha256}`}>
                    <SafetyCertificateOutlined style={{ color: '#16A34A', fontSize: 13, flexShrink: 0 }} />
                  </Tooltip>
                )}
              </div>
              {record.aiClassification?.aiTopic && (
                <div style={{ marginTop: 2 }}>
                  <Tag color="purple" style={{ fontSize: 10.5, margin: 0 }}>
                    🤖 {record.aiClassification.aiTopic} ({record.aiClassification.confidence}%)
                  </Tag>
                </div>
              )}
            </div>
          </div>
        );
      }
    },
    {
      title: 'Vị trí lưu trữ',
      dataIndex: 'folderType',
      key: 'folderType',
      width: 160,
      render: (folderType, record) => {
        let label = 'Toàn công ty';
        let bg = '#F1F5F9';
        let color = '#475569';

        if (folderType === 'personal') {
          label = 'Cá nhân (My Drive)';
          bg = '#EFF6FF';
          color = '#2563EB';
        } else if (folderType === 'department') {
          label = `Phòng ${record.department}`;
          bg = '#DCFCE7';
          color = '#15803D';
        }

        return (
          <span
            style={{
              padding: '3px 8px',
              borderRadius: 6,
              backgroundColor: bg,
              color,
              fontSize: 11.5,
              fontWeight: 600
            }}
          >
            {label}
          </span>
        );
      }
    },
    {
      title: 'Người tải lên',
      dataIndex: 'uploaderName',
      key: 'uploaderName',
      width: 150,
      render: (name, record) => (
        <div>
          <div style={{ fontSize: 13, fontWeight: 500, color: '#0F172A' }}>{name || 'Admin'}</div>
          <div style={{ fontSize: 11, color: '#94A3B8' }}>{record.department || 'Ban Giám Đốc'}</div>
        </div>
      )
    },
    {
      title: 'Dung lượng',
      dataIndex: 'size',
      key: 'size',
      width: 105,
      render: (size) => <span className="text-body">{formatBytes(size)}</span>
    },
    {
      title: 'Ngày tải',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 135,
      render: (date) => <span className="text-caption" style={{ color: '#64748B' }}>{formatDate(date)}</span>
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 195,
      align: 'right',
      render: (_, record) => {
        const allowDelete = currentUser?.role === 'admin' || record.uploaderEmail === currentUser?.email;
        const menuItems = [
          {
            key: 'preview-modal',
            icon: <EyeOutlined />,
            label: 'Xem toàn màn hình',
            onClick: () => onPreview(record)
          },
          {
            key: 'ai',
            icon: <RobotOutlined style={{ color: '#7C3AED' }} />,
            label: 'AI Phân loại & Tóm tắt',
            onClick: () => onAiClassify && onAiClassify(record)
          },
          {
            key: 'move',
            icon: <FolderOpenOutlined />,
            label: 'Di chuyển thư mục',
            onClick: () => onMove && onMove(record)
          },
          {
            key: 'rename',
            icon: <EditOutlined />,
            label: 'Đổi tên',
            onClick: () => onRename(record)
          },
          ...(allowDelete
            ? [
                { type: 'divider' },
                {
                  key: 'delete',
                  icon: <DeleteOutlined style={{ color: '#DC2626' }} />,
                  label: <span style={{ color: '#DC2626' }}>Xóa file</span>,
                  onClick: () => onDelete(record)
                }
              ]
            : [])
        ];

        return (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 5 }}>
            <Tooltip title="Xem trước">
              <button
                onClick={(e) => { e.stopPropagation(); onPreview(record); }}
                style={{ border: 'none', background: '#EFF6FF', borderRadius: 6, padding: '6px 8px', cursor: 'pointer', color: '#2563EB' }}
              >
                <EyeOutlined />
              </button>
            </Tooltip>

            <Tooltip title="AI Phân loại">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (onAiClassify) onAiClassify(record);
                }}
                style={{ border: 'none', background: '#F5F3FF', borderRadius: 6, padding: '6px 8px', cursor: 'pointer', color: '#7C3AED' }}
              >
                <RobotOutlined />
              </button>
            </Tooltip>

            <Tooltip title="Chia sẻ & QR">
              <button
                onClick={(e) => { e.stopPropagation(); onShare(record); }}
                style={{ border: 'none', background: '#F1F5F9', borderRadius: 6, padding: '6px 8px', cursor: 'pointer', color: '#334155' }}
              >
                <ShareAltOutlined />
              </button>
            </Tooltip>

            <Tooltip title="Tải về máy">
              <button
                onClick={(e) => { e.stopPropagation(); onDownload(record); }}
                style={{ border: 'none', background: '#EFF6FF', borderRadius: 6, padding: '6px 8px', cursor: 'pointer', color: '#2563EB' }}
              >
                <DownloadOutlined />
              </button>
            </Tooltip>

            <Dropdown menu={{ items: menuItems }} trigger={['click']} placement="bottomRight">
              <button
                onClick={(e) => e.stopPropagation()}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: '6px 4px', borderRadius: 6, color: '#64748B' }}
              >
                <MoreOutlined />
              </button>
            </Dropdown>
          </div>
        );
      }
    }
  ];

  return (
    <div style={{ backgroundColor: '#FFFFFF', borderRadius: 12, border: '1px solid #E2E8F0', overflow: 'hidden' }}>
      <Table
        dataSource={files}
        columns={columns}
        rowKey="id"
        loading={loading}
        pagination={{ pageSize: 10, showSizeChanger: true, pageSizeOptions: ['10', '20', '50'] }}
        rowClassName={(record) => (record.id === selectedFileId ? 'ant-table-row-selected' : '')}
        onRow={(record) => ({
          onClick: () => onSelect(record)
        })}
      />
    </div>
  );
}
