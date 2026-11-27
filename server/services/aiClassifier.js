const fs = require('fs');
const path = require('path');

function getBasicCategory(filename, mimetype = '') {
  const ext = path.extname(filename || '').toLowerCase().replace('.', '');
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico'].includes(ext) || mimetype?.startsWith('image/')) {
    return 'image';
  }
  if (
    ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv', 'rtf', 'odt', 'md'].includes(ext) ||
    mimetype?.includes('pdf') ||
    mimetype?.includes('document') ||
    mimetype?.includes('sheet') ||
    mimetype?.includes('word') ||
    mimetype?.includes('presentation')
  ) {
    return 'document';
  }
  if (['mp4', 'webm', 'mkv', 'avi', 'mov', 'wmv'].includes(ext) || mimetype?.startsWith('video/')) {
    return 'video';
  }
  if (['mp3', 'wav', 'ogg', 'flac', 'aac', 'm4a'].includes(ext) || mimetype?.startsWith('audio/')) {
    return 'audio';
  }
  if (['zip', 'rar', '7z', 'tar', 'gz', 'bz2'].includes(ext) || mimetype?.includes('zip') || mimetype?.includes('compressed')) {
    return 'archive';
  }
  if (
    ['js', 'jsx', 'ts', 'tsx', 'html', 'css', 'json', 'py', 'java', 'c', 'cpp', 'cs', 'php', 'sql', 'sh', 'yaml', 'yml', 'xml'].includes(ext)
  ) {
    return 'code';
  }
  return 'other';
}

function extractReadableText(filePath, filename, mimetype) {
  if (!filePath || !fs.existsSync(filePath)) return '';
  try {
    const stat = fs.statSync(filePath);
    const maxBytes = Math.min(stat.size, 64 * 1024);
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(maxBytes);
    fs.readSync(fd, buf, 0, maxBytes, 0);
    fs.closeSync(fd);

    const ext = path.extname(filename || '').toLowerCase();
    if (ext === '.pdf' || mimetype === 'application/pdf') {
      const raw = buf.toString('latin1');
      // Extract PDF metadata Title/Author or readable ASCII/UTF words
      const titleMatch = raw.match(/\/Title\s*\(([^)]{2,120})\)/);
      const readableParts = raw.match(/[A-Za-z0-9_\-\s]{5,80}/g) || [];
      const filtered = readableParts
        .filter((s) => !/^(endobj|stream|endstream|obj|xref|trailer|FlateDecode|Font|Type)/.test(s.trim()))
        .slice(0, 12)
        .join(' ');
      return `${titleMatch ? titleMatch[1] : ''} ${filtered}`.trim().slice(0, 800);
    }

    const text = buf.toString('utf8');
    // Check if mostly printable
    const nonPrintable = (text.match(/[\x00-\x08\x0E-\x1F]/g) || []).length;
    if (nonPrintable > text.length * 0.15) return '';
    return text.slice(0, 1500);
  } catch {
    return '';
  }
}

const DOMAIN_RULES = [
  {
    topic: 'Tài chính & Kế toán',
    department: 'Kế Toán',
    folderType: 'department',
    sensitivity: 'Bảo mật',
    keywords: [
      'bao cao tai chinh', 'tai chinh', 'ke toan', 'hoa don', 'invoice', 'doanh thu',
      'loi nhuan', 'chi phi', 'luong', 'bang luong', 'thue', 'tax', 'budget', 'ngan sach',
      'q1', 'q2', 'q3', 'q4', 'finance', 'accounting', 'xlsx', 'csv', 'quy'
    ],
    tags: ['Tài chính', 'Kế toán', 'Báo cáo']
  },
  {
    topic: 'Kỹ thuật & Mã nguồn',
    department: 'Kỹ Thuật',
    folderType: 'department',
    sensitivity: 'Nội bộ',
    keywords: [
      'code', 'source', 'api', 'backend', 'frontend', 'server', 'client', 'microservices',
      'database', 'sql', 'schema', 'architecture', 'kien truc', 'dev', 'oop', 'java',
      'python', 'react', 'node', 'javascript', 'typescript', 'config', 'docker', 'ltht',
      'thuat toan', 'he thong', 'it', 'thuc tap', 'hoi dong', 'git', 'json'
    ],
    tags: ['Kỹ thuật', 'Hệ thống', 'Lập trình']
  },
  {
    topic: 'Marketing & Thiết kế',
    department: 'Marketing',
    folderType: 'department',
    sensitivity: 'Nội bộ',
    keywords: [
      'banner', 'poster', 'logo', 'marketing', 'chien dich', 'campaign', 'quang cao',
      'ads', 'social', 'brand', 'design', 'thiet ke', 'truyen thong', 'video', 'clip',
      'trailer', 'thumbnail', 'figma', 'photoshop', 'growth', 'seo', 'content'
    ],
    tags: ['Marketing', 'Thiết kế', 'Truyền thông']
  },
  {
    topic: 'Nhân sự & Hành chính',
    department: 'Nhân Sự',
    folderType: 'department',
    sensitivity: 'Bảo mật',
    keywords: [
      'nhan su', 'hr', 'tuyen dung', 'ung vien', 'cv', 'resume', 'hop dong lao dong',
      'nghi phep', 'cham cong', 'dao tao', 'onboarding', 'kpi', 'danh gia', 'nhan vien',
      'staff', 'employee', 'salary'
    ],
    tags: ['Nhân sự', 'Hành chính', 'Hồ sơ']
  },
  {
    topic: 'Pháp lý & Quy chế Công ty',
    department: 'Ban Giám Đốc',
    folderType: 'public',
    sensitivity: 'Công khai',
    keywords: [
      'quy che', 'noi quy', 'chinh sach', 'policy', 'handbook', 'thong bao', 'quyet dinh',
      'cong ty', 'toan cong ty', 'giam doc', 'ceo', 'ban hanh', 'quy dinh', 'hop dong',
      'contract', 'nda', 'legal', 'de cuong', 'do an'
    ],
    tags: ['Quy chế', 'Văn bản chung', 'Chính sách']
  },
  {
    topic: 'Học thuật & Tài liệu Đào tạo',
    department: 'Kỹ Thuật',
    folderType: 'personal',
    sensitivity: 'Nội bộ',
    keywords: [
      'chapter', 'chuong', 'bai giang', 'slide', 'lecture', 'giao trinh', 'de cuong',
      'do an', 'bai tap', 'study', 'course', 'exam', 'on tap', 'vku', 'oop', 'java',
      'report', 'seminar', 'research'
    ],
    tags: ['Học thuật', 'Đào tạo', 'Tài liệu']
  }
];

function normalizeVietnamese(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[_\-.]+/g, ' ');
}

function heuristicClassify({ filename, mimetype, size, contentText }) {
  const category = getBasicCategory(filename, mimetype);
  const normalizedName = normalizeVietnamese(filename);
  const normalizedText = normalizeVietnamese(contentText);
  const combined = `${normalizedName} ${normalizedText}`;

  let bestRule = null;
  let bestScore = 0;
  let matchedKeywords = [];

  for (const rule of DOMAIN_RULES) {
    let score = 0;
    const hits = [];
    for (const kw of rule.keywords) {
      if (normalizedName.includes(kw)) {
        score += 3;
        hits.push(kw);
      } else if (normalizedText.includes(kw)) {
        score += 1.5;
        hits.push(kw);
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestRule = rule;
      matchedKeywords = hits;
    }
  }

  // Fallback by category if no strong keyword match
  if (!bestRule || bestScore < 1.5) {
    if (category === 'code') {
      bestRule = DOMAIN_RULES[1];
      bestScore = 2.5;
    } else if (category === 'image' || category === 'video' || category === 'audio') {
      bestRule = {
        topic: category === 'image' ? 'Hình ảnh & Đồ họa' : 'Đa phương tiện (Media)',
        department: 'Marketing',
        folderType: 'personal',
        sensitivity: 'Nội bộ',
        tags: [category === 'image' ? 'Hình ảnh' : category === 'video' ? 'Video' : 'Âm thanh', 'Media']
      };
      bestScore = 2;
    } else if (category === 'archive') {
      bestRule = {
        topic: 'Lưu trữ & Sao lưu',
        department: 'Kỹ Thuật',
        folderType: 'personal',
        sensitivity: 'Nội bộ',
        tags: ['Sao lưu', 'Tệp nén', 'Archive']
      };
      bestScore = 2;
    } else {
      bestRule = {
        topic: 'Tài liệu Văn phòng Chung',
        department: 'Ban Giám Đốc',
        folderType: 'personal',
        sensitivity: 'Nội bộ',
        tags: ['Tài liệu', 'Văn phòng']
      };
      bestScore = 1.5;
    }
  }

  // Detect sensitivity overrides
  let sensitivity = bestRule.sensitivity;
  if (/mat|secret|confidential|luong|tai chinh|hop dong|password|key|token/.test(combined)) {
    sensitivity = 'Bảo mật';
  }
  if (/tuyet mat|top secret|private key/.test(combined)) {
    sensitivity = 'Tuyệt mật';
  }

  const confidence = Math.min(98, Math.max(68, Math.round(62 + bestScore * 6)));
  const ext = path.extname(filename || '').toUpperCase().replace('.', '') || 'FILE';
  const sizeLabel = size > 10 * 1024 * 1024 ? 'dung lượng lớn' : size > 1024 * 1024 ? 'dung lượng trung bình' : 'nhẹ';

  const summary = `AI phân loại tệp ${ext} (${sizeLabel}) vào nhóm "${bestRule.topic}". ${matchedKeywords.length > 0
    ? `Phát hiện từ khóa ngữ nghĩa: ${matchedKeywords.slice(0, 4).join(', ')}.`
    : `Phân tích dựa trên định dạng (${category}) và cấu trúc tệp.`
    } Đề xuất lưu tại phòng ${bestRule.department} (Mức độ: ${sensitivity}).`;

  return {
    category,
    aiTopic: bestRule.topic,
    suggestedDepartment: bestRule.department,
    suggestedFolderType: bestRule.folderType,
    sensitivity,
    tags: Array.from(new Set([...bestRule.tags, ext])),
    summary,
    confidence,
    engine: 'UniFiles AI Semantic Engine v2',
    classifiedAt: new Date().toISOString()
  };
}

async function classifyWithGemini({ filename, mimetype, size, contentText, apiKey }) {
  const prompt = `Bạn là AI phân loại tài liệu cho hệ thống lưu trữ doanh nghiệp UniFiles Loader.
Hãy phân tích tệp sau và trả về DUY NHẤT một JSON object hợp lệ (không markdown) với các trường:
- category: một trong ['document','image','video','audio','archive','code','other']
- aiTopic: chuỗi tiếng Việt ngắn gọn (vd: "Tài chính & Kế toán", "Kỹ thuật & Mã nguồn", "Marketing & Thiết kế", "Nhân sự & Hành chính", "Pháp lý & Quy chế", "Học thuật & Đào tạo", "Đa phương tiện", "Lưu trữ & Sao lưu")
- suggestedDepartment: một trong ['Ban Giám Đốc','Kỹ Thuật','Kế Toán','Marketing','Nhân Sự']
- suggestedFolderType: một trong ['personal','department','public']
- sensitivity: một trong ['Công khai','Nội bộ','Bảo mật','Tuyệt mật']
- tags: mảng 2-4 từ khóa tiếng Việt ngắn
- summary: 1-2 câu tiếng Việt mô tả ngắn gọn nội dung/mục đích file
- confidence: số nguyên từ 70 đến 99

Thông tin file:
- Tên file: ${filename}
- MIME: ${mimetype || 'unknown'}
- Kích thước: ${size} bytes
- Trích đoạn nội dung: ${contentText ? contentText.slice(0, 800) : '(không có text)'}`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2 }
    })
  });

  if (!response.ok) {
    throw new Error(`Gemini API HTTP ${response.status}`);
  }
  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const cleaned = rawText.replace(/```json|```/gi, '').trim();
  const parsed = JSON.parse(cleaned);
  return {
    category: parsed.category || getBasicCategory(filename, mimetype),
    aiTopic: parsed.aiTopic || 'Tài liệu Văn phòng',
    suggestedDepartment: parsed.suggestedDepartment || 'Ban Giám Đốc',
    suggestedFolderType: parsed.suggestedFolderType || 'personal',
    sensitivity: parsed.sensitivity || 'Nội bộ',
    tags: Array.isArray(parsed.tags) ? parsed.tags.slice(0, 5) : [],
    summary: parsed.summary || 'Đã phân tích bằng Gemini AI.',
    confidence: Number(parsed.confidence) || 90,
    engine: 'Google Gemini AI',
    classifiedAt: new Date().toISOString()
  };
}

async function classifyFile({ filePath, filename, mimetype, size, snippet = '', geminiApiKey = '' }) {
  const extracted = extractReadableText(filePath, filename, mimetype);
  const contentText = `${snippet || ''} ${extracted}`.trim();

  if (geminiApiKey && geminiApiKey.trim()) {
    try {
      return await classifyWithGemini({
        filename,
        mimetype,
        size,
        contentText,
        apiKey: geminiApiKey.trim()
      });
    } catch (err) {
      console.warn('Gemini fallback to local AI engine:', err.message);
    }
  }

  return heuristicClassify({ filename, mimetype, size, contentText });
}

module.exports = {
  getBasicCategory,
  classifyFile
};

