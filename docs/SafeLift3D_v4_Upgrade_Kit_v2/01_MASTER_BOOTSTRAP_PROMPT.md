# MASTER BOOTSTRAP PROMPT — SAFELIFT3D V4.0 (TRÊN NỀN V3.4 STABLE `main`)

Hãy đọc toàn bộ 12 file nằm trong thư mục `docs/v4_upgrade_kit/` (giải nén từ `SafeLift3D_v4_Upgrade_Kit_v2.zip`) cùng với `auto_memory/CONTEXT.md`, `STATE.md`, `auto_memory/HISTORY.md` và `auto_memory/MAP.md` trước khi thực hiện bất kỳ thao tác nào.

---

## BƯỚC 0 — ĐỒNG BỘ MỐC V3.4 & TỰ CÀI QUY TẮC VÀO AUTO START KIT
1. **Nhận diện đúng nền mã nguồn hiện tại (`SafeLift3D 3.4` trên `main`):**
   - Lưu ý: `auto_memory/CONTEXT.md` hiện đang dừng ở bản 3.1C trong khi `HISTORY.md`, `MAP.md` và `PLAN.md` đã hoàn tất **3.2 / 3.2B / 3.2C / 3.3 / 3.4** và gộp về `main` (`2f9412f`).
   - **TUYỆT ĐỐI KHÔNG làm lại hay ghi đè phá hỏng** các thành quả đã có ở v3.2–v3.4: 46 Container `.glb` v8 (10 họ · 35 mã ISO), Khung quá khổ **OHF (`OhfSpecs.js`, `OhfFrameLoader.js`, `public/models/OHF/`)**, gập vách bản lề giữ độ dày thớt 20ft + bật ngược khi cấn hàng (`FlatRackWallAnimator.js`), `AutoBeamLengthPolicy.js`, `DynamicSlopeWedge3D`, Demo 60 FPS không giật X-Ray, và Cẩm nang Tab 2 lọc 10 họ.
2. **Tự động dò thư mục quy tắc của Auto Start Kit:**
   - Quét gốc dự án để tìm nơi nạp quy tắc đang hoạt động (`.agent/rules/`, `.antigravity/`, `.cursor/rules/`, `GEMINI.md`, `AGENTS.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `auto_memory/`).
   - Cài đặt bổ sung (không xóa/ghi đè luật gốc Auto Start Kit) 2 file quy tắc vào đúng nơi hệ thống tự đọc:
     - `docs/v4_upgrade_kit/rules/safelift3d_v4_autonomous_rules.md`
     - `docs/v4_upgrade_kit/rules/safelift3d_v4_physics_invariants.md`
3. **Cập nhật bộ nhớ ngữ cảnh:** Đồng bộ đoạn tóm tắt từ `docs/v4_upgrade_kit/plans/CONTEXT_ADDENDUM_V4.md` vào `auto_memory/CONTEXT.md` (cập nhật mốc v3.4 + định hướng v4.0, giữ file `<= 80` dòng).
4. Chạy `./scripts/auto_backup.ps1` và tạo nhánh nháp mới `feat/safelift3d-v4-aaa-upgrade` từ `main`.

---

## QUYẾT ĐỊNH ĐÃ CHỐT CỦA FOUNDER (KHÔNG CẦN HỎI LẠI)
- **Phạm vi 3 Pha trên 1 Repo duy nhất (1B + Đại tu UI/UX):**
  - **Pha 1 (v4.0 — Đại tu UI/UX Toàn Bộ Popup & Menu Điều Khiển 3D):** Thực thi theo đúng đặc tả `docs/v4_upgrade_kit/specs/ui_ux_popup_overhaul_spec.md`. Thiết kế lại toàn bộ popup (đặc biệt là Modal Thư viện/Upload 3D, Gear Inspector, Plan Wizard, Popover thanh trên/đáy, Drawer Tab 1–6) cho **đồng bộ tông màu, gọn gàng, nút/input vừa khít nội dung, không che lấp vật thể 3D, khung xem trước 3D chuẩn tỷ lệ, 0 lỗi trộn ngôn ngữ VI/EN**.
  - **Pha 2 (v4.1 — Xưởng Hiệu Chỉnh `/studio/` 5 Trạm & Chuẩn Lego `model.glb + manifest.json`):** Tách route `/studio/` thành chunk riêng trong Vite (`0 KB` thêm vào `/app/`). Cho phép nạp phôi `.glb` thô từ Neon/AI (cả hàng hóa lẫn phụ kiện như ma ní, móc, pa-lăng) → hiệu chỉnh tỷ lệ SI 1 chiều → gán thẻ vật liệu PBR + độ bền → bọc `COLLIDER_*` + CoG → gắn cổng nối `PORT_*` (Port Protocol `MALE/FEMALE`, tiếp xúc $r_A + r_B$) → treo thử & thả rơi thử sống trên Rapier3D+XPBD → xuất cặp `asset.glb + manifest.json` dùng ngay trong `/app/`.
  - **Pha 3 (v4.2 — Đồ Họa Siêu Thực Thích Ứng GPU & Vật Lý Thật AAA 100%):** HDRI cảng biển thật, `sheen` sợi vải, hậu kỳ chọn lọc `SSAO + Bloom` thích ứng GPU (`3A`); chuyển toàn bộ diễn hoạt giả (Choker/Basket/Pa-lăng/Lót góc, Hành trình A→B tự vẽ Waypoint + lực ghìm Tagline, Dual-Hook 2 móc thật & Upending trên hàng thật) sang lực thật Rapier3D + XPBD; bổ sung ma sát cặp vật liệu khô/mưa ướt, giảm bền cạnh sắc $D/d$, biến dạng móp tôn + trầy sơn (`dent_*`), vỡ mảnh giòn 6-DOF (`break_*`), lún/vết nứt mặt sàn và âm thanh va đập tổng hợp CC0.
- **Quyền mở khóa `[LOCK-01]` (2A):** Founder **ĐÃ DUYỆT** mở có kiểm soát đúng 2 file `[LOCK-01]` (`RiggingMultibodyBridge.js`, `RiggingCompoundColliders.js`) cho Pha 2 & Pha 3, bắt buộc pass 100% Golden Physics Tests sau mỗi lần sửa. **KHÓA CỨNG `[LOCK-02..06]`**.
- **Chính sách GPU Adaptive (3A):** iGPU laptop mặc định `High` 60 FPS (HDRI cảng thật + bóng tiếp xúc nhẹ, tắt SSAO nặng); bật đầy đủ `SSAO + Bloom + Móp lưới chi tiết` ở `Ultra` và chế độ `Demo`; tự hạ bậc nếu FPS `< 45` quá `2s`.
- **Luật PDF bản Free (4A):** Bản Free **ĐƯỢC XUẤT PDF** nhưng bắt buộc gắn Watermark `SafeLift3D Community` và khóa đổi logo công ty; gói Pro/Enterprise gỡ watermark và cho gắn logo riêng.
- **Kỷ luật Tự Kiểm Thử & Tự Sửa Lỗi (5):** Chạy đủ 6 Cổng Kiểm Chứng sau mỗi bước; tự sửa tối đa **3 lượt/lỗi**, quá 3 lượt buộc dừng trình Founder. **CẤM TUYỆT ĐỐI** nới lỏng test, skip test hoặc nuốt lỗi để qua cửa.

---

## HÀNH ĐỘNG NGAY BÂY GIỜ
1. Thực hiện trọn vẹn **Bước 0** (cài 2 file quy tắc vào thư mục của Auto Start Kit, đồng bộ `CONTEXT.md` lên mốc v3.4, tạo backup & nhánh nháp).
2. Quét thực tế toàn bộ các modal/popup/menu trong `app/index.html`, `src/styles/` và `src/ui/` để lập danh sách các thành phần cần đại tu ở Pha 1 theo `docs/v4_upgrade_kit/specs/ui_ux_popup_overhaul_spec.md`.
3. Chép và hoàn thiện kế hoạch chi tiết từ `docs/v4_upgrade_kit/plans/MASTER_PLAN_V4_3_PHASES.md` sang `auto_memory/PLAN.md`.
4. **DỪNG LẠI** báo cáo ngắn gọn cho Founder: (a) đường dẫn đã cài quy tắc Auto Start Kit, (b) danh sách popup/menu đã kiểm toán cho Pha 1, và (c) xác nhận sẵn sàng chạy. Khi Founder gõ **`CHẠY PHA 1`**, thực thi khép kín Pha 1 kèm tự test & tự sửa đến khi xanh 100%.
