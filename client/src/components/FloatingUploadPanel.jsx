import React, { useState } from 'react';
import {
  CloseOutlined,
  DownOutlined,
  UpOutlined,
  CheckCircleFilled,
  LoadingOutlined,
  ExclamationCircleFilled,
  CloudUploadOutlined
} from '@ant-design/icons';
import { formatBytes } from '../utils/fileHelpers';

export default function FloatingUploadPanel({ uploads, onClose, onClearCompleted }) {
  const [isMinimized, setIsMinimized] = useState(false);

  if (!uploads || uploads.length === 0) return null;

  const totalFiles = uploads.length;
  const completedFiles = uploads.filter((u) => u.status === 'success').length;
  const errorFiles = uploads.filter((u) => u.status === 'error').length;
  const isAllCompleted = completedFiles + errorFiles === totalFiles;

  return (
    <div
      className="floating-upload-modal"
      style={{
        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1)'
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px',
          backgroundColor: '#0F172A',
          color: '#FFFFFF'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <CloudUploadOutlined style={{ color: '#38BDF8', fontSize: 16 }} />
          <span style={{ fontSize: 13, fontWeight: 600 }}>
            {isAllCompleted
              ? `Hoàn tất tải lên (${completedFiles}/${totalFiles})`
              : `Đang tải lên (${completedFiles}/${totalFiles})...`}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            onClick={() => setIsMinimized(!isMinimized)}
            style={{
              border: 'none',
              background: 'transparent',
              color: '#94A3B8',
              cursor: 'pointer',
              padding: 2,
              display: 'flex',
              alignItems: 'center'
            }}
          >
            {isMinimized ? <UpOutlined /> : <DownOutlined />}
          </button>

          <button
            onClick={onClose}
            style={{
              border: 'none',
              background: 'transparent',
              color: '#94A3B8',
              cursor: 'pointer',
              padding: 2,
              display: 'flex',
              alignItems: 'center'
            }}
          >
            <CloseOutlined />
          </button>
        </div>
      </div>

      {/* Body with progress bars */}
      {!isMinimized && (
        <div
          style={{
            maxHeight: 260,
            overflowY: 'auto',
            padding: 12,
            backgroundColor: '#FFFFFF'
          }}
        >
          {uploads.map((item) => {
            const isDone = item.status === 'success' || item.progress === 100;
            const isError = item.status === 'error';

            return (
              <div
                key={item.id}
                style={{
                  padding: '8px 10px',
                  borderRadius: 8,
                  backgroundColor: '#F8FAFC',
                  marginBottom: 8,
                  border: '1px solid #E2E8F0'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span
                    className="text-body-medium"
                    style={{
                      maxWidth: 240,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      fontSize: 13
                    }}
                  >
                    {item.name}
                  </span>

                  <span style={{ fontSize: 12, fontWeight: 500 }}>
                    {isError ? (
                      <span style={{ color: '#DC2626', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <ExclamationCircleFilled /> Lỗi
                      </span>
                    ) : isDone ? (
                      <span style={{ color: '#16A34A', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <CheckCircleFilled /> 100%
                      </span>
                    ) : (
                      <span style={{ color: '#2563EB', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <LoadingOutlined spin /> {item.progress || 0}%
                      </span>
                    )}
                  </span>
                </div>

                {/* Custom Progress Bar: 6px-8px, full rounded, bg #E2E8F0, fill #2563EB -> #16A34A when 100% */}
                <div className="custom-progress-track" style={{ height: 6, marginTop: 6 }}>
                  <div
                    className={`custom-progress-bar ${isError ? 'danger' : isDone ? 'finished' : ''}`}
                    style={{
                      width: `${item.progress || (isDone ? 100 : 0)}%`,
                      backgroundColor: isError ? '#DC2626' : isDone ? '#16A34A' : '#2563EB'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                  <span className="text-caption" style={{ color: '#94A3B8' }}>
                    {formatBytes(item.size)}
                  </span>
                  <span className="text-caption" style={{ color: isDone ? '#16A34A' : isError ? '#DC2626' : '#64748B' }}>
                    {isDone ? 'Đã lưu trên server' : isError ? item.errorMessage || 'Lỗi tải lên' : 'Đang xử lý...'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
