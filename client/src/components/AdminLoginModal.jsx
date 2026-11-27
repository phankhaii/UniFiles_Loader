import React, { useState } from 'react';
import { Modal, Input, Alert, message } from 'antd';
import { CrownOutlined, LockOutlined, UserOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import axios from 'axios';

export default function AdminLoginModal({ visible, onCancel, onSuccess }) {
  const [account, setAccount] = useState('admin');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!account.trim() || !password) {
      message.error('Vui lòng nhập đầy đủ Tài khoản và Mật khẩu Admin');
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post('/api/auth/login', {
        email: account.trim(),
        password,
        requireAdminRole: true
      });

      if (res.data?.success && res.data?.user?.role === 'admin') {
        message.success('Xác thực Quản trị viên thành công!');
        setPassword('');
        onSuccess(res.data.user, res.data.token);
        onCancel();
      } else {
        message.error('Tài khoản này không có quyền Admin');
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Sai tài khoản hoặc mật khẩu Admin!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={visible}
      onCancel={() => {
        setPassword('');
        onCancel();
      }}
      footer={null}
      width={440}
      centered
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              backgroundColor: '#FEF2F2',
              color: '#DC2626',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <CrownOutlined style={{ fontSize: 18 }} />
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#0F172A' }}>
              Đăng nhập Quản trị viên (Admin)
            </div>
            <div style={{ fontSize: 12, color: '#64748B', fontWeight: 400 }}>
              Yêu cầu xác thực tài khoản & mật khẩu Admin
            </div>
          </div>
        </div>
      }
    >
      <div style={{ marginTop: 14 }}>
        <Alert
          type="info"
          showIcon
          icon={<SafetyCertificateOutlined />}
          style={{ marginBottom: 16, borderRadius: 8 }}
          message={
            <span style={{ fontSize: 12.5 }}>
              Tài khoản Admin: <b>admin</b> (hoặc <b>admin@unifiles.corp</b>) • Mật khẩu: <b>admin</b> hoặc <b>admin123</b>
            </span>
          }
        />

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 14 }}>
            <label style={{ display: 'block', marginBottom: 6, fontSize: 13, fontWeight: 600, color: '#334155' }}>
              Tài khoản Admin
            </label>
            <Input
              id="input-admin-username"
              prefix={<UserOutlined style={{ color: '#94A3B8' }} />}
              placeholder="Nhập tài khoản admin (vd: admin)"
              value={account}
              onChange={(e) => setAccount(e.target.value)}
              style={{ height: 40, borderRadius: 8 }}
              required
            />
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', marginBottom: 6, fontSize: 13, fontWeight: 600, color: '#334155' }}>
              Mật khẩu Admin
            </label>
            <Input.Password
              id="input-admin-password"
              prefix={<LockOutlined style={{ color: '#94A3B8' }} />}
              placeholder="Nhập mật khẩu admin..."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ height: 40, borderRadius: 8 }}
              autoFocus
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button
              type="button"
              className="btn-secondary-custom"
              onClick={() => {
                setPassword('');
                onCancel();
              }}
            >
              Hủy
            </button>
            <button
              id="btn-submit-admin-login"
              type="submit"
              className="btn-primary-custom"
              disabled={loading}
              style={{ backgroundColor: '#DC2626', borderColor: '#DC2626' }}
            >
              <CrownOutlined />
              <span>{loading ? 'Đang xác thực...' : 'Vào Menu Admin'}</span>
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

