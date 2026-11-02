import React from 'react';
import { Modal } from 'antd';
import { ExclamationCircleFilled, DeleteOutlined } from '@ant-design/icons';
import { formatBytes } from '../utils/fileHelpers';

export default function DeleteConfirmModal({ visible, file, onCancel, onConfirm, loading }) {
  if (!file) return null;

  return (
    <Modal
      open={visible}
      onCancel={onCancel}
      footer={null}
      width={440}
      centered
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <ExclamationCircleFilled style={{ color: '#DC2626', fontSize: 20 }} />
          <span className="text-h2" style={{ margin: 0, color: '#DC2626' }}>
            Xác nhận xóa tập tin
          </span>
        </div>
      }
    >
      <div style={{ marginTop: 14 }}>
        <p className="text-body" style={{ color: '#334155', marginBottom: 12 }}>
          Bạn có chắc chắn muốn xóa file này khỏi ổ đĩa server không? Hành động này không thể hoàn tác.
        </p>

        <div
          style={{
            backgroundColor: '#FEF2F2',
            border: '1px solid #FECACA',
            borderRadius: 8,
            padding: 12,
            marginBottom: 20
          }}
        >
          <div className="text-body-medium" style={{ color: '#991B1B', wordBreak: 'break-all' }}>
            {file.name}
          </div>
          <div className="text-caption" style={{ color: '#B91C1C', marginTop: 4 }}>
            Kích thước: {formatBytes(file.size)} | Định dạng: {file.mimetype || 'Unknown'}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button
            type="button"
            className="btn-secondary-custom"
            onClick={onCancel}
            disabled={loading}
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            id="btn-confirm-delete-file"
            className="btn-danger-custom"
            onClick={() => onConfirm(file.id)}
            disabled={loading}
          >
            <DeleteOutlined />
            <span>{loading ? 'Đang xóa...' : 'Xóa vĩnh viễn'}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
