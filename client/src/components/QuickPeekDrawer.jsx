import React, { useState, useEffect } from 'react';
import {
  CloseOutlined,
  DownloadOutlined,
  ShareAltOutlined,
  EyeOutlined,
  UserOutlined,
  TeamOutlined,
  FileTextOutlined
} from '@ant-design/icons';
import { Tooltip, Tag } from 'antd';
import { formatBytes, formatDate, getCategoryInfo } from '../utils/fileHelpers';
import axios from 'axios';

export default function QuickPeekDrawer({ file, visible, onClose, onDownload, onShare }) {
  const [textContent, setTextContent] = useState('');
  const [loadingText, setLoadingText] = useState(false);

  useEffect(() => {
    if (file && (file.category === 'code' || file.name.endsWith('.txt') || file.name.endsWith('.json'))) {
      setLoadingText(true);
      axios
        .get(`/api/files/${file.id}/preview`, { responseType: 'text' })
        .then((res) => setTextContent(res.data))
        .catch(() => setTextContent(''))
        .finally(() => setLoadingText(false));
    } else {
      setTextContent('');
    }
  }, [file]);

  if (!visible || !file) return null;

  const catInfo = getCategoryInfo(file.category);
  const previewUrl = `/api/files/${file.id}/preview`;
  const isImage = file.category === 'image';
  const isVideo = file.category === 'video';
  const isAudio = file.category === 'audio';
  const isPdf = file.mimetype === 'application/pdf';

  return (
    <aside
      id="quick-peek-drawer"
      style={{
        width: 380,
        minWidth: 380,
        backgroundColor: '#FFFFFF',
        borderLeft: '1px solid #E2E8F0',
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        zIndex: 10,
        boxShadow: '-4px 0 16px rgba(0, 0, 0, 0.04)',
        animation: 'slideInRight 180ms cubic-bezier(0.4, 0, 0.2, 1) forwards'
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '16px 20px',
          borderBottom: '1px solid #E2E8F0'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <EyeOutlined style={{ color: '#2563EB', fontSize: 16 }} />
          <span style={{ fontSize: 15, fontWeight: 600, color: '#0F172A' }}>
            Xem nhanh tập tin
          </span>
        </div>
        <button
          onClick={onClose}
          style={{
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
            padding: 4,
            borderRadius: 6,
            color: '#64748B'
          }}
        >
          <CloseOutlined />
        </button>
      </div>

      {/* Body */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
        {/* Instant Preview Container */}
        <div
          style={{
            width: '100%',
            height: 220,
            borderRadius: 10,
            backgroundColor: '#0F172A',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            marginBottom: 16,
            position: 'relative'
          }}
        >
          {isImage ? (
            <img
              src={previewUrl}
              alt={file.name}
              style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }}
            />
          ) : isVideo ? (
            <video src={previewUrl} controls style={{ width: '100%', maxHeight: '100%' }} />
          ) : isAudio ? (
            <div style={{ textAlign: 'center', padding: 20 }}>
              <div style={{ color: '#FFFFFF', marginBottom: 10, fontSize: 13 }}>🎵 {file.name}</div>
              <audio src={previewUrl} controls style={{ width: '100%' }} />
            </div>
          ) : textContent ? (
            <div
              style={{
                width: '100%',
                height: '100%',
                padding: 12,
                color: '#38BDF8',
                backgroundColor: '#020617',
                fontFamily: 'monospace',
                fontSize: 11,
                overflowY: 'auto',
                whiteSpace: 'pre-wrap'
              }}
            >
              {loadingText ? 'Đang đọc...' : textContent}
            </div>
          ) : (
            <div style={{ textAlign: 'center', color: '#94A3B8' }}>
              <div style={{ marginBottom: 8 }}>{catInfo.icon}</div>
              <div style={{ fontSize: 12, color: '#F8FAFC' }}>{file.name}</div>
            </div>
          )}
        </div>

        {/* File Name & Tags */}
        <div style={{ marginBottom: 16 }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, color: '#0F172A', lineHeight: 1.3, marginBottom: 6, wordBreak: 'break-all' }}>
            {file.name}
          </h2>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <span
              style={{
                padding: '2px 8px',
                borderRadius: 6,
                backgroundColor: catInfo.bgColor,
                color: catInfo.color,
                fontSize: 11,
                fontWeight: 600
              }}
            >
              {catInfo.label}
            </span>
            <span
              style={{
                padding: '2px 8px',
                borderRadius: 6,
                backgroundColor: file.folderType === 'personal' ? '#EFF6FF' : file.folderType === 'department' ? '#DCFCE7' : '#F1F5F9',
                color: file.folderType === 'personal' ? '#2563EB' : file.folderType === 'department' ? '#15803D' : '#475569',
                fontSize: 11,
                fontWeight: 600
              }}
            >
              {file.folderType === 'personal' ? 'Cá nhân (My Drive)' : file.folderType === 'department' ? `Phòng ${file.department}` : 'Toàn công ty'}
            </span>
          </div>
        </div>

        {/* Text Snippet / Content Preview if available */}
        {file.snippet && !textContent && (
          <div
            style={{
              padding: 12,
              borderRadius: 8,
              backgroundColor: '#F8FAFC',
              border: '1px solid #E2E8F0',
              marginBottom: 16
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 600, color: '#64748B', textTransform: 'uppercase', marginBottom: 4 }}>
              Trích đoạn nội dung:
            </div>
            <div style={{ fontSize: 12, color: '#334155', lineHeight: 1.4, fontStyle: 'italic' }}>
              "{file.snippet}"
            </div>
          </div>
        )}

        {/* Metadata Details */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            padding: 14,
            borderRadius: 8,
            backgroundColor: '#F8FAFC',
            border: '1px solid #E2E8F0',
            fontSize: 12.5,
            marginBottom: 20
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748B' }}>Dung lượng:</span>
            <span style={{ fontWeight: 600, color: '#0F172A' }}>{formatBytes(file.size)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748B' }}>Người tải lên:</span>
            <span style={{ fontWeight: 600, color: '#0F172A' }}>{file.uploaderName || 'Admin'}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748B' }}>Phòng ban:</span>
            <span style={{ fontWeight: 500, color: '#2563EB' }}>{file.department || 'Chung'}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748B' }}>Ngày tải lên:</span>
            <span style={{ color: '#0F172A' }}>{formatDate(file.createdAt)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748B' }}>Lượt tải:</span>
            <span style={{ color: '#0F172A' }}>{file.downloadCount || 0} lần</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button
            className="btn-primary-custom"
            onClick={() => onDownload(file)}
            style={{ width: '100%', padding: '9px 14px' }}
          >
            <DownloadOutlined />
            <span>Tải về máy ({formatBytes(file.size)})</span>
          </button>

          <button
            className="btn-secondary-custom"
            onClick={() => onShare(file)}
            style={{ width: '100%', padding: '9px 14px' }}
          >
            <ShareAltOutlined />
            <span>Chia sẻ & Tạo mã QR</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
