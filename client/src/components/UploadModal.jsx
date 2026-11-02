import React, { useState } from 'react';
import { Modal, List, Radio, Select } from 'antd';
import {
  CloudUploadOutlined,
  DeleteOutlined,
  FileOutlined,
  UserOutlined,
  TeamOutlined,
  GlobalOutlined
} from '@ant-design/icons';
import DropzoneArea from './DropzoneArea';
import { formatBytes } from '../utils/fileHelpers';

export default function UploadModal({ visible, onCancel, onStartUpload, currentUser }) {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [targetFolderType, setTargetFolderType] = useState('personal'); // 'personal', 'department', 'public'
  const [targetDepartment, setTargetDepartment] = useState(currentUser?.department || 'Kỹ Thuật');

  const departments = ['Ban Giám Đốc', 'Kỹ Thuật', 'Kế Toán', 'Marketing', 'Nhân Sự'];

  const handleFilesSelected = (files) => {
    setSelectedFiles((prev) => [...prev, ...files]);
  };

  const handleRemoveFile = (index) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUploadSubmit = () => {
    if (selectedFiles.length === 0) return;
    onStartUpload(selectedFiles, {
      folderType: targetFolderType,
      department: targetDepartment
    });
    setSelectedFiles([]);
    onCancel();
  };

  return (
    <Modal
      open={visible}
      onCancel={() => {
        setSelectedFiles([]);
        onCancel();
      }}
      footer={null}
      width={600}
      centered
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <CloudUploadOutlined style={{ color: '#2563EB', fontSize: 22 }} />
          <div>
            <span className="text-h2" style={{ margin: 0 }}>
              Tải tập tin lên Server Doanh nghiệp
            </span>
            <div className="text-caption" style={{ color: '#64748B' }}>
              Người thực hiện: <b>{currentUser?.name}</b> ({currentUser?.department})
            </div>
          </div>
        </div>
      }
    >
      <div style={{ marginTop: 16 }}>
        {/* Destination Workspace Selection */}
        <div
          style={{
            backgroundColor: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderRadius: 10,
            padding: 14,
            marginBottom: 16
          }}
        >
          <label className="text-caption" style={{ display: 'block', fontWeight: 600, color: '#334155', marginBottom: 8 }}>
            Chọn vị trí lưu trữ tập tin:
          </label>
          <Radio.Group
            value={targetFolderType}
            onChange={(e) => setTargetFolderType(e.target.value)}
            style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}
          >
            <Radio value="personal">
              <span style={{ fontSize: 13, fontWeight: 500 }}>
                📁 <b>Thư mục cá nhân của tôi (My Drive)</b> - Chỉ mình bạn có quyền truy cập
              </span>
            </Radio>
            <Radio value="department">
              <span style={{ fontSize: 13, fontWeight: 500 }}>
                🏢 <b>Thư mục phòng ban ({targetDepartment})</b> - Toàn bộ đồng nghiệp trong phòng thấy được
              </span>
            </Radio>
            <Radio value="public">
              <span style={{ fontSize: 13, fontWeight: 500 }}>
                🌐 <b>Tài liệu chung toàn công ty (Public)</b> - Tất cả nhân viên đều có thể đọc/tải
              </span>
            </Radio>
          </Radio.Group>

          {/* Department dropdown if admin wants to upload directly into any department */}
          {targetFolderType === 'department' && currentUser?.role === 'admin' && (
            <div style={{ marginTop: 10, paddingLeft: 24 }}>
              <span className="text-caption" style={{ marginRight: 8 }}>Chọn phòng ban đích:</span>
              <Select
                value={targetDepartment}
                onChange={setTargetDepartment}
                options={departments.map((d) => ({ value: d, label: d }))}
                style={{ width: 160 }}
              />
            </div>
          )}
        </div>

        <DropzoneArea onFilesSelected={handleFilesSelected} compact={selectedFiles.length > 0} />

        {selectedFiles.length > 0 && (
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 8
              }}
            >
              <span className="text-body-medium">
                Đã chọn {selectedFiles.length} tập tin (
                {formatBytes(selectedFiles.reduce((acc, f) => acc + f.size, 0))})
              </span>
              <button
                onClick={() => setSelectedFiles([])}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#DC2626',
                  cursor: 'pointer',
                  fontSize: 12
                }}
              >
                Xóa tất cả
              </button>
            </div>

            <div
              style={{
                maxHeight: 180,
                overflowY: 'auto',
                border: '1px solid #E2E8F0',
                borderRadius: 8,
                padding: '4px 8px',
                marginBottom: 16
              }}
            >
              <List
                size="small"
                dataSource={selectedFiles}
                renderItem={(file, index) => (
                  <List.Item
                    actions={[
                      <button
                        key="delete"
                        onClick={() => handleRemoveFile(index)}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          color: '#DC2626',
                          cursor: 'pointer',
                          padding: 4
                        }}
                      >
                        <DeleteOutlined />
                      </button>
                    ]}
                  >
                    <List.Item.Meta
                      avatar={<FileOutlined style={{ color: '#2563EB', fontSize: 18 }} />}
                      title={
                        <span
                          className="text-body-medium"
                          style={{
                            maxWidth: 320,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            display: 'inline-block'
                          }}
                        >
                          {file.name}
                        </span>
                      }
                      description={<span className="text-caption">{formatBytes(file.size)}</span>}
                    />
                  </List.Item>
                )}
              />
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
          <button
            id="btn-cancel-upload"
            className="btn-secondary-custom"
            onClick={() => {
              setSelectedFiles([]);
              onCancel();
            }}
          >
            Hủy bỏ
          </button>
          <button
            id="btn-submit-upload"
            className="btn-primary-custom"
            onClick={handleUploadSubmit}
            disabled={selectedFiles.length === 0}
            style={{
              opacity: selectedFiles.length === 0 ? 0.6 : 1,
              cursor: selectedFiles.length === 0 ? 'not-allowed' : 'pointer'
            }}
          >
            <CloudUploadOutlined />
            <span>Bắt đầu tải lên ({selectedFiles.length})</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
