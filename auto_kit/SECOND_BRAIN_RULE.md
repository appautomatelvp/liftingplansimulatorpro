# SECOND BRAIN RULE — LUẬT ĐỌC & GHI BỘ NÃO THỨ HAI TIẾT KIỆM QUOTA

**Kho trung tâm:** Được gắn vào thư mục ảo `_second_brain/` tại gốc dự án (Directory Junction trên Windows / Symlink trên Mac & Linux, luôn nằm trong `.gitignore`). Tương thích hoàn toàn với **Obsidian**.

---

## 1. QUY TẮC ĐỌC (QUOTA-SAFE — BẮT BUỘC)
1. **TUYỆT ĐỐI KHÔNG quét toàn bộ thư mục `_second_brain/`.**
2. Chỉ kích hoạt đọc khi:
   - Bắt đầu dự án mới hoặc dựng giao diện/tính năng mới → được phép đọc `_second_brain/00_MY_PROFILE.md` để khớp 100% gu thiết kế, cách giao tiếp và nguyên tắc của Founder;
   - Bắt đầu tính năng mới có liên quan đến giải pháp/module đã từng làm ở dự án cũ, HOẶC
   - Gặp lỗi khó/bất thường cần tra cứu kinh nghiệm xử lý trước đây.
3. **Trình tự đọc đúng 2 bước:**
   - **Bước 1:** Chỉ đọc duy nhất `_second_brain/00_BRAIN_INDEX.md`.
   - **Bước 2:** Chỉ mở thêm **tối đa 1–2 file** thực sự khớp bài toán trong `_second_brain/01_PLAYBOOKS/` hoặc `_second_brain/02_PROJECTS/`.

---

## 2. QUY TẮC GHI (CHỐNG RÁC — CHỈ CHẮT LỌC TINH TÚY)
1. **KHÔNG ghi** nhật ký làm việc lặt vặt, lịch sử chat, đoạn code thô dài dòng hay thông tin mật/tài khoản cá nhân.
2. **CHỈ ghi** vào `auto_memory/brain_outbox.md` khi vừa giải quyết xong vấn đề có giá trị tái sử dụng cho các dự án khác:
   - Nguyên nhân gốc của một bug khó và cách sửa dứt điểm;
   - Mẫu kiến trúc/tối ưu hiệu năng/cấu hình Cloud hiệu quả;
   - Module hay có thể mang sang dùng lại ở dự án sau.
3. **Định dạng bắt buộc (3–7 gạch đầu dòng, chuẩn Obsidian):**
   - Chọn đúng thẻ đích ở đầu `auto_memory/brain_outbox.md`:
     - `<!-- TARGET: playbook:bugs-lessons -->` (hoặc `playbook:architecture`, `playbook:3d-canvas`, `playbook:deploy-cloud`, `playbook:ui-ux`)
     - `<!-- TARGET: project -->` (cập nhật hồ sơ dự án này trong `02_PROJECTS/`)
   - Nội dung gói gọn 3–7 gạch đầu dòng, gắn liên kết wikilink `[[Chủ_Đề]]` và `[[Tên_Dự_Án]]` (chủ đề wikilink chỉ được dùng đúng tên file Playbook đang có: `architecture`, `3d-canvas`, `deploy-cloud`, `bugs-lessons`, `ui-ux`, hoặc tên dự án; thẻ chủ đề dạng `#ten-the` thì không bị ràng buộc):
     ```markdown
     - **Vấn đề:** ... [[bugs-lessons]] [[Ten_Du_An]]
     - **Nguyên nhân gốc:** ...
     - **Cách xử lý chuẩn:** ...
     - **Lưu ý tái sử dụng:** ...
     ```
4. Khi `git commit` chạy thành công, hook `post-commit` (`scripts/auto_sync_brain.ps1/.sh`) tự động chuyển nội dung từ `brain_outbox.md` sang Kho Trung Tâm, cập nhật `00_BRAIN_INDEX.md` và dọn sạch outbox.

---

## 3. VỆ SINH ĐỊNH KỲ BỘ NÃO THỨ HAI (`Dọn dẹp Bộ Não` — BRAIN HYGIENE)
- Khi Founder gõ **`Dọn dẹp Bộ Não`** (hoặc mở trực tiếp thư mục `SecondBrain` trên Antigravity):
  1. Rà soát các file trong `01_PLAYBOOKS/`: gộp các gạch đầu dòng trùng lặp, xóa kinh nghiệm đã lỗi thời.
  2. Nối chéo wikilink `[[...]]` giữa các dự án liên quan trong `02_PROJECTS/` và `01_PLAYBOOKS/`.
  3. Làm gọn lại `00_BRAIN_INDEX.md` (giữ mục `0. [[00_MY_PROFILE]]` ở trên cùng).
  4. **DỪNG LẠI** để Founder xem `git diff` rồi chủ động sao lưu lên GitHub Private Repo qua `./scripts/manual_sync_brain_git.ps1` (hoặc nút **"Sao lưu Bộ Não (Git)"** trong phần mềm `.bat`).
