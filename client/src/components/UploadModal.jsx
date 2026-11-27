import React, { useState } from 'react';
import { Modal, List, Radio, Select, Switch } from 'antd';
import {
  CloudUploadOutlined,
  DeleteOutlined,
  FileOutlined,
  RobotOutlined
} from '@ant-design/icons';
import DropzoneArea from './DropzoneArea';
import { formatBytes } from '../utils/fileHelpers';

export default function UploadModal({
  visible,
  onCancel,
  onStartUpload,
  currentUser,
  folders = [],
  defaultFolderType = 'personal',
  defaultFolderId = null,
  defaultDepartment
}) {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [targetFolderType, setTargetFolderType] = useState(
    defaultFolderType === 'all' ? 'personal' : defaultFolderType
  );
  const [targetDepartment, setTargetDepartment] = useState(
    defaultDepartment || currentUser?.department || 'Kỹ Thuật'
  );
  const [targetFolderId, setTargetFolderId] = useState(defaultFolderId || null);
  const [autoAiClassify, setAutoAiClassify] = useState(true);
  const [autoApplyAiFolder, setAutoApplyAiFolder] = useState(false);

  const departments = ['Ban Giám Đốc', 'Kỹ Thuật', 'Kế Toán', 'Marketing', 'Nhân Sự'];

  const matchingFolders = folders.filter(
    (f) => f.folderType === targetFolderType && (targetFolderType !== 'department' || f.department === targetDepartment)
  );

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
      folderId: targetFolderId,
      department: targetDepartment,
      autoAiClassify,
      autoApplyAiFolder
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
      width={620}
      centered
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <CloudUploadOutlined style={{ color: '#2563EB', fontSize: 22 }} />
          <div>
            <span className="text-h2" style={{ margin: 0 }}>
              Tải tập tin lên Server (Chunked + SHA-256 + AI)
            </span>
            <div className="text-caption" style={{ color: '#64748B' }}>
              Người thực hiện: <b>{currentUser?.name}</b> ({currentUser?.department})
            </div>
          </div>
        </div>
      }
    >
      <div style={{ marginTop: 14 }}>
        <div
          style={{
            backgroundColor: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderRadius: 10,
            padding: 14,
            marginBottom: 14
          }}
        >
          <label className="text-caption" style={{ display: 'block', fontWeight: 600, color: '#334155', marginBottom: 8 }}>
            Chọn không gian & thư mục lưu trữ:
          </label>
          <Radio.Group
            value={targetFolderType}
            onChange={(e) => {
              setTargetFolderType(e.target.value);
              setTargetFolderId(null);
            }}
            style={{ display: 'flex', flexDirection: 'column', gap: 6, width: '100%' }}
          >
            <Radio value="personal">
              <span style={{ fontSize: 13 }}>📁 <b>Thư mục cá nhân (My Drive)</b></span>
            </Radio>
            <Radio value="department">
              <span style={{ fontSize: 13 }}>🏢 <b>Thư mục phòng ban ({targetDepartment})</b></span>
            </Radio>
            <Radio value="public">
              <span style={{ fontSize: 13 }}>🌐 <b>Tài liệu chung toàn công ty (Public)</b></span>
            </Radio>
          </Radio.Group>

          <div style={{ display: 'flex', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
            {targetFolderType === 'department' && currentUser?.role === 'admin' && (
              <Select
                value={targetDepartment}
                onChange={(d) => {
                  setTargetDepartment(d);
                  setTargetFolderId(null);
                }}
                options={departments.map((d) => ({ value: d, label: `Phòng ${d}` }))}
                style={{ width: 180 }}
              />
            )}

            <Select
              value={targetFolderId || 'root'}
              onChange={(v) => setTargetFolderId(v === 'root' ? null : v)}
              options={[
                { value: 'root', label: '📂 Thư mục gốc (Root)' },
                ...matchingFolders.map((f) => ({ value: f.id, label: `📁 ${f.name}` }))
              ]}
              style={{ flex: 1, minWidth: 200 }}
            />
          </div>

          <div
            style={{
              marginTop: 12,
              paddingTop: 10,
              borderTop: '1px solid #E2E8F0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 8
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
              <RobotOutlined style={{ color: '#7C3AED', fontSize: 15 }} />
              <span style={{ fontWeight: 600, color: '#334155' }}>AI tự động phân loại & gắn thẻ:</span>
              <Switch size="small" checked={autoAiClassify} onChange={setAutoAiClassify} />
            </div>

            {autoAiClassify && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                <span style={{ color: '#64748B' }}>Tự chuyển phòng ban theo AI:</span>
                <Switch size="small" checked={autoApplyAiFolder} onChange={setAutoApplyAiFolder} />
              </div>
            )}
          </div>
        </div>

        <DropzoneArea onFilesSelected={handleFilesSelected} compact={selectedFiles.length > 0} />

        {selectedFiles.length > 0 && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span className="text-body-medium">
                Đã chọn {selectedFiles.length} tập tin ({formatBytes(selectedFiles.reduce((acc, f) => acc + f.size, 0))})
              </span>
              <button
                onClick={() => setSelectedFiles([])}
                style={{ border: 'none', background: 'transparent', color: '#DC2626', cursor: 'pointer', fontSize: 12 }}
              >
                Xóa tất cả
              </button>
            </div>

            <div
              style={{
                maxHeight: 160,
                overflowY: 'auto',
                border: '1px solid #E2E8F0',
                borderRadius: 8,
                padding: '4px 8px',
                marginBottom: 14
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
                        style={{ border: 'none', background: 'transparent', color: '#DC2626', cursor: 'pointer', padding: 4 }}
                      >
                        <DeleteOutlined />
                      </button>
                    ]}
                  >
                    <List.Item.Meta
                      avatar={<FileOutlined style={{ color: '#2563EB', fontSize: 18 }} />}
                      title={<span className="text-body-medium">{file.name}</span>}
                      description={<span className="text-caption">{formatBytes(file.size)}</span>}
                    />
                  </List.Item>
                )}
              />
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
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
