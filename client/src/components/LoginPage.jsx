import React, { useState } from 'react';
import { Card, Input, message } from 'antd';
import { LockOutlined, LoginOutlined, CrownOutlined } from '@ant-design/icons';
import axios from 'axios';

export default function LoginPage({ onLogin, availableUsers = [] }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanInput = email.trim();
    if (!cleanInput) {
      message.error('Vui lòng nhập email hoặc tên tài khoản');
      return;
    }
    if (!password) {
      message.error('Vui lòng nhập mật khẩu');
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post('/api/auth/login', {
        email: cleanInput,
        password
      });

      if (res.data?.success && res.data?.user) {
        message.success(res.data.message || 'Đăng nhập thành công');
        onLogin(res.data.user, res.data.token);
        return;
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Đăng nhập thất bại. Kiểm tra lại tài khoản/mật khẩu!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#F8FAFC',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        boxSizing: 'border-box'
      }}
    >
      {/* Brand Header */}
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 56,
            height: 56,
            borderRadius: 14,
            backgroundColor: '#2563EB',
            boxShadow: '0 6px 16px rgba(37, 99, 235, 0.2)',
            marginBottom: 12
          }}
        >
          <img src="/logo.svg" alt="UniFiles Logo" style={{ width: 36, height: 36 }} />
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0F172A', letterSpacing: '-0.3px', margin: 0 }}>
          UniFiles <span style={{ color: '#2563EB' }}>Loader</span>
        </h1>
        <p style={{ color: '#64748B', marginTop: 4, fontSize: 13.5, margin: 0 }}>
          Hệ thống Lưu trữ, Chia sẻ Tập trung & Phân loại AI
        </p>
      </div>

      {/* Login Card */}
      <Card
        style={{
          width: '100%',
          maxWidth: 430,
          borderRadius: 12,
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
          border: '1px solid #E2E8F0',
          padding: 12
        }}
      >
        <div style={{ marginBottom: 18, textAlign: 'center' }}>
          <h2 style={{ fontSize: 18, fontWeight: 600, color: '#0F172A', margin: 0 }}>
            Đăng nhập tài khoản
          </h2>
          <p style={{ fontSize: 13, color: '#64748B', marginTop: 4, margin: 0 }}>
            Nhập tài khoản & mật khẩu (User hoặc Admin)
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 16 }}>
            <label
              htmlFor="input-login-email"
              style={{ display: 'block', marginBottom: 6, fontSize: 13, fontWeight: 500, color: '#334155' }}
            >
              Tài khoản / Email
            </label>
            <Input
              id="input-login-email"
              placeholder="VD: admin hoặc tech@unifiles.corp"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{ height: 42, borderRadius: 8 }}
              autoComplete="username"
              required
            />
          </div>

          <div style={{ marginBottom: 20 }}>
            <label
              htmlFor="input-login-password"
              style={{ display: 'block', marginBottom: 6, fontSize: 13, fontWeight: 500, color: '#334155' }}
            >
              Mật khẩu
            </label>
            <Input.Password
              id="input-login-password"
              prefix={<LockOutlined style={{ color: '#94A3B8' }} />}
              placeholder="Nhập mật khẩu..."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ height: 42, borderRadius: 8 }}
              autoComplete="current-password"
              required
            />
          </div>

          <button
            id="btn-submit-login"
            type="submit"
            className="btn-primary-custom"
            disabled={loading}
            style={{ width: '100%', height: 42, fontSize: 14, fontWeight: 600 }}
          >
            <LoginOutlined />
            <span>{loading ? 'Đang kiểm tra...' : 'Đăng nhập'}</span>
          </button>
        </form>

        {/* Quick fill assistance */}
        <div style={{ marginTop: 20, paddingTop: 14, borderTop: '1px solid #F1F5F9' }}>
          <div style={{ fontSize: 12, color: '#64748B', marginBottom: 8, textAlign: 'center' }}>
            Tài khoản Admin: <b>admin</b> / <b>admin</b> (hoặc <b>admin123</b>) • Staff: <b>123456</b>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
            {(availableUsers.length > 0
              ? availableUsers
              : [
                  { email: 'admin@unifiles.corp', role: 'admin' },
                  { email: 'tech@unifiles.corp', role: 'staff' },
                  { email: 'ketoan@unifiles.corp', role: 'staff' },
                  { email: 'marketing@unifiles.corp', role: 'staff' },
                  { email: 'hr@unifiles.corp', role: 'staff' }
                ]
            ).map((u) => {
              const shortName = u.email.split('@')[0];
              const isAdm = u.role === 'admin';
              return (
                <button
                  key={u.email}
                  type="button"
                  onClick={() => setEmail(isAdm ? 'admin' : u.email)}
                  style={{
                    border: isAdm ? '1px solid #FECACA' : '1px solid #E2E8F0',
                    background: email === (isAdm ? 'admin' : u.email) ? '#EFF6FF' : isAdm ? '#FEF2F2' : '#F8FAFC',
                    color: isAdm ? '#DC2626' : email === u.email ? '#2563EB' : '#475569',
                    borderRadius: 6,
                    padding: '4px 9px',
                    fontSize: 11.5,
                    fontWeight: isAdm ? 600 : 400,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4
                  }}
                >
                  {isAdm && <CrownOutlined />}
                  <span>{shortName}</span>
                </button>
              );
            })}
          </div>
        </div>
      </Card>
    </div>
  );
}
