import React from 'react';
import {
  FileTextOutlined,
  FileImageOutlined,
  VideoCameraOutlined,
  CustomerServiceOutlined,
  FileZipOutlined,
  CodeOutlined,
  FileOutlined
} from '@ant-design/icons';

export function formatBytes(bytes, decimals = 1) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

export function formatDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';
  
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
}

export function getCategoryInfo(category) {
  switch (category) {
    case 'image':
      return {
        label: 'Hình ảnh',
        color: '#2563EB',
        bgColor: '#EFF6FF',
        icon: <FileImageOutlined style={{ fontSize: 24, color: '#2563EB' }} />
      };
    case 'document':
      return {
        label: 'Tài liệu',
        color: '#0284C7',
        bgColor: '#F0F9FF',
        icon: <FileTextOutlined style={{ fontSize: 24, color: '#0284C7' }} />
      };
    case 'video':
      return {
        label: 'Video',
        color: '#7C3AED',
        bgColor: '#F5F3FF',
        icon: <VideoCameraOutlined style={{ fontSize: 24, color: '#7C3AED' }} />
      };
    case 'audio':
      return {
        label: 'Âm thanh',
        color: '#D97706',
        bgColor: '#FFFBEB',
        icon: <CustomerServiceOutlined style={{ fontSize: 24, color: '#D97706' }} />
      };
    case 'archive':
      return {
        label: 'Tệp nén',
        color: '#EA580C',
        bgColor: '#FFF7ED',
        icon: <FileZipOutlined style={{ fontSize: 24, color: '#EA580C' }} />
      };
    case 'code':
      return {
        label: 'Mã nguồn',
        color: '#0D9488',
        bgColor: '#F0FDFA',
        icon: <CodeOutlined style={{ fontSize: 24, color: '#0D9488' }} />
      };
    default:
      return {
        label: 'Khác',
        color: '#64748B',
        bgColor: '#F8FAFC',
        icon: <FileOutlined style={{ fontSize: 24, color: '#64748B' }} />
      };
  }
}
