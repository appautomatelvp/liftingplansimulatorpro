# @debug — SỬA LỖI (CHỐNG VÁ ĐÈ — DỪNG SAU 2 LẦN V8.2)

1. Đọc `auto_memory/HANDOFF.md` (nếu có) + `auto_memory/CONTEXT.md` + **10 mục HISTORY mới nhất** + `MAP.md` để tìm đúng file. Nếu lỗi lạ từng gặp ở dự án khác → mở `_second_brain/00_BRAIN_INDEX.md` (chỉ đọc thêm tối đa 1–2 file playbook khớp lỗi).
2. Tái hiện/đọc đúng thông báo lỗi (Console F12, terminal, test fail). Ghi 1 dòng: `"nguyên nhân nghi ngờ"`.
3. Sửa TỐI THIỂU đúng nguyên nhân gốc. Không viết lại cả file, không sửa file `[LOCKED]`, không tạo `patch*.js`. **Anti-Cheat:** CẤM nới lỏng sai số test, `.skip` test, mock giả kết quả hay dùng `catch {}` rỗng.
4. Chạy lại bằng `./scripts/auto_verify.ps1` (thêm `-WithE2E` nếu sửa UI), ghi `./scripts/auto_log.ps1 -Type fix` kèm NGUYÊN NHÂN. Nếu là lỗi khó có giá trị tái sử dụng → chắt lọc 3–7 dòng vào `auto_memory/brain_outbox.md` (`<!-- TARGET: playbook:bugs-lessons -->`).
5. **Chống vá đè lỗi phức tạp (`Anti-Error-Compounding`):** Nếu **cùng 1 lỗi phức tạp** đã thử sửa **2 lần** vẫn chưa dứt điểm → **DỪNG sửa code trực tiếp**; viết phân tích nguyên nhân gốc + 2 phương án xử lý vào `auto_memory/PLAN.md` (hoặc đề xuất quay về mốc Git checkpoint trước đó để làm lại sạch sẽ), cập nhật `./scripts/auto_handoff.ps1`.
6. Lỗi liên quan dữ liệu → đọc thêm `auto_kit/data.md`; lỗi tính sai → `auto_kit/test.md`.
