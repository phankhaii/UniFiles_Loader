import axios from 'axios';

const CHUNK_SIZE = 1024 * 1024; // 1 MB per chunk

// Compute SHA-256 in browser using Web Crypto API (returns '' if unavailable)
export async function computeBrowserSha256(file) {
  try {
    if (!window.crypto?.subtle || file.size > 150 * 1024 * 1024) {
      return '';
    }
    const buffer = await file.arrayBuffer();
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return '';
  }
}

export function formatSpeed(bytesPerSec) {
  if (!bytesPerSec || bytesPerSec <= 0) return '0 KB/s';
  if (bytesPerSec >= 1024 * 1024) return `${(bytesPerSec / (1024 * 1024)).toFixed(2)} MB/s`;
  return `${(bytesPerSec / 1024).toFixed(1)} KB/s`;
}

export function formatEta(seconds) {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return '--';
  if (seconds < 60) return `${Math.ceil(seconds)}s`;
  const m = Math.floor(seconds / 60);
  const s = Math.ceil(seconds % 60);
  return `${m}m ${s}s`;
}

/**
 * Chunked & Resumable Upload Runner
 * Supports Pause/Resume via controller object: { paused: boolean, aborted: boolean }
 */
export async function uploadFileChunked({
  file,
  meta,
  authHeaders = {},
  controller,
  onProgress
}) {
  const sha256 = await computeBrowserSha256(file);
  const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE));

  onProgress({
    progress: 2,
    stage: 'init',
    speedBps: 0,
    etaSeconds: 0,
    uploadedChunks: 0,
    totalChunks,
    sha256
  });

  const initRes = await axios.post(
    '/api/upload/init',
    {
      filename: file.name,
      size: file.size,
      mimetype: file.type || 'application/octet-stream',
      sha256,
      totalChunks,
      folderType: meta.folderType || 'personal',
      folderId: meta.folderId || null,
      department: meta.department || 'Kỹ Thuật',
      uploaderEmail: meta.uploaderEmail,
      uploaderName: meta.uploaderName,
      uploaderRole: meta.uploaderRole,
      autoAiClassify: meta.autoAiClassify !== false,
      autoApplyAiFolder: Boolean(meta.autoApplyAiFolder)
    },
    { headers: authHeaders }
  );

  const { uploadId, uploadedChunks = [] } = initRes.data;
  const completedSet = new Set(uploadedChunks);
  let uploadedBytes = completedSet.size * CHUNK_SIZE;
  if (uploadedBytes > file.size) uploadedBytes = file.size;

  const startTime = Date.now();
  let sessionBytesTransferred = 0;

  for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
    // Handle Pause loop
    while (controller?.paused && !controller?.aborted) {
      onProgress({
        status: 'paused',
        progress: Math.min(95, Math.round((completedSet.size / totalChunks) * 95)),
        speedBps: 0,
        etaSeconds: 0,
        uploadedChunks: completedSet.size,
        totalChunks,
        uploadId
      });
      await new Promise((r) => setTimeout(r, 300));
    }

    if (controller?.aborted) {
      throw new Error('Đã hủy tải lên');
    }

    if (completedSet.has(chunkIndex)) {
      continue;
    }

    const start = chunkIndex * CHUNK_SIZE;
    const end = Math.min(file.size, start + CHUNK_SIZE);
    const blob = file.slice(start, end);

    const formData = new FormData();
    formData.append('uploadId', uploadId);
    formData.append('chunkIndex', String(chunkIndex));
    formData.append('chunk', blob, `chunk_${chunkIndex}`);

    await axios.post('/api/upload/chunk', formData, {
      headers: { ...authHeaders, 'Content-Type': 'multipart/form-data' }
    });

    completedSet.add(chunkIndex);
    const chunkBytes = end - start;
    uploadedBytes = Math.min(file.size, uploadedBytes + chunkBytes);
    sessionBytesTransferred += chunkBytes;

    const elapsedSec = Math.max(0.2, (Date.now() - startTime) / 1000);
    const speedBps = sessionBytesTransferred / elapsedSec;
    const remainingBytes = Math.max(0, file.size - uploadedBytes);
    const etaSeconds = speedBps > 0 ? remainingBytes / speedBps : 0;

    onProgress({
      status: 'uploading',
      progress: Math.min(95, Math.round((completedSet.size / totalChunks) * 95)),
      speedBps,
      etaSeconds,
      uploadedChunks: completedSet.size,
      totalChunks,
      uploadId,
      sha256
    });
  }

  onProgress({
    status: 'uploading',
    progress: 97,
    stage: 'merging',
    uploadedChunks: totalChunks,
    totalChunks,
    uploadId,
    sha256
  });

  const completeRes = await axios.post(
    '/api/upload/complete',
    { uploadId },
    { headers: authHeaders }
  );

  onProgress({
    status: 'success',
    progress: 100,
    speedBps: 0,
    etaSeconds: 0,
    uploadedChunks: totalChunks,
    totalChunks,
    uploadId,
    sha256: completeRes.data?.file?.sha256 || sha256,
    integrityVerified: completeRes.data?.file?.integrityVerified ?? true
  });

  return completeRes.data;
}

