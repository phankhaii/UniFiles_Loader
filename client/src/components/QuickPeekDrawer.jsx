import React, { useState, useEffect } from 'react';
import {
  CloseOutlined,
  DownloadOutlined,
  ShareAltOutlined,
  EyeOutlined,
  RobotOutlined,
  SafetyCertificateOutlined
} from '@ant-design/icons';
import { Tag } from 'antd';
import { formatBytes, formatDate, getCategoryInfo } from '../utils/fileHelpers';
import axios from 'axios';

export default function QuickPeekDrawer({ file, visible, onClose, onDownload, onShare, onAiClassify }) {
  const [loadedState, setLoadedState] = useState({ id: null, content: '' });

  const isTextPreviewable = Boolean(
    file && (file.category === 'code' || file.name.endsWith('.txt') || file.name.endsWith('.json'))
  );

  useEffect(() => {
    if (!file || !isTextPreviewable) return;
    let cancelled = false;
    axios
      .get(`/api/files/${file.id}/preview`, {
        responseType: 'text',
        transformResponse: [(data) => data]
      })
      .then((res) => {
        if (!cancelled) {
          const text = typeof res.data === 'string' ? res.data : JSON.stringify(res.data, null, 2);
          setLoadedState({ id: file.id, content: text });
        }
      })
      .catch(() => {
        if (!cancelled) setLoadedState({ id: file.id, content: '' });
      });
    return () => {
      cancelled = true;
    };
  }, [file, isTextPreviewable]);

  if (!visible || !file) return null;

  const loadingText = Boolean(isTextPreviewable && loadedState.id !== file.id);
  const textContent = loadedState.id === file.id ? loadedState.content : '';

  const catInfo = getCategoryInfo(file.category);
  const previewUrl = `/api/files/${file.id}/preview`;
  const isImage = file.category === 'image';
  const isVideo = file.category === 'video';
  const isAudio = file.category === 'audio';
  const ai = file.aiClassification;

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
        boxShadow: '-4px 0 16px rgba(0, 0, 0, 0.04)'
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
          <span style={{ fontSize: 15, fontWeight: 600, color: '#0F172A' }}>Xem nhanh & AI</span>
        </div>
        <button
          onClick={onClose}
          style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 4, borderRadius: 6, color: '#64748B' }}
        >
          <CloseOutlined />
        </button>
      </div>

      {/* Body */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
        {/* Preview Box */}
        <div
          style={{
            width: '100%',
            height: 200,
            borderRadius: 10,
            backgroundColor: '#0F172A',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            marginBottom: 16
          }}
        >
          {isImage ? (
            <img src={previewUrl} alt={file.name} style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }} />
          ) : isVideo ? (
            <video src={previewUrl} controls style={{ width: '100%', maxHeight: '100%' }} />
          ) : isAudio ? (
            <div style={{ textAlign: 'center', padding: 20, width: '100%' }}>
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
        <div style={{ marginBottom: 14 }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, color: '#0F172A', lineHeight: 1.3, marginBottom: 6, wordBreak: 'break-all' }}>
            {file.name}
          </h2>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <Tag color="blue">{catInfo.label}</Tag>
            <Tag color={file.folderType === 'personal' ? 'geekblue' : file.folderType === 'department' ? 'green' : 'default'}>
              {file.folderType === 'personal' ? 'Cá nhân' : file.folderType === 'department' ? `Phòng ${file.department}` : 'Toàn công ty'}
            </Tag>
            {file.sha256 && (
              <Tag icon={<SafetyCertificateOutlined />} color="success">
                SHA-256 Verified
              </Tag>
            )}
          </div>
        </div>

        {/* AI Classification Box */}
        <div
          style={{
            padding: 12,
            borderRadius: 10,
            backgroundColor: '#F5F3FF',
            border: '1px solid #DDD6FE',
            marginBottom: 14
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#6D28D9', display: 'flex', alignItems: 'center', gap: 5 }}>
              <RobotOutlined /> Phân tích AI
            </span>
            {onAiClassify && (
              <button
                onClick={() => onAiClassify(file)}
                style={{
                  border: '1px solid #C4B5FD',
                  background: '#FFFFFF',
                  color: '#6D28D9',
                  borderRadius: 6,
                  padding: '2px 8px',
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                {ai ? 'Phân tích lại' : 'Chạy AI ngay'}
              </button>
            )}
          </div>

          {ai ? (
            <div style={{ fontSize: 12, color: '#334155', lineHeight: 1.5 }}>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 6 }}>
                <Tag color="purple">{ai.aiTopic}</Tag>
                <Tag color={ai.sensitivity === 'Bảo mật' || ai.sensitivity === 'Tuyệt mật' ? 'red' : 'green'}>
                  {ai.sensitivity}
                </Tag>
                <Tag>{ai.confidence}% tin cậy</Tag>
              </div>
              <div>{ai.summary}</div>
            </div>
          ) : (
            <div style={{ fontSize: 12, color: '#64748B' }}>
              Chưa phân loại AI. Nhấn "Chạy AI ngay" để phân tích chủ đề, độ bảo mật và sinh từ khóa tự động.
            </div>
          )}
        </div>

        {/* Metadata */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            padding: 12,
            borderRadius: 8,
            backgroundColor: '#F8FAFC',
            border: '1px solid #E2E8F0',
            fontSize: 12,
            marginBottom: 16
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748B' }}>Dung lượng:</span>
            <span style={{ fontWeight: 600 }}>{formatBytes(file.size)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748B' }}>Người tải lên:</span>
            <span style={{ fontWeight: 600 }}>{file.uploaderName || 'Admin'}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748B' }}>Ngày tải lên:</span>
            <span>{formatDate(file.createdAt)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748B' }}>Lượt tải:</span>
            <span>{file.downloadCount || 0} lần</span>
          </div>
          {file.sha256 && (
            <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: 6 }}>
              <div style={{ color: '#64748B', marginBottom: 2 }}>SHA-256 Checksum:</div>
              <div style={{ fontFamily: 'monospace', fontSize: 10.5, wordBreak: 'break-all', color: '#0F172A' }}>
                {file.sha256}
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button className="btn-primary-custom" onClick={() => onDownload(file)} style={{ width: '100%', padding: '9px 14px' }}>
            <DownloadOutlined />
            <span>Tải về máy ({formatBytes(file.size)})</span>
          </button>

          <button className="btn-secondary-custom" onClick={() => onShare(file)} style={{ width: '100%', padding: '9px 14px' }}>
            <ShareAltOutlined />
            <span>Chia sẻ bảo mật & QR</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
