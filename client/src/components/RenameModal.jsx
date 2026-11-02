import React, { useState, useEffect } from 'react';
import { Modal, Input } from 'antd';
import { EditOutlined } from '@ant-design/icons';

export default function RenameModal({ visible, file, onCancel, onConfirm }) {
  const [newName, setNewName] = useState('');

  useEffect(() => {
    if (file) {
      setNewName(file.name);
    }
  }, [file, visible]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!newName.trim() || !file) return;
    onConfirm(file.id, newName.trim());
    onCancel();
  };

  if (!file) return null;

  return (
    <Modal
      open={visible}
      onCancel={onCancel}
      footer={null}
      width={460}
      centered
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <EditOutlined style={{ color: '#2563EB', fontSize: 18 }} />
          <span className="text-h2" style={{ margin: 0 }}>
            Đổi tên tập tin
          </span>
        </div>
      }
    >
      <form onSubmit={handleSubmit} style={{ marginTop: 16 }}>
        <div style={{ marginBottom: 20 }}>
          <label className="text-caption" style={{ display: 'block', marginBottom: 6, fontWeight: 500, color: '#475569' }}>
            Nhập tên mới cho file:
          </label>
          <Input
            id="input-rename-file"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            autoFocus
            style={{ borderRadius: 8, height: 40 }}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button type="button" className="btn-secondary-custom" onClick={onCancel}>
            Hủy
          </button>
          <button
            type="submit"
            id="btn-confirm-rename"
            className="btn-primary-custom"
            disabled={!newName.trim() || newName.trim() === file.name}
            style={{
              opacity: !newName.trim() || newName.trim() === file.name ? 0.6 : 1,
              cursor: !newName.trim() || newName.trim() === file.name ? 'not-allowed' : 'pointer'
            }}
          >
            Lưu thay đổi
          </button>
        </div>
      </form>
    </Modal>
  );
}
