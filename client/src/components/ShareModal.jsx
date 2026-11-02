import React, { useState } from 'react';
import { Modal, Input, message } from 'antd';
import {
  ShareAltOutlined,
  CopyOutlined,
  CheckOutlined,
  QrcodeOutlined,
  DownloadOutlined
} from '@ant-design/icons';
import { QRCodeSVG } from 'qrcode.react';
import { formatBytes } from '../utils/fileHelpers';

export default function ShareModal({ visible, file, onCancel }) {
  const [copied, setCopied] = useState(false);

  if (!file) return null;

  // Local Server direct download link
  const origin = window.location.origin;
  const shareUrl = `${origin}/api/files/${file.id}/download`;

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    message.success('Đã sao chép liên kết chia sẻ vào clipboard!');
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <Modal
      open={visible}
      onCancel={onCancel}
      footer={null}
      width={480}
      centered
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <ShareAltOutlined style={{ color: '#2563EB', fontSize: 20 }} />
          <span className="text-h2" style={{ margin: 0 }}>
            Chia sẻ tập tin nội bộ
          </span>
        </div>
      }
    >
      <div style={{ marginTop: 16 }}>
        {/* QR Code Container */}
        <div
          style={{
            backgroundColor: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderRadius: 12,
            padding: 24,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            marginBottom: 20
          }}
        >
          <div
            style={{
              padding: 12,
              backgroundColor: '#FFFFFF',
              borderRadius: 8,
              boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
              marginBottom: 12
            }}
          >
            <QRCodeSVG value={shareUrl} size={150} level="M" />
          </div>

          <div style={{ textAlign: 'center' }}>
            <div className="text-body-medium" style={{ color: '#0F172A', maxWidth: 360, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {file.name}
            </div>
            <div className="text-caption" style={{ color: '#64748B', marginTop: 2 }}>
              Quét mã QR bằng điện thoại hoặc thiết bị trong cùng mạng LAN
            </div>
          </div>
        </div>

        {/* Direct Link Input */}
        <div style={{ marginBottom: 20 }}>
          <label className="text-caption" style={{ display: 'block', marginBottom: 6, fontWeight: 500, color: '#475569' }}>
            Đường dẫn tải trực tiếp (Direct Link):
          </label>
          <div style={{ display: 'flex', gap: 8 }}>
            <Input
              value={shareUrl}
              readOnly
              style={{
                backgroundColor: '#F8FAFC',
                borderRadius: 8,
                borderColor: '#CBD5E1',
                fontSize: 13,
                fontFamily: 'monospace'
              }}
            />
            <button
              id="btn-copy-share-link"
              className={copied ? 'btn-primary-custom' : 'btn-secondary-custom'}
              onClick={handleCopy}
              style={{ flexShrink: 0 }}
            >
              {copied ? <CheckOutlined /> : <CopyOutlined />}
              <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button className="btn-secondary-custom" onClick={onCancel}>
            Đóng
          </button>
        </div>
      </div>
    </Modal>
  );
}
