# @cloud — KIỂM TRA & LIÊN KẾT TÀI KHOẢN CLOUD (CHỐNG PUSH / DEPLOY NHẦM NICK)

Founder dùng nhiều nick GitHub / Vercel / Cloudflare / Firebase cho nhiều dự án. Luật cứng ở Mục 7B của luật Lõi. Tóm tắt thao tác:

1. **Luôn chạy trước:** `./scripts/auto_cloud.ps1 -For <các nền tảng founder vừa nói, VD github,vercel>` (chỉ đọc, không đổi gì). Nó in, với từng nền tảng: nick/project ĐÚNG ghi trong `STATE.md` mục 1B ↔ nick/project máy đang dùng ↔ trạng thái (✅ KHỚP / ⚠️ CHƯA GHI / ❌ LỆCH hoặc CHƯA NỐI).
2. **Nói rõ với Founder bằng tiếng thường** (3 ý): thư mục này đã nối nền tảng nào chưa · máy đang ở nick nào · có đúng nick Founder vừa gọi tên không.
3. **Nếu ❌:** CẤM push/deploy. Nói 1 câu ("Máy đang ở nick A, tao mở trình duyệt để mày đăng nhập nick B nhé") rồi tự chạy:
   - `./scripts/auto_cloud.ps1 -Action connect -Target github|vercel|cloudflare|firebase`
   - Sai nick Vercel/Cloudflare muốn thoát hẳn nick cũ: thêm `-Logout`.
   - Firebase: nick đã có trong máy thì chuyển (`login:use`), chưa có thì `login:add` (thêm nick mà không mất nick cũ).
4. **Founder báo đã đăng nhập xong** → chạy lại `./scripts/auto_cloud.ps1` tới khi ✅ KHỚP → cập nhật `STATE.md` mục 1B (và `git config --local user.name/email` nếu GitHub) → mới xin "ĐỒNG Ý" để push/deploy.
5. **⚠️ CHƯA GHI:** hỏi Founder nick/project đúng của dự án (1 câu), ghi vào `STATE.md` mục 1B. Nếu `STATE.md` của dự án cũ CHƯA có mục `## 1B. HỒ SƠ TÀI KHOẢN TRIỂN KHAI`, tự chép bảng mẫu từ `templates/STATE.md` của Kit (4 dòng: GitHub / Vercel / Cloudflare / Firebase) chèn trước mục 2.

Chưa cài CLI nào đó: script chỉ báo "Chưa cài CLI" (không lỗi). Gợi ý cài: `npm i -g vercel wrangler firebase-tools`, GitHub CLI `winget install GitHub.cli`.
