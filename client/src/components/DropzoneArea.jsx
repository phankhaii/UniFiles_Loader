import React, { useState, useRef } from 'react';
import { CloudUploadOutlined, FileAddOutlined } from '@ant-design/icons';

export default function DropzoneArea({ onFilesSelected, compact = false }) {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesSelected(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesSelected(Array.from(e.target.files));
      e.target.value = ''; // reset so same file can be selected again
    }
  };

  return (
    <div
      id="unifiles-dropzone"
      className={`dropzone-container ${isDragOver ? 'drag-over' : ''}`}
      onDragOver={handleDragOver}
      onDragEnter={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
      style={{
        padding: compact ? '20px 16px' : '32px 24px',
        borderRadius: 12,
        cursor: 'pointer',
        textAlign: 'center',
        marginBottom: 24
      }}
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        multiple
        style={{ display: 'none' }}
      />
      <div
        style={{
          width: 52,
          height: 52,
          borderRadius: 12,
          backgroundColor: isDragOver ? '#DBEAFE' : '#F1F5F9',
          color: isDragOver ? '#2563EB' : '#64748B',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 14px auto',
          transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)'
        }}
      >
        <CloudUploadOutlined style={{ fontSize: 26, color: isDragOver ? '#2563EB' : '#475569' }} />
      </div>

      <div style={{ fontSize: 16, fontWeight: 600, color: '#0F172A', marginBottom: 4 }}>
        {isDragOver ? 'Thả các file vào đây ngay!' : 'Kéo & thả file vào đây để tải lên'}
      </div>
      <div className="text-caption" style={{ color: '#64748B' }}>
        Hỗ trợ tài liệu, hình ảnh, video, âm thanh, file zip lên đến 1GB/file
      </div>
    </div>
  );
}
