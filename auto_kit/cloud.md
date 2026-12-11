# @cloud — KIỂM TRA, GHIM MẶC ĐỊNH & LIÊN KẾT TÀI KHOẢN CLOUD (CHỐNG PUSH / DEPLOY NHẦM NICK)

Founder dùng chung một tài khoản GitHub / Cloudflare / Vercel / Firebase cho mỗi dự án ngay từ lần triển khai đầu, hoặc có thể dùng nhiều nick giữa các dự án khác nhau. Luật cứng ở Mục 7B của luật Lõi.

## NGUYÊN TẮC GHIM MẶC ĐỊNH (`Pinned Cloud Profile`)
- Một khi `STATE.md` Mục 1B đã ghi tài khoản GitHub / Cloudflare / Vercel / Firebase của dự án (từ lần triển khai đầu), hệ thống **mặc định ghim cố định** bộ tài khoản đó cho toàn bộ vòng đời dự án, **KHÔNG** tự ý đổi sang tài khoản khác trừ khi Founder nói rõ `"đổi sang tài khoản X"`.
- Trước mọi yêu cầu đẩy lên `main` hoặc triển khai mà còn thiếu thông tin hoặc chưa chắc ý định (chưa ghi Mục 1B, máy đang lệch nick, hoặc Founder chỉ ra lệnh ngắn `"đẩy lên main"`): chạy `./scripts/auto_cloud.ps1` và hỏi xác nhận rõ đúng 1 câu:
  > *"Dự án đang ghim GitHub `<user/repo>`, Cloudflare/Vercel `<project>`, nhánh `main`. Đúng mày muốn đẩy vào đây chứ?"*
  Chỉ tiến hành khi Founder xác nhận rõ (`"ĐỒNG Ý"`).

## THAO TÁC CHUẨN
1. **Luôn chạy trước:** `./scripts/auto_cloud.ps1 -For <các nền tảng founder vừa nói, VD github,vercel>` (chỉ đọc, không đổi gì). Nó in, với từng nền tảng: nick/project ĐÚNG ghi trong `STATE.md` mục 1B ↔ nick/project máy đang dùng ↔ trạng thái (✅ KHỚP / ⚠️ CHƯA GHI / ❌ LỆCH hoặc CHƯA NỐI).
2. **Nói rõ với Founder bằng tiếng thường** (3 ý): thư mục này đã nối nền tảng nào chưa · máy đang ở nick nào · có khớp tài khoản ghim của dự án không.
3. **Nếu ❌:** CẤM push/deploy. Nói 1 câu ("Máy đang ở nick A, tao mở trình duyệt để mày đăng nhập nick B nhé") rồi tự chạy:
   - `./scripts/auto_cloud.ps1 -Action connect -Target github|vercel|cloudflare|firebase`
   - Sai nick Vercel/Cloudflare muốn thoát hẳn nick cũ: thêm `-Logout`.
   - Firebase: nick đã có trong máy thì chuyển (`login:use`), chưa có thì `login:add` (thêm nick mà không mất nick cũ).
4. **Founder báo đã đăng nhập xong** → chạy lại `./scripts/auto_cloud.ps1` tới khi ✅ KHỚP → cập nhật `STATE.md` mục 1B (và `git config --local user.name/email` nếu GitHub) → xin xác nhận `"ĐỒNG Ý"` trước khi push/deploy.
5. **⚠️ CHƯA GHI:** hỏi Founder nick/project đúng của dự án (1 câu), ghi vào `STATE.md` mục 1B để ghim cố định cho các lần sau. Nếu `STATE.md` của dự án cũ CHƯA có mục `## 1B. HỒ SƠ TÀI KHOẢN TRIỂN KHAI`, tự chép bảng mẫu từ `templates/STATE.md` của Kit (4 dòng: GitHub / Vercel / Cloudflare / Firebase) chèn trước mục 2.

Chưa cài CLI nào đó: script chỉ báo "Chưa cài CLI" (không lỗi). Gợi ý cài: `npm i -g vercel wrangler firebase-tools`, GitHub CLI `winget install GitHub.cli`.
