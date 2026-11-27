# UniFiles Loader — Frontend Client

> Giao diện Web thuộc **Đồ Án Cơ Sở IV: Xây dựng Hệ thống Lưu trữ và Chia sẻ Tệp tin Tập trung (UniFiles Loader)** — Khoa Khoa học Máy tính, **Trường Đại học Công nghệ Thông tin và Truyền thông Việt - Hàn (VKU)**.

- **Giảng viên hướng dẫn:** TS. Lê Thị Thu Nga
- **Sinh viên thực hiện:**
  - **Phan Minh Khải** (`24IT103` — Lớp `24GIT1` — `khaipm.24it@vku.udn.vn`)
  - **Nguyễn Thành Nhân** (`24IT186` — Lớp `24GIT1` — `nhannt.24it@vku.udn.vn`)

## Công nghệ & Thư viện (`package.json`)

- **React** `19.3.1` & **Vite** `8.3.5` (cổng dev `3000`, proxy `/api` và `/ws` về `http://localhost:5000`)
- **Ant Design** `6.6.8` & **@ant-design/icons** `6.3.4`
- **Axios** `1.21.0` (Chunked Upload, API & JWT Bearer Authentication)
- **qrcode.react** `4.2.0` (Tạo mã QR chia sẻ nội bộ & công khai)
- **@supabase/supabase-js** `2.118.0` & **dayjs** `1.11.23`
- **oxlint** `1.89.0` (Kiểm tra chất lượng mã nguồn)

## Các module giao diện chính (`src/`)

- `App.jsx`: Điều phối xác thực người dùng/Admin, kết nối WebSocket `/ws`, cây thư mục & Breadcrumb, tải lên theo chunk, lọc nâng cao.
- `utils/uploadManager.js`: Cắt tệp chunk 1 MB, tính **SHA-256** bằng Web Crypto API, theo dõi tốc độ (`KB/s`, `MB/s`), **ETA** và hỗ trợ **Pause / Resume**.
- `components/AdminLoginModal.jsx` & `components/AdminPanel.jsx`: Đăng nhập Admin bằng tài khoản & mật khẩu; bảng điều khiển gồm 6 tab (*Tổng quan & Server*, *Người dùng & Quota*, *Quản lý Chia sẻ*, *Băng thông & Bảo mật*, *Nhật ký Audit*, *AI Phân loại File*).
- `components/Sidebar.jsx` & `components/Header.jsx`: Menu Quản trị (Admin), không gian lưu trữ (Cá nhân / Phòng ban / Công ty), bộ lọc chủ đề AI, bộ lọc nâng cao (đuôi file, kích thước, thời gian) và trạng thái WebSocket Live.
- `components/ShareModal.jsx` & `components/ShareAccessPage.jsx`: Tạo link chia sẻ bảo mật (mật khẩu, thời hạn, giới hạn lượt tải, Signed URL, QR Code) và trang truy cập liên kết `/?share=<token>`.
- `components/PreviewModal.jsx` & `components/QuickPeekDrawer.jsx`: Xem trước Ảnh, PDF, Video/Audio streaming, Code/JSON/Text cùng thông tin phân loại AI và SHA-256.
- `components/UploadModal.jsx` & `components/FloatingUploadPanel.jsx`: Chọn thư mục đích, bật AI tự phân loại khi upload và theo dõi tiến trình real-time.
- `components/MoveFileModal.jsx`, `components/FileCard.jsx`, `components/FileTable.jsx`, `components/RenameModal.jsx`, `components/DeleteConfirmModal.jsx`: Thao tác quản lý tệp dạng lưới (Grid) và bảng (Table).

## Lệnh chạy & Kiểm tra

```bash
# Cài đặt dependencies
npm install

# Chạy dev server (http://localhost:3000)
npm run dev

# Kiểm tra lint & build production
npm run lint
npm run build
```

> Xem tài liệu đầy đủ của cả hệ thống (Backend, API, Tài khoản mặc định, Schema DB) tại [../README.md](../README.md).
