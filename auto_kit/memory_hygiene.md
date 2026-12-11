# MEMORY HYGIENE — QUY TRÌNH VỆ SINH & NÉN AUTO MEMORY

**Khi nào chạy:** Khi Founder gõ **`Dọn dẹp Auto Memory`** (hoặc `@memory-hygiene`), hoặc khi `auto_check.ps1` cảnh báo `CONTEXT.md` / `HANDOFF.md` / `HISTORY.md` phình to.

**Mục tiêu:** Giữ thư mục `auto_memory/` luôn mỏng, sắc nét, không mâu thuẫn thông tin và tiết kiệm quota tối đa cho các phiên làm việc dài hạn.

---

## QUY TRÌNH 6 BƯỚC BẮT BUỘC
1. **Rà soát & Nén `auto_memory/CONTEXT.md` (chuẩn `<= 80 dòng & <= 12 KB`):**
   - Xóa các ghi chú lỗi thời, tính năng đã bỏ, hoặc thông tin mâu thuẫn với mã nguồn hiện tại.
   - Giữ lại đúng: Mục tiêu app, Tech stack thực tế, Cấu trúc tóm tắt, các Quyết định kiến trúc còn hiệu lực (kèm lý do), Quy ước riêng và Điều CẤM.
   - Đẩy các mốc lịch sử chi tiết sang `HISTORY.md`.
2. **Nén gọn `auto_memory/HISTORY.md` (giữ `<= 250 dòng`):**
   - Giữ nguyên chi tiết **15–20 mục mới nhất** ở đầu file.
   - Nếu phía dưới có quá nhiều mục cũ, gom gọn chúng thành **1 mục tóm tắt mốc lịch sử (Archive Summary)** 5–10 dòng ở cuối file — không xóa sạch mất dấu mốc quan trọng.
3. **Dọn `auto_memory/PLAN.md`:**
   - Nếu `Trạng thái: DONE` → đặt lại về `Trạng thái: NONE`, xóa chi tiết nháp cũ (chỉ giữ khung sạch).
   - Nếu đang `ACTIVE` → giữ nguyên, chỉ đánh dấu lại cho khớp thực tế.
4. **Làm mới `auto_memory/CANVAS_BRIDGE_BLUEPRINT.md`:**
   - Chạy `./scripts/auto_canvas_blueprint.ps1` để đồng bộ Tech & Libs Snapshot.
   - Kiểm tra 5 mục (Prompt Header, Tech/Libs, Design Tokens, Data Contracts, HTML Contract) đảm bảo gọn và khớp 100% app hiện tại.
5. **Làm mới `auto_memory/MAP.md` & `auto_memory/HANDOFF.md`:**
   - Chạy `./scripts/auto_map.ps1` và `./scripts/auto_handoff.ps1` (giữ `HANDOFF.md <= 45 dòng & <= 6 KB`).
   - Kiểm tra `brain_outbox.md` & `kit_proposals.md`: nếu có nội dung còn đọng thì nhắc chạy `./scripts/auto_sync_brain.ps1` hoặc commit.
6. **Kiểm chứng & Báo cáo:**
   - Chạy `./scripts/auto_check.ps1` đảm bảo **0 lỗi nặng, 0 cảnh báo ngân sách bộ nhớ**.
   - Báo gọn: dung lượng/số dòng trước và sau khi nén của các file chính.
   - *(Nếu Founder yêu cầu **`Dọn dẹp Bộ Não`** cho kho `D:\SecondBrain` → làm theo Mục 3 của `auto_kit/SECOND_BRAIN_RULE.md`, dừng cho xem `git diff` rồi commit qua `scripts/manual_sync_brain_git.ps1`.)*
