# @bangiao — CHẾ ĐỘ CLEAR: ĐÓNG GÓI BÀN GIAO DOANH NGHIỆP CHUẨN QUỐC TẾ (`@bangiao` / `chế độ clear`)

Khi bàn giao dự án thi công cho doanh nghiệp/khách hàng (qua file ZIP hoặc đẩy lên GitHub riêng của khách), **tuyệt đối chỉ giao sản phẩm hoàn thiện**, xóa sạch 100% cỗ máy phát triển nội bộ: bộ Kit AI, lịch sử dev (`.git`, `HISTORY.md`, `HANDOFF.md`, `PLAN.md`), thông tin tài khoản Cloud/email cá nhân, đường dẫn máy cá nhân, file build/log cũ và lời xưng hô `"mày/tao"`.

## QUY TRÌNH 4 BƯỚC (AI thực hiện, Founder duyệt kết quả)

### Bước 1 — Soát code: cấu hình chỉ đọc từ biến môi trường
- Mọi cấu hình Firebase / API trong `src/`, `functions/`, `api/` phải đọc qua `import.meta.env.*` (front-end) hoặc `context.env.*` (Cloudflare Functions). **Xóa mọi hardcode dự phòng của Founder** (apiKey, `*.firebaseapp.com`, `*.firebasestorage.app`, projectId viết cứng).
- Không còn chuỗi `D:\APP PROJECT`, tên Kit, tên dự án khác, email/tài khoản cá nhân, comment kiểu `"mày/tao"` trong code và `.md`.
- `.env.example` chỉ có tên biến, giá trị để trống.
- Đây là việc sửa code thật → làm theo luật Lõi (backup, chạy `auto_verify.ps1`, `auto_log.ps1`) trong DỰ ÁN GỐC, không sửa trên bản xuất.

### Bước 2 — Viết `README.md` sạch, chuẩn doanh nghiệp quốc tế
Tiếng Việt hoặc song ngữ Anh–Việt, văn phong trang trọng (`"bạn"` / `"quý đối tác"`, không `"mày/tao"`), gồm:
1. Giới thiệu sản phẩm & kiến trúc công nghệ (`Vite`, framework, `Firebase` / `Cloudflare` / `Vercel`).
2. Cài đặt: `npm install` → copy `.env.example` thành `.env.local` và điền từng biến môi trường.
3. Chạy & kiểm thử: `npm run dev`, `npm test`, `npm run build`.
4. Firebase: dán `firestore.rules` vào Console → Rules → Publish; tạo tài khoản quản trị đầu tiên (nếu có).
5. Triển khai: Vercel hoặc Cloudflare Pages (build command, output directory, biến môi trường).
6. Cấu trúc thư mục sản phẩm (3–6 dòng) và kênh hỗ trợ chính thức của khách hàng.

### Bước 3 — Chạy Chế độ CLEAR + quét rò rỉ 5 nhóm (Leak Scanner)
- Chạy thử trước: `./scripts/manual_ban_giao.ps1 -DryRun` (chỉ xuất tạm + quét, không nén ZIP).
- Xử lý SẠCH 100% cảnh báo đỏ ở **5 nhóm quét**:
  1. Khóa / bí mật (`AIzaSy...`, `sk-...`, Private Key, webhook secret)
  2. Dấu vết nội bộ (`AI Starter Kit`, `Antigravity`, `auto_*`, `HANDOFF.md`, đường dẫn nội bộ)
  3. Hardcode Firebase ngoài biến môi trường
  4. Xưng hô thân mật (`mày/tao`) trong tài liệu & comment
  5. Email / tài khoản cá nhân trích từ `STATE.md` Mục 1B & `git config user.email`
- Chạy thật: `./scripts/manual_ban_giao.ps1` → tạo `_HANDOVER_EXPORT/<TenDuAn>_HANDOVER_<ddMMyyyy>.zip` (tự động bao gồm các thư mục sản phẩm đa trang có `index.html`, loại sạch 100% `.cursor/`, `.agents/`, `auto_kit/`, `auto_memory/`, `STATE.md`, `HANDOFF.md`, `.git/`, `scripts/auto_*`, `scripts/manual_*`, `.env*` trừ `.env.example`, `wrangler.toml`, `.github/`).

### Bước 4 — Bàn giao cho doanh nghiệp
- **Qua ZIP:** gửi file ZIP vừa tạo (Founder kiểm tra nhanh danh sách file trong Explorer trước khi gửi).
- **Qua GitHub của khách:** từ thư mục sạch `_HANDOVER_EXPORT/<...>/`, khởi tạo đúng **1 commit gốc sạch** (`git init -b main ; git add -A ; git commit -m "Initial production release"`); **TUYỆT ĐỐI KHÔNG** đẩy lịch sử `.git` cũ lúc dev sang repo của doanh nghiệp. Trước khi push, chạy `@cloud` để chắc đúng tài khoản đích.

## LUẬT CHO AI
- Không bao giờ tự gửi/push bản bàn giao: chỉ chuẩn bị bản xuất sạch rồi chờ Founder gõ `"ĐỒNG Ý"`.
- Có cảnh báo từ Leak Scanner 5 nhóm thì KHÔNG nén ZIP, không `"bỏ qua cho nhanh"`.
- Báo cáo cuối theo chuẩn Mục 0 (kèm nhãn trung thực).
