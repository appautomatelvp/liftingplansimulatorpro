# BỘ HỒ SƠ NGỮ CẢNH DỰ ÁN SAFELIFT3D — DÀNH CHO GEMINI, CLAUDE & CURSOR NGOÀI (`auto_memory/GEMINI_CLAUDE_*.md`)

> **Mục đích:** Gom tập trung toàn bộ hồ sơ sạch cho AI chat bên ngoài (Gemini, Claude, Cursor...) ngay trong `auto_memory/` với **tiền tố thống nhất `GEMINI_CLAUDE_`** (không tạo thư mục rời bên ngoài). Toàn bộ nhóm file `GEMINI_CLAUDE_*.md` đã được **lọc sạch thông tin thừa nội bộ, che sạch email/tài khoản Cloud cá nhân** và tự động đồng bộ sau mỗi mốc làm việc qua `scripts/sync_claude_gemini_pack.ps1` (và `scripts/auto_log.ps1`).

---

## 1. Cách sử dụng cho Founder (Kéo thả từ `auto_memory/`)

- **Gói chuẩn hàng ngày (khuyên dùng — chọn đúng 5 file đầu tiên có tiền tố `GEMINI_CLAUDE_00` → `GEMINI_CLAUDE_04`):**
  Đủ cho 95% nhu cầu: phản biện kiến trúc, kiểm toán vật lý 3D, xem báo cáo chẩn đoán mới nhất, soi lỗi QA/E2E, viết Master Prompt nâng cấp.
- **Khi cần hỏi sâu từng mã Container / Xe Đầu Kéo / Rơ-moóc / Tem IMDG cụ thể:**
  Upload thêm file **`GEMINI_CLAUDE_05_FULL_3D_ASSET_CATALOG_REFERENCE.md`** (~90 KB).
- **Cập nhật lại toàn bộ số liệu sống thủ công bất kỳ lúc nào (1 giây):**
  ```powershell
  ./scripts/sync_claude_gemini_pack.ps1
  ```

---

## 2. Bản đồ 6 file `GEMINI_CLAUDE_*.md` trong `auto_memory/`

| File trong `auto_memory/` | Vai trò | Khi nào đọc |
| :--- | :--- | :--- |
| `GEMINI_CLAUDE_00_README.md` | Hướng dẫn nạp ngữ cảnh & luật ứng xử cho AI ngoài | Luôn đọc đầu tiên |
| `GEMINI_CLAUDE_01_PROJECT_OVERVIEW_AND_RULES.md` | Tổng quan sản phẩm, tech stack, hợp đồng dữ liệu Firestore, ma trận khóa `[LOCK-01..06]`, luật pháp lý/IP 3.0 & UI/UX | Đọc để hiểu ranh giới bất khả xâm phạm |
| `GEMINI_CLAUDE_02_PHYSICS_INVARIANTS_AND_3D_SPECS.md` | Định luật vật lý SI bất biến, ma sát, `D/d`, độ cứng vật liệu, kiến trúc 3D Fleet/STS/ISO/v8.0 | Đọc khi thiết kế hoặc kiểm toán vật lý & 3D |
| `GEMINI_CLAUDE_03_CODEBASE_ARCHITECTURE_MAP.md` | Bản đồ kiến trúc mã nguồn **đo sống 100%** (đường dẫn, số dòng thật, `@purpose`, nhãn `[LOCKED]` / `[NEAR-CAP >=235L]` / `[LEGACY >300L]`) | Đọc trước khi gọi tên file hoặc viết Master Prompt |
| `GEMINI_CLAUDE_04_CURRENT_STATUS_AND_AUDIT_RESULTS.md` | Trạng thái phiên bản mới nhất, kết quả test thật (`auto_verify`, `test:aaa`, Chaos Fuzzer) & **báo cáo chẩn đoán/baseline v8.1 mới nhất** | Đọc để biết việc gì đã xong, việc gì còn cần xử lý |
| `GEMINI_CLAUDE_05_FULL_3D_ASSET_CATALOG_REFERENCE.md` | Danh mục đầy đủ 35 mã ISO, 46 `.glb`, 18 Đầu kéo, 32 Moóc, 6 dòng STS & 70 Tem hàng hải | Nạp bổ sung khi tra cứu chi tiết asset |

---

## 3. Chỉ thị bắt buộc cho Gemini / Claude / Cursor khi đọc bộ file này

1. **Không bịa tên file / hàm / API:** Mọi file hoặc module được nhắc đến phải tồn tại đúng đường dẫn trong `GEMINI_CLAUDE_03_CODEBASE_ARCHITECTURE_MAP.md`. Nếu cần xem nội dung chi tiết bên trong 1 file cụ thể, hãy yêu cầu Founder dán đúng file đó thay vì đoán.
2. **Tôn trọng tuyệt đối ma trận khóa `[LOCK-01..06]`** trong `GEMINI_CLAUDE_01_PROJECT_OVERVIEW_AND_RULES.md`. Không đề xuất sửa các file `[LOCKED]` trừ khi nêu rõ lý do kỹ thuật không thể giải quyết ở tầng trên và chỉ rõ diff tối thiểu xin mở khóa có kiểm soát.
3. **Tôn trọng ngân sách dòng (`< 245–250` dòng/file):** Kiểm tra nhãn `[NEAR-CAP]` và `[LEGACY >300L]` trong `GEMINI_CLAUDE_03_CODEBASE_ARCHITECTURE_MAP.md` trước khi viết kế hoạch/prompt — file sát trần phải tách module mới rồi gắn hook delegate mỏng (`<= 6` dòng), tuyệt đối không nhồi thêm code vào file đã sát trần.
4. **Cấm lách luật kiểm thử (Anti-Cheat):** Không đề xuất nới lỏng ngưỡng Watchdog/Oracle (`12 mm`, `5% L0`, `0.45 m/frame`, `aspect >= 3.5`), không đề xuất bỏ Seed FAIL, không dùng `mesh.position.lerp` giả lập vật lý.
5. **0% thương hiệu hãng thứ 3 & 0% PII:** Giữ chuẩn pháp lý IP 3.0 (không dùng tên hãng cần cẩu/ngáng/hãng tàu bên thứ 3; dùng định vị *Reference Engineering Calculation + Disclaimer*).
6. **Phong cách trả lời:** Tiếng Việt ngắn gọn, trực diện, tư duy CTO / Principal 3D Physics Engineer, đi thẳng vào nguyên nhân gốc và giải pháp cụ thể.
