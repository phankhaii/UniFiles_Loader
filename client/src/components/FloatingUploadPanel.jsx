import React, { useState } from 'react';
import {
  CloseOutlined,
  DownOutlined,
  UpOutlined,
  CheckCircleFilled,
  LoadingOutlined,
  ExclamationCircleFilled,
  CloudUploadOutlined,
  PauseCircleOutlined,
  PlayCircleOutlined,
  SafetyCertificateOutlined
} from '@ant-design/icons';
import { formatBytes } from '../utils/fileHelpers';
import { formatSpeed, formatEta } from '../utils/uploadManager';

export default function FloatingUploadPanel({ uploads, onClose, onTogglePause }) {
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
        width: 400,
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
              : `Đang truyền tải Chunk (${completedFiles}/${totalFiles})...`}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            onClick={() => setIsMinimized(!isMinimized)}
            style={{ border: 'none', background: 'transparent', color: '#94A3B8', cursor: 'pointer', padding: 2 }}
          >
            {isMinimized ? <UpOutlined /> : <DownOutlined />}
          </button>

          <button
            onClick={onClose}
            style={{ border: 'none', background: 'transparent', color: '#94A3B8', cursor: 'pointer', padding: 2 }}
          >
            <CloseOutlined />
          </button>
        </div>
      </div>

      {/* Body */}
      {!isMinimized && (
        <div style={{ maxHeight: 280, overflowY: 'auto', padding: 12, backgroundColor: '#FFFFFF' }}>
          {uploads.map((item) => {
            const isDone = item.status === 'success' || item.progress === 100;
            const isError = item.status === 'error';
            const isPaused = item.status === 'paused';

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
                      maxWidth: 230,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      fontSize: 13
                    }}
                  >
                    {item.name}
                  </span>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {!isDone && !isError && onTogglePause && (
                      <button
                        onClick={() => onTogglePause(item.id)}
                        title={isPaused ? 'Tiếp tục (Resume)' : 'Tạm dừng (Pause)'}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          cursor: 'pointer',
                          color: isPaused ? '#16A34A' : '#CA8A04',
                          fontSize: 16,
                          padding: 0,
                          display: 'flex'
                        }}
                      >
                        {isPaused ? <PlayCircleOutlined /> : <PauseCircleOutlined />}
                      </button>
                    )}

                    <span style={{ fontSize: 12, fontWeight: 600 }}>
                      {isError ? (
                        <span style={{ color: '#DC2626', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <ExclamationCircleFilled /> Lỗi
                        </span>
                      ) : isDone ? (
                        <span style={{ color: '#16A34A', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <CheckCircleFilled /> 100%
                        </span>
                      ) : isPaused ? (
                        <span style={{ color: '#CA8A04' }}>Tạm dừng ({item.progress || 0}%)</span>
                      ) : (
                        <span style={{ color: '#2563EB', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <LoadingOutlined spin /> {item.progress || 0}%
                        </span>
                      )}
                    </span>
                  </div>
                </div>

                <div className="custom-progress-track" style={{ height: 6, marginTop: 4 }}>
                  <div
                    className={`custom-progress-bar ${isError ? 'danger' : isDone ? 'finished' : isPaused ? 'warning' : ''}`}
                    style={{
                      width: `${item.progress || (isDone ? 100 : 0)}%`,
                      backgroundColor: isError ? '#DC2626' : isDone ? '#16A34A' : isPaused ? '#CA8A04' : '#2563EB'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 5, fontSize: 11, color: '#64748B' }}>
                  <span>
                    {formatBytes(item.size)}
                    {item.totalChunks ? ` • Chunk ${item.uploadedChunks || 0}/${item.totalChunks}` : ''}
                  </span>
                  <span>
                    {isDone ? (
                      <span style={{ color: '#16A34A', fontWeight: 500 }}>
                        <SafetyCertificateOutlined /> SHA-256 & AI OK
                      </span>
                    ) : isError ? (
                      <span style={{ color: '#DC2626' }}>{item.errorMessage || 'Lỗi tải lên'}</span>
                    ) : isPaused ? (
                      'Có thể tiếp tục bất cứ lúc nào'
                    ) : (
                      `${formatSpeed(item.speedBps)} • ETA: ${formatEta(item.etaSeconds)}`
                    )}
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
