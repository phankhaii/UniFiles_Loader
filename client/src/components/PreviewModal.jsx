import React, { useState, useEffect } from 'react';
import { Modal, Tag } from 'antd';
import {
  DownloadOutlined,
  ShareAltOutlined,
  EyeOutlined,
  RobotOutlined,
  SafetyCertificateOutlined
} from '@ant-design/icons';
import { formatBytes, formatDate, getCategoryInfo } from '../utils/fileHelpers';
import axios from 'axios';

export default function PreviewModal({ visible, file, onCancel, onDownload, onShare }) {
  const [loadedState, setLoadedState] = useState({ id: null, content: '' });

  const isPdf =
    file &&
    (file.mimetype === 'application/pdf' ||
      (file.name && file.name.toLowerCase().endsWith('.pdf')));

  const isCodeOrText =
    file &&
    (file.category === 'code' ||
      file.name?.endsWith('.txt') ||
      file.name?.endsWith('.json') ||
      file.name?.endsWith('.md') ||
      file.name?.endsWith('.js') ||
      file.name?.endsWith('.jsx') ||
      file.name?.endsWith('.html') ||
      file.name?.endsWith('.css') ||
      file.name?.endsWith('.sql'));

  useEffect(() => {
    if (!visible || !file || !isCodeOrText) return;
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
        if (!cancelled) {
          setLoadedState({ id: file.id, content: 'Không thể tải nội dung văn bản' });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [visible, file, isCodeOrText]);

  if (!file) return null;

  const loadingText = Boolean(visible && isCodeOrText && loadedState.id !== file.id);
  const textContent = loadedState.id === file.id ? loadedState.content : '';
  const catInfo = getCategoryInfo(file.category);
  const previewUrl = `/api/files/${file.id}/preview`;

  return (
    <Modal
      open={visible}
      onCancel={onCancel}
      footer={null}
      width={860}
      centered
      style={{ maxWidth: '94vw', top: 20 }}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <EyeOutlined style={{ color: '#2563EB', fontSize: 20 }} />
          <span
            className="text-h2"
            style={{
              margin: 0,
              maxWidth: 620,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              fontSize: 16,
              fontWeight: 600,
              color: '#0F172A'
            }}
          >
            {file.name}
          </span>
        </div>
      }
    >
      <div style={{ marginTop: 14 }}>
        <div
          style={{
            backgroundColor: isPdf ? '#FFFFFF' : '#0F172A',
            borderRadius: 10,
            border: '1px solid #E2E8F0',
            minHeight: 340,
            maxHeight: 560,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            marginBottom: 16,
            position: 'relative'
          }}
        >
          {isPdf ? (
            <iframe
              src={previewUrl}
              title={file.name}
              style={{ width: '100%', height: 530, border: 'none', display: 'block' }}
            />
          ) : file.category === 'image' ? (
            <img
              src={previewUrl}
              alt={file.name}
              style={{ maxWidth: '100%', maxHeight: 520, objectFit: 'contain' }}
            />
          ) : file.category === 'video' ? (
            <video src={previewUrl} controls style={{ maxWidth: '100%', maxHeight: 520, width: '100%' }} />
          ) : file.category === 'audio' ? (
            <div style={{ padding: 48, textAlign: 'center', width: '100%', backgroundColor: '#F8FAFC' }}>
              <div style={{ color: '#0F172A', marginBottom: 16, fontSize: 16, fontWeight: 600 }}>
                🎵 {file.name}
              </div>
              <audio src={previewUrl} controls style={{ width: '80%', margin: '0 auto' }} />
            </div>
          ) : isCodeOrText ? (
            <div
              style={{
                width: '100%',
                height: 480,
                overflowY: 'auto',
                padding: 18,
                backgroundColor: '#020617',
                color: '#38BDF8',
                fontFamily: 'Consolas, Monaco, "Courier New", monospace',
                fontSize: 13,
                lineHeight: 1.6,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word'
              }}
            >
              {loadingText ? 'Đang đọc nội dung tệp...' : textContent || '(Tệp trống)'}
            </div>
          ) : (
            <div style={{ padding: 50, textAlign: 'center', color: '#94A3B8' }}>
              <div style={{ marginBottom: 12, fontSize: 36 }}>{catInfo.icon}</div>
              <div style={{ fontSize: 16, color: '#F8FAFC', marginBottom: 6, fontWeight: 600 }}>{file.name}</div>
              <div className="text-caption" style={{ color: '#94A3B8' }}>
                Định dạng tệp này không hỗ trợ xem trực tiếp trên trình duyệt. Vui lòng tải về máy để mở.
              </div>
            </div>
          )}
        </div>

        {/* File Metadata Details */}
        <div
          style={{
            backgroundColor: '#F8FAFC',
            padding: '14px 18px',
            borderRadius: 8,
            border: '1px solid #E2E8F0',
            marginBottom: 18
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px 16px' }}>
            <div>
              <span className="text-caption" style={{ color: '#64748B' }}>Kích thước: </span>
              <span className="text-body-medium" style={{ color: '#0F172A', fontWeight: 600 }}>
                {formatBytes(file.size)}
              </span>
            </div>
            <div>
              <span className="text-caption" style={{ color: '#64748B' }}>Định dạng (MIME): </span>
              <span className="text-body-medium" style={{ color: '#0F172A', fontWeight: 500 }}>
                {file.mimetype || 'application/octet-stream'}
              </span>
            </div>
            <div>
              <span className="text-caption" style={{ color: '#64748B' }}>Ngày tạo / tải lên: </span>
              <span className="text-body-medium" style={{ color: '#0F172A', fontWeight: 500 }}>
                {formatDate(file.createdAt)}
              </span>
            </div>
            <div>
              <span className="text-caption" style={{ color: '#64748B' }}>Lượt tải về: </span>
              <span className="text-body-medium" style={{ color: '#0F172A', fontWeight: 600 }}>
                {file.downloadCount || 0} lần
              </span>
            </div>
          </div>

          {(file.aiClassification || file.sha256) && (
            <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid #E2E8F0', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {file.aiClassification && (
                <Tag icon={<RobotOutlined />} color="purple">
                  {file.aiClassification.aiTopic} ({file.aiClassification.confidence}% • {file.aiClassification.sensitivity})
                </Tag>
              )}
              {file.sha256 && (
                <Tag icon={<SafetyCertificateOutlined />} color="green">
                  SHA-256: {file.sha256.slice(0, 20)}...
                </Tag>
              )}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button
            className="btn-secondary-custom"
            onClick={() => onShare(file)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <ShareAltOutlined />
            <span>Chia sẻ & QR</span>
          </button>

          <button
            className="btn-primary-custom"
            onClick={() => onDownload(file)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <DownloadOutlined />
            <span>Tải về máy ({formatBytes(file.size)})</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
