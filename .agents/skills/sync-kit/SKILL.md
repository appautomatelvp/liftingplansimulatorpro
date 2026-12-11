---
name: sync-kit
description: Quy trình 2 chiều gửi đề xuất cải tiến ngược về AI Starter Kit Pro (qua kit_proposals.md / 03_KIT_PROPOSALS/ hoặc _KIT_INBOX_DIFF/). Dùng khi founder gõ @sync-kit, "ghi đề xuất về Kit" hoặc "đồng bộ về Kit".
---
Founder gọi vòng lặp tiến hóa 2 chiều của AI Starter Kit Pro. Đọc `auto_kit/KIT_EVOLUTION_LOOP.md`:
- Nếu đang ở **dự án lẻ**: phân tách rõ cải tiến riêng (`.agents/rules/`) vs cải tiến dùng chung → ghi đề xuất sạch (0 tên dự án/email) vào `auto_memory/kit_proposals.md` (commit sẽ tự đẩy sang `_second_brain/03_KIT_PROPOSALS/`), hoặc chạy `./scripts/auto_export_kit_sync.ps1` khi cần đóng gói thủ công.
- Nếu đang ở **kho AI START KIT PRO**: đọc `_second_brain/03_KIT_PROPOSALS/` và `_KIT_INBOX_DIFF/` → báo Founder lọc gộp cái hay vào Kit rồi chạy `./scripts/manual_test_kit.ps1`.
