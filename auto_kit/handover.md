# @bangiao — ĐÓNG GÓI BÀN GIAO SẠCH CHO KHÁCH HÀNG (CHỐNG LỘ THÔNG TIN NỘI BỘ)

Khi bàn giao source code cho khách (qua file ZIP hoặc đẩy lên GitHub của khách) **tuyệt đối không để lọt**: bộ Kit AI nội bộ, thông tin tài khoản Cloud cá nhân, đường dẫn ổ cứng các dự án khác, lịch sử `.git` lúc dev, và lời xưng hô "mày/tao".

## QUY TRÌNH 4 BƯỚC (AI làm, Founder chỉ duyệt kết quả)

### Bước 1 — Soát code: cấu hình chỉ đọc từ biến môi trường
- Mọi cấu hình Firebase / API trong `src/`, `functions/`, `api/` phải đọc qua `import.meta.env.*` (front-end) hoặc `context.env.*` (Cloudflare Functions). **Xóa mọi hardcode dự phòng của Founder** (apiKey, `*.firebaseapp.com`, `*.firebasestorage.app`, projectId của Founder viết cứng).
- Không còn chuỗi `D:\APP PROJECT`, tên Kit, tên dự án khác, email cá nhân, comment kiểu "mày/tao" trong code và `.md`.
- `.env.example` chỉ có tên biến, giá trị để trống.
- Đây là việc sửa code thật → làm theo luật Lõi (backup, build xanh, `auto_log`) trong DỰ ÁN GỐC, không sửa trên bản xuất.

### Bước 2 — Viết `README.md` sạch, chuyên nghiệp cho đội IT của khách
Tiếng Việt (hoặc song ngữ Việt–Anh), giọng văn trang trọng ("bạn", không "mày/tao"), gồm:
1. Giới thiệu ngắn: phần mềm làm gì, công nghệ (Vite, React/JS thuần, Firebase, Cloudflare/Vercel).
2. Cài đặt: `npm install` → copy `.env.example` thành `.env.local` và điền từng biến (liệt kê biến + lấy ở đâu trong Firebase Console).
3. Chạy thử: `npm run dev`; build: `npm run build`.
4. Firebase: dán nội dung `firestore.rules` vào Console → Rules → Publish; tạo tài khoản admin đầu tiên (nếu có).
5. Triển khai: Vercel hoặc Cloudflare Pages (build command, output directory, biến môi trường cần nhập).
6. Cấu trúc thư mục chính (3–6 dòng) và liên hệ hỗ trợ.

### Bước 3 — Chạy xuất sạch + quét rò rỉ
- Chạy thử trước: `./scripts/manual_ban_giao.ps1 -DryRun` (chỉ quét, không nén).
- Xử lý SẠCH 100% cảnh báo đỏ (nhóm 1 khóa/bí mật · 2 dấu vết nội bộ · 3 hardcode Firebase · 4 xưng hô thân mật) ở dự án gốc, chạy lại cho tới khi báo ✅.
- Chạy thật: `./scripts/manual_ban_giao.ps1` → tạo `_HANDOVER_EXPORT/<TenDuAn>_HANDOVER_<ddMMyyyy>.zip`.
- Script tự LOẠI: `.cursorrules`, `.cursor/`, `GEMINI.md`, `AGENTS.md`, `.agents/`, `auto_kit/`, `auto_memory/`, `STATE.md`, `SPEC.md`, `ONGOING.md`, `BAT_DAU_O_DAY.md`, `LENH_AT.md`, `scripts/auto_*`, `scripts/manual_*`, `.env*` (trừ `.env.example`), `firebase.config.local.json`, `.vercel/`, `.firebaserc`, `_BACKUPS_LOCAL/`, `_DRAFT/`, `.git/`, `node_modules/`, `dist/`.
- Lưu ý: `wrangler.toml` và `.github/` KHÔNG được xuất mặc định (có thể chứa account/ID cá nhân). Khách cần thì tạo mới theo README.

### Bước 4 — Giao cho khách
- **Qua ZIP:** gửi file ZIP vừa tạo.
- **Qua GitHub của khách:** tạo repo sạch từ thư mục `_HANDOVER_EXPORT/<...>/` với **đúng 1 commit gốc "Initial production handover"**; **TUYỆT ĐỐI KHÔNG** đẩy thư mục `.git` cũ của dự án dev sang repo của khách. Trước khi push, chạy `@cloud` để chắc đang đúng nick GitHub (không dùng nick cá nhân của Founder nếu khách yêu cầu nick riêng).
- Sau khi giao: Founder tự rà lại 1 lần danh sách file trong ZIP (mở bằng Explorer) trước khi gửi.

## LUẬT CHO AI
- Không bao giờ tự gửi/push bản bàn giao: chỉ chuẩn bị file ZIP/thư mục rồi chờ Founder gõ "ĐỒNG Ý".
- Có cảnh báo từ Leak Scanner thì KHÔNG nén ZIP, không "bỏ qua cho nhanh".
- Báo cáo cuối theo chuẩn Mục 0 (kèm nhãn trung thực).
