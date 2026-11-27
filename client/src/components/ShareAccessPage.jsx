import React, { useState, useEffect } from 'react';
import { Card, Input, Tag, Spin, Alert, message } from 'antd';
import {
  LockOutlined,
  DownloadOutlined,
  EyeOutlined,
  SafetyCertificateOutlined,
  ClockCircleOutlined,
  ArrowLeftOutlined
} from '@ant-design/icons';
import axios from 'axios';
import { formatBytes, formatDate, getCategoryInfo } from '../utils/fileHelpers';

export default function ShareAccessPage({ token, onBackHome }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [shareInfo, setShareInfo] = useState(null);
  const [password, setPassword] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [signedUrls, setSignedUrls] = useState(null);

  useEffect(() => {
    let cancelled = false;
    axios
      .get(`/api/share/${token}`)
      .then((res) => {
        if (cancelled) return;
        setShareInfo(res.data);
        if (res.data.signedUrls) {
          setSignedUrls(res.data.signedUrls);
        }
        setError('');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.response?.data?.error || 'Liên kết chia sẻ không hợp lệ hoặc đã hết hạn');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleVerifyPassword = async (e) => {
    e.preventDefault();
    if (!password) return;
    setVerifying(true);
    try {
      const res = await axios.post(`/api/share/${token}/verify`, { password });
      setSignedUrls({
        downloadUrl: res.data.downloadUrl,
        previewUrl: res.data.previewUrl
      });
      message.success('Xác thực mật khẩu thành công!');
    } catch (err) {
      message.error(err.response?.data?.error || 'Mật khẩu không đúng');
    } finally {
      setVerifying(false);
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F8FAFC' }}>
        <Spin size="large" tip="Đang kiểm tra liên kết chia sẻ bảo mật..." />
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <Card style={{ width: '100%', maxWidth: 560, borderRadius: 14, boxShadow: '0 8px 24px rgba(15,23,42,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src="/logo.svg" alt="UniFiles" style={{ width: 32, height: 32 }} />
            <span style={{ fontSize: 18, fontWeight: 700, color: '#0F172A' }}>
              UniFiles <span style={{ color: '#2563EB' }}>Secure Share</span>
            </span>
          </div>
          <button className="btn-secondary-custom" onClick={onBackHome} style={{ padding: '6px 12px' }}>
            <ArrowLeftOutlined />
            <span>Trang chủ</span>
          </button>
        </div>

        {error ? (
          <Alert type="error" showIcon message="Không thể truy cập tệp chia sẻ" description={error} />
        ) : shareInfo ? (
          <div>
            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: 16, marginBottom: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                <div style={{ fontSize: 28 }}>{getCategoryInfo(shareInfo.file.category).icon}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#0F172A', wordBreak: 'break-all' }}>
                    {shareInfo.file.name}
                  </div>
                  <div style={{ fontSize: 12.5, color: '#64748B' }}>
                    {formatBytes(shareInfo.file.size)} • Chia sẻ bởi {shareInfo.createdByName || 'Thành viên'}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <Tag color="blue">{shareInfo.visibility === 'public' ? 'Liên kết công khai' : 'Nội bộ công ty'}</Tag>
                {shareInfo.expiresAt && (
                  <Tag icon={<ClockCircleOutlined />} color="orange">
                    Hết hạn: {formatDate(shareInfo.expiresAt)}
                  </Tag>
                )}
                <Tag>
                  Lượt tải: {shareInfo.downloadCount}/{shareInfo.maxDownloads > 0 ? shareInfo.maxDownloads : '∞'}
                </Tag>
                {shareInfo.file.sha256 && (
                  <Tag icon={<SafetyCertificateOutlined />} color="green">
                    SHA-256: {shareInfo.file.sha256.slice(0, 12)}...
                  </Tag>
                )}
              </div>
            </div>

            {!signedUrls && shareInfo.requiresPassword ? (
              <form onSubmit={handleVerifyPassword}>
                <Alert
                  type="warning"
                  showIcon
                  icon={<LockOutlined />}
                  message="Liên kết này được bảo vệ bằng mật khẩu"
                  style={{ marginBottom: 14, borderRadius: 8 }}
                />
                <div style={{ display: 'flex', gap: 8 }}>
                  <Input.Password
                    placeholder="Nhập mật khẩu để mở khóa tệp..."
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={{ height: 40 }}
                    autoFocus
                  />
                  <button type="submit" className="btn-primary-custom" disabled={verifying}>
                    <span>{verifying ? 'Đang mở...' : 'Mở khóa'}</span>
                  </button>
                </div>
              </form>
            ) : signedUrls ? (
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                <a
                  href={signedUrls.previewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary-custom"
                  style={{ textDecoration: 'none' }}
                >
                  <EyeOutlined />
                  <span>Xem trước (Signed URL)</span>
                </a>
                <a
                  href={signedUrls.downloadUrl}
                  className="btn-primary-custom"
                  style={{ textDecoration: 'none' }}
                >
                  <DownloadOutlined />
                  <span>Tải xuống an toàn</span>
                </a>
              </div>
            ) : null}
          </div>
        ) : null}
      </Card>
    </div>
  );
}

