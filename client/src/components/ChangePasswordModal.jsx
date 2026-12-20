import React, { useState } from 'react';
import { Modal, Input, message } from 'antd';
import { KeyOutlined, LockOutlined } from '@ant-design/icons';
import axios from 'axios';

export default function ChangePasswordModal({ visible, onCancel, currentUser, authHeaders }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const resetForm = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const handleClose = () => {
    resetForm();
    onCancel();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (currentUser?.role === 'admin') {
      message.error('Tài khoản Admin không được phép đổi mật khẩu tại đây');
      return;
    }
    if (!currentPassword || !newPassword || !confirmPassword) {
      message.error('Vui lòng nhập đầy đủ thông tin');
      return;
    }
    if (newPassword.trim().length < 6) {
      message.error('Mật khẩu mới phải có ít nhất 6 ký tự');
      return;
    }
    if (newPassword !== confirmPassword) {
      message.error('Mật khẩu xác nhận không khớp');
      return;
    }
    if (currentPassword === newPassword.trim()) {
      message.error('Mật khẩu mới phải khác mật khẩu hiện tại');
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post(
        '/api/auth/change-password',
        {
          currentPassword,
          newPassword: newPassword.trim()
        },
        { headers: authHeaders }
      );
      if (res.data?.success) {
        message.success(res.data.message || 'Đổi mật khẩu thành công!');
        handleClose();
      }
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể đổi mật khẩu');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={visible}
      onCancel={handleClose}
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
              backgroundColor: '#EFF6FF',
              color: '#2563EB',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <KeyOutlined style={{ fontSize: 18 }} />
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#0F172A' }}>
              Đổi mật khẩu
            </div>
            <div style={{ fontSize: 12, color: '#64748B', fontWeight: 400 }}>
              {currentUser?.name} ({currentUser?.email})
            </div>
          </div>
        </div>
      }
    >
      <form onSubmit={handleSubmit} style={{ marginTop: 16 }}>
        <div style={{ marginBottom: 14 }}>
          <label
            htmlFor="input-current-password"
            style={{ display: 'block', marginBottom: 6, fontSize: 13, fontWeight: 600, color: '#334155' }}
          >
            Mật khẩu hiện tại
          </label>
          <Input.Password
            id="input-current-password"
            prefix={<LockOutlined style={{ color: '#94A3B8' }} />}
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            style={{ height: 40, borderRadius: 8 }}
            autoFocus
            required
          />
        </div>

        <div style={{ marginBottom: 14 }}>
          <label
            htmlFor="input-new-password"
            style={{ display: 'block', marginBottom: 6, fontSize: 13, fontWeight: 600, color: '#334155' }}
          >
            Mật khẩu mới
          </label>
          <Input.Password
            id="input-new-password"
            prefix={<LockOutlined style={{ color: '#94A3B8' }} />}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            style={{ height: 40, borderRadius: 8 }}
            required
          />
        </div>

        <div style={{ marginBottom: 20 }}>
          <label
            htmlFor="input-confirm-password"
            style={{ display: 'block', marginBottom: 6, fontSize: 13, fontWeight: 600, color: '#334155' }}
          >
            Xác nhận mật khẩu mới
          </label>
          <Input.Password
            id="input-confirm-password"
            prefix={<LockOutlined style={{ color: '#94A3B8' }} />}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            style={{ height: 40, borderRadius: 8 }}
            required
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button type="button" className="btn-secondary-custom" onClick={handleClose}>
            Hủy
          </button>
          <button
            id="btn-submit-change-password"
            type="submit"
            className="btn-primary-custom"
            disabled={loading}
          >
            <KeyOutlined />
            <span>{loading ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
