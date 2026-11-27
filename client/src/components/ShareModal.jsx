import React, { useState, useEffect, useCallback } from 'react';
import { Modal, Input, Select, InputNumber, Radio, Tag, Button, Popconfirm, message } from 'antd';
import {
  ShareAltOutlined,
  CopyOutlined,
  CheckOutlined,
  LockOutlined,
  StopOutlined,
  PlusOutlined
} from '@ant-design/icons';
import { QRCodeSVG } from 'qrcode.react';
import axios from 'axios';
import { formatDate } from '../utils/fileHelpers';

export default function ShareModal({ visible, file, authHeaders = {}, onCancel }) {
  const [copied, setCopied] = useState(false);
  const [visibility, setVisibility] = useState('public');
  const [password, setPassword] = useState('');
  const [expiresInHours, setExpiresInHours] = useState(24);
  const [maxDownloads, setMaxDownloads] = useState(0);
  const [creating, setCreating] = useState(false);
  const [activeShare, setActiveShare] = useState(null);
  const [existingShares, setExistingShares] = useState([]);

  const fetchShares = useCallback(async () => {
    if (!file) return;
    try {
      const res = await axios.get(`/api/shares/file/${file.id}`, { headers: authHeaders });
      setExistingShares(res.data || []);
      const firstValid = (res.data || []).find((s) => !s.revoked);
      if (firstValid && !activeShare) setActiveShare(firstValid);
    } catch {}
  }, [file, authHeaders, activeShare]);

  useEffect(() => {
    if (!visible || !file) return;
    let cancelled = false;
    async function load() {
      if (!cancelled) await fetchShares();
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [visible, file, fetchShares]);

  if (!file) return null;

  const origin = window.location.origin;
  const shareUrl = activeShare
    ? `${origin}/?share=${activeShare.token}`
    : `${origin}/api/files/${file.id}/download`;

  const handleCreateShare = async () => {
    setCreating(true);
    try {
      const res = await axios.post(
        '/api/shares',
        {
          fileId: file.id,
          visibility,
          password: password.trim(),
          expiresInHours,
          maxDownloads
        },
        { headers: authHeaders }
      );
      setActiveShare(res.data.share);
      setPassword('');
      message.success('Đã tạo liên kết chia sẻ bảo mật (Signed URL)!');
      fetchShares();
    } catch (err) {
      message.error(err.response?.data?.error || 'Không thể tạo liên kết chia sẻ');
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (shareId) => {
    try {
      await axios.delete(`/api/shares/${shareId}`, { headers: authHeaders });
      message.success('Đã thu hồi liên kết chia sẻ');
      if (activeShare?.id === shareId) setActiveShare(null);
      fetchShares();
    } catch (err) {
      message.error(err.response?.data?.error || 'Không thể thu hồi');
    }
  };

  const handleCopy = (urlToCopy = shareUrl) => {
    navigator.clipboard.writeText(urlToCopy);
    setCopied(true);
    message.success('Đã sao chép liên kết chia sẻ vào clipboard!');
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <Modal
      open={visible}
      onCancel={onCancel}
      footer={null}
      width={560}
      centered
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <ShareAltOutlined style={{ color: '#2563EB', fontSize: 20 }} />
          <div>
            <span className="text-h2" style={{ margin: 0 }}>Chia sẻ bảo mật & QR Code</span>
            <div style={{ fontSize: 12, color: '#64748B', fontWeight: 400 }}>{file.name}</div>
          </div>
        </div>
      }
    >
      <div style={{ marginTop: 14 }}>
        {/* Create Protected Share Form */}
        <div
          style={{
            backgroundColor: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderRadius: 10,
            padding: 14,
            marginBottom: 16
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 600, color: '#0F172A', marginBottom: 10 }}>
            Tạo liên kết mới (Có mật khẩu, thời hạn & giới hạn lượt tải)
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
            <div>
              <label style={{ fontSize: 12, color: '#475569', display: 'block', marginBottom: 4 }}>Phạm vi</label>
              <Radio.Group value={visibility} onChange={(e) => setVisibility(e.target.value)} size="small">
                <Radio.Button value="public">Công khai</Radio.Button>
                <Radio.Button value="internal">Nội bộ</Radio.Button>
              </Radio.Group>
            </div>
            <div>
              <label style={{ fontSize: 12, color: '#475569', display: 'block', marginBottom: 4 }}>Thời hạn hết hạn</label>
              <Select
                value={expiresInHours}
                onChange={setExpiresInHours}
                style={{ width: '100%' }}
                options={[
                  { value: 1, label: '1 giờ' },
                  { value: 24, label: '24 giờ (1 ngày)' },
                  { value: 168, label: '7 ngày' },
                  { value: 0, label: 'Không giới hạn' }
                ]}
              />
            </div>
            <div>
              <label style={{ fontSize: 12, color: '#475569', display: 'block', marginBottom: 4 }}>
                <LockOutlined /> Mật khẩu bảo vệ (tùy chọn)
              </label>
              <Input.Password
                placeholder="Để trống nếu không đặt"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div>
              <label style={{ fontSize: 12, color: '#475569', display: 'block', marginBottom: 4 }}>
                Giới hạn lượt tải (0 = ∞)
              </label>
              <InputNumber
                min={0}
                max={1000}
                value={maxDownloads}
                onChange={(v) => setMaxDownloads(v || 0)}
                style={{ width: '100%' }}
              />
            </div>
          </div>

          <Button type="primary" icon={<PlusOutlined />} loading={creating} onClick={handleCreateShare} block>
            Tạo Link chia sẻ & Mã QR mới
          </Button>
        </div>

        {/* Active Share QR + Copy */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: 10,
            padding: 14,
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            marginBottom: 16
          }}
        >
          <div style={{ padding: 8, background: '#F8FAFC', borderRadius: 8, border: '1px solid #E2E8F0' }}>
            <QRCodeSVG value={shareUrl} size={100} level="M" />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: '#0F172A', marginBottom: 4 }}>
              {activeShare ? 'Liên kết bảo mật (Signed Token):' : 'Đường dẫn tải trực tiếp:'}
            </div>
            <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
              <Input value={shareUrl} readOnly style={{ fontFamily: 'monospace', fontSize: 12 }} />
              <button
                id="btn-copy-share-link"
                className={copied ? 'btn-primary-custom' : 'btn-secondary-custom'}
                onClick={() => handleCopy(shareUrl)}
                style={{ flexShrink: 0, padding: '6px 12px' }}
              >
                {copied ? <CheckOutlined /> : <CopyOutlined />}
                <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
              </button>
            </div>
            {activeShare && (
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {activeShare.hasPassword && <Tag color="orange">Có mật khẩu</Tag>}
                <Tag color="blue">{activeShare.expiresAt ? `Hết hạn: ${formatDate(activeShare.expiresAt)}` : 'Không hạn'}</Tag>
                <Tag>Lượt tải: {activeShare.downloadCount}/{activeShare.maxDownloads || '∞'}</Tag>
              </div>
            )}
          </div>
        </div>

        {/* Existing Share Links History */}
        {existingShares.length > 0 && (
          <div style={{ maxHeight: 150, overflowY: 'auto', marginBottom: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>
              Các liên kết đã tạo ({existingShares.length}):
            </div>
            {existingShares.map((s) => (
              <div
                key={s.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '6px 10px',
                  borderRadius: 8,
                  border: '1px solid #E2E8F0',
                  marginBottom: 6,
                  background: s.revoked ? '#F8FAFC' : '#FFFFFF',
                  opacity: s.revoked ? 0.6 : 1
                }}
              >
                <div style={{ fontSize: 12 }}>
                  <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{s.token}</span>
                  {' • '}
                  {s.hasPassword ? '🔒 Mật khẩu' : '🌐 Mở'}
                  {' • '}
                  Tải: {s.downloadCount}/{s.maxDownloads || '∞'}
                  {s.revoked && <Tag color="red" style={{ marginLeft: 6 }}>Đã thu hồi</Tag>}
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {!s.revoked && (
                    <>
                      <Button size="small" onClick={() => handleCopy(`${origin}/?share=${s.token}`)}>
                        Chép link
                      </Button>
                      <Popconfirm title="Thu hồi link này?" onConfirm={() => handleRevoke(s.id)}>
                        <Button size="small" danger icon={<StopOutlined />} />
                      </Popconfirm>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button className="btn-secondary-custom" onClick={onCancel}>Đóng</button>
        </div>
      </div>
    </Modal>
  );
}
