# KIT EVOLUTION LOOP — VÒNG LẶP TIẾN HÓA 2 CHIỀU (DỰ ÁN LẺ ⇄ AI STARTER KIT PRO)

**Mục tiêu:** Cho phép mọi kinh nghiệm, rule hay và cải tiến script phát hiện trong quá trình làm ~20 dự án đơn lẻ chảy ngược về kho gốc `AI START KIT PRO` một cách **có kiểm duyệt, không nhiễm dữ liệu riêng, không ghi đè mất cải tiến từ dự án khác**, sau đó phát hành ngược lại cho toàn bộ các dự án khác.

---

## 1. PHÂN TẦNG RẠCH RÒI CHUNG vs RIÊNG TRONG MỌI DỰ ÁN
| Tầng | Phạm vi file | Quy tắc bất di bất dịch |
|---|---|---|
| **Tầng 1 — Lớp Kit Dùng Chung** | `AGENTS.md`, `auto_kit/*`, `scripts/auto_*.ps1`, `scripts/manual_*.ps1`, `scripts/link-second-brain.*`, `.agents/skills/*`, `.cursor/rules/<lệnh>.mdc` | Được đồng bộ 2 chiều qua `auto_kit/.kit_manifest.json`. Khi nâng cấp dự án cũ, nếu phát hiện có sửa cục bộ chưa rút về Kit, script tự sao lưu sang `_BACKUPS_LOCAL/kit_local_edits/` trước khi cập nhật. |
| **Tầng 2 — Lớp Riêng Dự Án** | `.agents/rules/*.md`, `.cursor/rules/project_*.mdc`, `auto_memory/*`, `STATE.md`, `scripts/project_*`, toàn bộ `src/` | **BẤT KHẢ XÂM PHẠM** khi chạy nâng cấp Kit; và **KHÔNG BAO GIỜ** đẩy ngược lên Kit chung. |

> **Quy tắc cho AI khi làm việc ở dự án lẻ:**
> - Phát hiện quy tắc chỉ hợp với riêng dự án này → ghi vào `.agents/rules/project_rules.md` (hoặc `auto_memory/CONTEXT.md`).
> - Phát hiện quy tắc/script/mẫu hay dùng chung được cho nhiều dự án khác → ghi phiếu đề xuất vào `auto_memory/kit_proposals.md`.

---

## 2. CHIỀU ĐI NGƯỢC: TỪ DỰ ÁN LẺ → KHO `AI START KIT PRO`

### Kênh A — Hòm Sáng Kiến tự động qua Second Brain (khuyên dùng)
1. Ở dự án lẻ, Founder gõ: **`Ghi đề xuất này về Kit`** (hoặc AI chủ động ghi khi vá được điểm yếu của Kit).
2. AI ghi gọn 1 phiếu vào `auto_memory/kit_proposals.md` (đã lược bỏ sạch tên app, email, tên miền riêng):
   - **Đề xuất:** Cải tiến gì & nhắm vào file nào của Kit (`AGENTS.md`, `auto_kit/...`, `scripts/...`).
   - **Vấn đề gặp phải:** Tại sao bản Kit cũ bị vướng.
   - **Nội dung đề xuất thay đổi:** Tóm tắt ngắn gọn.
3. Khi `git commit`, hook `post-commit` tự động đẩy phiếu sang `_second_brain/03_KIT_PROPOSALS/<YYYYMMDD>_<DuAn>.md` và dọn sạch `kit_proposals.md`.

### Kênh B — Rút tinh túy trực tiếp khi đã sửa thẳng file Kit trong dự án lẻ
Chạy ngay tại kho `AI START KIT PRO` (hoặc bấm nút **"Rút tinh túy từ dự án này về Kit"** trong `PHAN_MEM_KHOI_TAO_KIT.bat`):
```powershell
.\scripts\manual_pull_from_project.ps1 -SourceProject "D:\APP PROJECT\PHUONG PROJECT\TEN_DU_AN"
```
- Script dùng `auto_kit/.kit_manifest.json` để **so sánh 3 chiều** (bản lúc cài vs bản hiện tại của dự án vs bản mới nhất trên Kit).
- Tự động loại bỏ các file chỉ đơn giản là bản Kit cũ hơn → **CHỈ trích đúng các file dự án đã thực sự tự cải tiến** vào `_KIT_INBOX_DIFF/` kèm báo cáo `DIFF_REPORT.md` và quét rò rỉ thông tin riêng.
- **KHÔNG BAO GIỜ tự ghi đè mù quáng lên kho Kit.**

---

## 3. DUYỆT & GỘP TẠI KHO `AI START KIT PRO`
Khi mở kho `AI START KIT PRO` và Founder gõ: **`Kiểm tra đề xuất nâng cấp Kit từ Second Brain và _KIT_INBOX_DIFF rồi gộp cái hay vào Kit`**:
1. AI đọc `_second_brain/03_KIT_PROPOSALS/` (các file chưa nằm trong `_applied/`) và `_KIT_INBOX_DIFF/DIFF_REPORT.md` (nếu có).
2. Trình bảng phân loại cho Founder: cái nào dùng chung được (đề xuất gộp) vs cái nào đặc thù dự án (bỏ qua).
3. Sau khi gộp tinh gọn (giữ `AGENTS.md <= 16 KB`, `.cursor/rules/auto_kit.mdc <= 1 KB` pointer):
   - Chạy `./scripts/manual_test_kit.ps1` bắt buộc **100% PASS**.
   - Chuyển các phiếu đã xử lý sang `03_KIT_PROPOSALS/_applied/`.
4. Phát hành ngược xuống ~20 dự án khác bằng 1 lệnh `./scripts/manual_upgrade_kit.ps1 -BatchParentDir "..."`.
