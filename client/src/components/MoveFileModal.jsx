import React, { useState } from 'react';
import { Modal, Radio, Select } from 'antd';
import { FolderOpenOutlined } from '@ant-design/icons';

export default function MoveFileModal({ visible, file, folders = [], currentUser, onCancel, onConfirm }) {
  const [folderType, setFolderType] = useState(file?.folderType || 'personal');
  const [department, setDepartment] = useState(file?.department || currentUser?.department || 'Kỹ Thuật');
  const [folderId, setFolderId] = useState(file?.folderId || null);

  const departments = ['Ban Giám Đốc', 'Kỹ Thuật', 'Kế Toán', 'Marketing', 'Nhân Sự'];

  if (!file) return null;

  const matchingFolders = folders.filter(
    (f) => f.folderType === folderType && (folderType !== 'department' || f.department === department)
  );

  const handleSave = () => {
    if (!folderType) return;
    onConfirm(file.id, { folderType, department, folderId });
    onCancel();
  };

  return (
    <Modal
      open={visible}
      onCancel={onCancel}
      onOk={handleSave}
      okText="Di chuyển tệp"
      cancelText="Hủy"
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <FolderOpenOutlined style={{ color: '#2563EB' }} />
          <span>Di chuyển "{file.name}"</span>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 14 }}>
        <div>
          <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
            1. Chọn không gian đích:
          </label>
          <Radio.Group
            value={folderType}
            onChange={(e) => {
              setFolderType(e.target.value);
              setFolderId(null);
            }}
            style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
          >
            <Radio value="personal">👤 Thư mục cá nhân (My Drive)</Radio>
            <Radio value="department">🏢 Thư mục phòng ban</Radio>
            <Radio value="public">🌐 Tài liệu chung toàn công ty</Radio>
          </Radio.Group>
        </div>

        {folderType === 'department' && currentUser?.role === 'admin' && (
          <div>
            <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
              Phòng ban đích:
            </label>
            <Select
              value={department}
              onChange={(d) => {
                setDepartment(d);
                setFolderId(null);
              }}
              style={{ width: '100%' }}
              options={departments.map((d) => ({ value: d, label: d }))}
            />
          </div>
        )}

        <div>
          <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
            2. Thư mục con (tùy chọn):
          </label>
          <Select
            value={folderId || 'root'}
            onChange={(v) => setFolderId(v === 'root' ? null : v)}
            style={{ width: '100%' }}
            options={[
              { value: 'root', label: '📂 Thư mục gốc (Root)' },
              ...matchingFolders.map((f) => ({ value: f.id, label: `📁 ${f.name}` }))
            ]}
          />
        </div>
      </div>
    </Modal>
  );
}
