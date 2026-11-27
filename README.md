# UniFiles Loader — Hệ thống Lưu trữ và Chia sẻ Tệp tin Tập trung

> **ĐỒ ÁN CƠ SỞ IV** — Khoa Khoa học Máy tính, **Trường Đại học Công nghệ Thông tin và Truyền thông Việt - Hàn (VKU)**

## 1. Thông tin đề tài & Nhóm thực hiện

- **Tên đồ án:** Xây dựng Hệ thống Lưu trữ và Chia sẻ Tệp tin Tập trung (**UniFiles Loader**)
- **Giảng viên hướng dẫn:** TS. Lê Thị Thu Nga
- **Sinh viên thực hiện:**
  - **Phan Minh Khải** — MSSV: `24IT103` — Lớp: `24GIT1` — Ngành: Công nghệ thông tin — SĐT: `0814948812` — Email: `khaipm.24it@vku.udn.vn`
  - **Nguyễn Thành Nhân** — MSSV: `24IT186` — Lớp: `24GIT1` — Ngành: Công nghệ thông tin — SĐT: `0877484193` — Email: `nhannt.24it@vku.udn.vn`

---

## 2. Mô tả đề tài

**UniFiles Loader** được xây dựng theo mô hình **Client–Server** trên nền tảng Web (tương tự Google Drive / Nextcloud), giúp cá nhân và các phòng ban trong tổ chức lưu trữ dữ liệu tập trung, phân quyền theo vai trò (RBAC), tối ưu truyền tải tệp tin dung lượng lớn qua mạng và hỗ trợ **AI tự động phân loại tệp**.

### Công nghệ sử dụng (theo mã nguồn hiện tại)
- **Frontend (`client/`):** React `19.3.1`, Vite `8.3.5`, Ant Design `6.6.8`, `@ant-design/icons`, Axios `1.21.0`, `qrcode.react` `4.2.0`, Web Crypto API (SHA-256), `oxlint`.
- **Backend (`server/`):** Node.js, Express `4.19.2`, Multer `1.4.5-lts.1`, WebSocket `ws`, `@supabase/supabase-js` `2.118.0`, Node `crypto` (JWT HS256, `scrypt`, HMAC Signed URL, SHA-256 Stream, Bandwidth Throttle Transform Stream).
- **Cơ sở dữ liệu & Lưu trữ:** Local JSON Storage (`server/data/`) + Local File Engine (`server/uploads/`) chạy song song đồng bộ với **Supabase PostgreSQL** (`supabase_schema.sql`).

---

## 3. Tính năng hệ thống

### 3.1. Đối với Người dùng (Client / User)
- **Quản lý tệp tin & Cây thư mục (Folder Tree):**
  - Phân tách không gian lưu trữ: *Thư mục cá nhân (My Drive)*, *Thư mục phòng ban* (`Ban Giám Đốc`, `Kỹ Thuật`, `Kế Toán`, `Marketing`, `Nhân Sự`), *Tài liệu chung toàn công ty (Public)*.
  - Tạo, đổi tên, xóa thư mục đa cấp; điều hướng theo Breadcrumb; di chuyển tệp tin giữa các thư mục và không gian (`MoveFileModal`).
- **Truyền tải dữ liệu thông minh (Chunked & Resumable Upload):**
  - Cắt tệp thành từng đoạn **1 MB/chunk** ở Client (`client/src/utils/uploadManager.js`) và ghép bằng `fs.createReadStream` / `fs.createWriteStream` ở Server để tránh tràn RAM.
  - Hỗ trợ **Tạm dừng / Tiếp tục (Pause / Resume)** và tiếp tục upload các chunk còn thiếu theo phiên `uploadId`.
  - Bảng tiến trình nổi (`FloatingUploadPanel`) hiển thị phần trăm, tiến độ chunk, tốc độ truyền (`KB/s`, `MB/s`) và thời gian còn lại (**ETA**).
- **Kiểm tra tính toàn vẹn dữ liệu (Data Integrity):**
  - Tự động tính mã băm **SHA-256** tại Client và đối chiếu lại bằng Stream SHA-256 tại Server khi hoàn tất ghép tệp.
- **Xem trước tệp tin (File Preview) & Streaming:**
  - Xem trực tiếp hình ảnh, tài liệu PDF (`iframe`), văn bản & mã nguồn (`.txt`, `.json`, `.js`, `.jsx`, `.md`, `.css`, `.html`, `.sql`), phát Video/Audio qua **HTTP `206 Partial Content` Range Streaming**.
  - Thanh xem nhanh bên phải (`QuickPeekDrawer`) hiển thị preview, trích đoạn nội dung, thông tin AI và SHA-256.
- **Chia sẻ bảo mật & Signed URLs:**
  - Tạo đường dẫn chia sẻ công khai hoặc nội bộ kèm **Mật khẩu bảo vệ**, **Thời gian hết hạn**, **Giới hạn lượt tải**, **Mã QR** (`ShareModal`) và **Signed URL (HMAC-SHA256)**.
  - Trang truy cập liên kết chia sẻ riêng (`ShareAccessPage` tại `/?share=<token>`).
- **Tìm kiếm & Bộ lọc nâng cao:**
  - Tìm theo tên tệp, trích đoạn nội dung, người tải, phòng ban, thẻ tag, chủ đề AI.
  - Lọc theo định dạng (`.pdf`, `.png`, `.mp4`, `.xlsx`, ...), kích thước (`< 1 MB`, `1–50 MB`, `> 50 MB`), thời gian tải lên (`24h`, `7 ngày`, `30 ngày`), yêu thích và chủ đề AI.

### 3.2. Menu Quản trị viên (Admin Console)
- **Đăng nhập Admin riêng biệt:** Xác thực bằng cả **Tài khoản** và **Mật khẩu Admin** (`AdminLoginModal` / `LoginPage`), bảo vệ toàn bộ `/api/admin/*` bằng JWT HS256 & RBAC middleware (`requireAdmin`).
- **6 phân hệ quản trị (`AdminPanel`):**
  1. **Tổng quan & Server:** Theo dõi CPU, RAM, dung lượng lưu trữ, lưu lượng mạng I/O và số phiên WebSocket real-time (`/ws`); thống kê theo phòng ban & chủ đề AI.
  2. **Quản lý Người dùng & Quota:** Tạo/sửa/xóa tài khoản, phân quyền (`admin` / `staff`), khóa/mở khóa tài khoản, đặt lại mật khẩu và cấp hạn mức lưu trữ (Quota GB).
  3. **Quản lý & Thu hồi Link chia sẻ:** Giám sát tất cả link chia sẻ, số lượt tải, thời hạn và **Thu hồi link vi phạm** ngay lập tức.
  4. **Kiểm soát Băng thông & Bảo mật:** Cấu hình giới hạn tốc độ tải xuống/tải lên (`KB/s` qua Transform Stream), Rate Limit API (`req/phút/IP`), Quota mặc định và cấu hình AI.
  5. **Nhật ký Hệ thống (Audit Logs):** Ghi nhận `LOGIN`, `LOGIN_FAILED`, `UPLOAD`, `DOWNLOAD`, `SHARE_CREATE`, `SHARE_REVOKE`, `AI_CLASSIFY`, `FILE_DELETE`... cập nhật real-time qua WebSocket, có tìm kiếm, lọc và xuất JSON.
  6. **AI Phân loại File:** Quét & phân loại hàng loạt toàn bộ kho tệp, tùy chọn tự sắp xếp phòng ban theo đề xuất AI.

### 3.3. Trợ lý AI Tự động Phân loại File (`server/services/aiClassifier.js`)
- Tự động đọc tên tệp, phần mở rộng, MIME type và trích xuất nội dung văn bản/PDF để phân loại:
  - **Chủ đề AI:** Tài chính & Kế toán, Kỹ thuật & Mã nguồn, Marketing & Thiết kế, Nhân sự & Hành chính, Pháp lý & Quy chế Công ty, Học thuật & Tài liệu Đào tạo, Hình ảnh & Đồ họa, Đa phương tiện, Lưu trữ & Sao lưu.
  - **Mức độ bảo mật:** `Công khai`, `Nội bộ`, `Bảo mật`, `Tuyệt mật`.
  - **Đầu ra thông minh:** Độ tin cậy (`%`), thẻ từ khóa (`tags`), phòng ban đề xuất (`suggestedDepartment`) và tóm tắt nội dung tiếng Việt (`summary`).
- Hoạt động mặc định với **UniFiles AI Semantic Engine v2** (offline/local) và hỗ trợ nâng cấp qua **Google Gemini API** (`gemini-2.0-flash`) khi cấu hình `GEMINI_API_KEY`.

---

## 4. Cấu trúc dự án

```text
UniFiles_Loader/
├── client/                         # Frontend (React 19 + Vite 8 + Ant Design 6)
│   ├── public/                     # logo.svg, favicon.svg
│   ├── src/
│   │   ├── components/
│   │   │   ├── AdminLoginModal.jsx # Đăng nhập Menu Admin (tài khoản + mật khẩu)
│   │   │   ├── AdminPanel.jsx      # 6 tab quản trị hệ thống & AI
│   │   │   ├── DeleteConfirmModal.jsx
│   │   │   ├── DropzoneArea.jsx    # Kéo thả file tải lên
│   │   │   ├── FileCard.jsx        # Hiển thị dạng lưới (Grid view)
│   │   │   ├── FileTable.jsx       # Hiển thị dạng bảng (Table view)
│   │   │   ├── FloatingUploadPanel.jsx # Tiến trình chunk, Speed, ETA, Pause/Resume
│   │   │   ├── Header.jsx          # Thanh tìm kiếm, bộ lọc nâng cao, Live WS badge
│   │   │   ├── LoginPage.jsx       # Trang đăng nhập hệ thống
│   │   │   ├── MoveFileModal.jsx   # Di chuyển file vào thư mục / phòng ban
│   │   │   ├── PreviewModal.jsx    # Xem trước Ảnh, PDF, Video/Audio, Code/Text
│   │   │   ├── QuickPeekDrawer.jsx # Thanh xem nhanh + thông tin AI & SHA-256
│   │   │   ├── RenameModal.jsx
│   │   │   ├── ShareAccessPage.jsx # Trang mở link chia sẻ bảo mật (?share=token)
│   │   │   ├── ShareModal.jsx      # Tạo link mật khẩu, thời hạn, giới hạn tải & QR
│   │   │   ├── Sidebar.jsx         # Menu Admin, Không gian, Chủ đề AI, Định dạng, Quota
│   │   │   ├── UploadModal.jsx     # Chọn thư mục đích & bật AI tự phân loại
│   │   │   └── UserLoginModal.jsx  # Chuyển nhanh tài khoản
│   │   ├── utils/
│   │   │   ├── fileHelpers.jsx
│   │   │   └── uploadManager.js    # Chunked/Resumable Upload + Web Crypto SHA-256
│   │   └── App.jsx
│   ├── index.html
│   ├── package.json
│   ├── README.md
│   └── vite.config.js              # Proxy /api -> :5000 và /ws -> ws://localhost:5000
├── server/                         # Backend (Express + WebSocket ws)
│   ├── services/
│   │   ├── aiClassifier.js         # AI phân loại nội dung & ngữ nghĩa
│   │   ├── realtime.js             # WebSocket server (/ws) & thống kê CPU/RAM/I/O
│   │   ├── security.js             # JWT HS256, scrypt, Signed URL, SHA-256, Throttle
│   │   └── storage.js              # Đọc/ghi JSON store (files, users, folders, shares, logs, settings)
│   ├── data/                       # Dữ liệu JSON local
│   ├── uploads/                    # Tệp lưu trữ & chunks/ tạm
│   ├── index.js
│   └── package.json
├── Yêu cầu/
│   └── Đề Cương Đồ Án Cơ Sở 4 .docx
├── supabase_schema.sql             # SQL Schema cho Supabase PostgreSQL
├── package.json                    # Scripts root: dev, server, client
└── README.md
```

---

## 5. Danh sách API chính

- **Xác thực:** `GET /api/auth/users`, `POST /api/auth/login`, `POST /api/auth/verify-password`, `GET /api/supabase/status`
- **Cây thư mục:** `GET /api/folders`, `POST /api/folders`, `PATCH /api/folders/:id`, `DELETE /api/folders/:id`
- **Tệp tin & Upload:** `GET /api/stats`, `GET /api/files`, `POST /api/upload`, `POST /api/upload/init`, `GET /api/upload/status/:uploadId`, `POST /api/upload/chunk`, `POST /api/upload/complete`, `GET /api/files/:id/download`, `GET /api/files/:id/preview`, `PATCH /api/files/:id`, `DELETE /api/files/:id`, `POST /api/files/:id/ai-classify`
- **Chia sẻ bảo mật:** `POST /api/shares`, `GET /api/shares/file/:fileId`, `DELETE /api/shares/:id`, `GET /api/share/:token`, `POST /api/share/:token/verify`, `GET /api/share/:token/download`, `GET /api/share/:token/preview`
- **Quản trị Admin (yêu cầu JWT Admin):** `GET /api/admin/overview`, `GET/POST/PATCH/DELETE /api/admin/users`, `GET /api/admin/shares`, `POST /api/admin/shares/:id/revoke`, `GET /api/admin/logs`, `GET/PATCH /api/admin/settings`, `POST /api/admin/ai/classify-all`
- **WebSocket Real-time:** `ws://localhost:5000/ws` (các sự kiện `SYSTEM_METRICS`, `UPLOAD_PROGRESS`, `FILE_UPLOADED`, `FILE_UPDATED`, `FILE_DELETED`, `FOLDER_CHANGED`, `AI_CLASSIFIED`, `AUDIT_LOG`, `SHARE_CREATED`).

---

## 6. Hướng dẫn cài đặt & Chạy dự án

### Yêu cầu môi trường
- **Node.js** `>= 18.x` (đã kiểm thử với Node.js `v26.13.1`, npm `11.20.0`)

### Cài đặt dependencies
```bash
npm install --prefix server
npm install --prefix client
```
*(Lưu ý trên Windows PowerShell: nếu `npm.ps1` bị chặn bởi Execution Policy, sử dụng `npm.cmd` thay cho `npm`.)*

### Cấu hình `.env` (tùy chọn)
File `server/.env`:
```env
PORT=5000
SUPABASE_URL=https://ewikwopppdxsfzqtfhfr.supabase.co
SUPABASE_KEY=your_supabase_key
JWT_SECRET=your_jwt_secret
SHARE_SECRET=your_share_secret
GEMINI_API_KEY=
```

### Khởi chạy
```bash
# Chạy đồng thời Backend (port 5000) và Frontend (port 3000)
npm run dev
```
Sau khi khởi chạy, truy cập ứng dụng tại **http://localhost:3000/**.

---

## 7. Tài khoản mặc định

| Vai trò | Tài khoản / Email | Mật khẩu | Phòng ban |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` hoặc `admin@unifiles.corp` | `admin` hoặc `admin123` | Ban Giám Đốc |
| **Nhân viên** | `tech@unifiles.corp` | `tech123` hoặc `123456` | Kỹ Thuật |
| **Nhân viên** | `ketoan@unifiles.corp` | `ketoan123` hoặc `123456` | Kế Toán |
| **Nhân viên** | `marketing@unifiles.corp` | `marketing123` hoặc `123456` | Marketing |
| **Nhân viên** | `hr@unifiles.corp` | `hr123` hoặc `123456` | Nhân Sự |

---

## 8. Kiểm tra chất lượng mã nguồn

```bash
node --check server/index.js
npm --prefix client run lint
npm --prefix client run build
```
