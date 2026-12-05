# KẾ HOẠCH TRIỂN KHAI SAFELIFT3D V4.6 (6 TAB 3×2 TRÊN→DƯỚI · TAB 3 SVG 13 THIẾT BỊ · KÉO THẢ GẮN ĐIỂM NÂNG `/studio/` & ÁNH SÁNG CAD)

- **STATUS:** `COMPLETED` (Hoàn tất 4/4 Bước SafeLift3D v4.6 · 0 chạm `[LOCK-01..06]` · 6/6 Cổng xanh 100%: `107/107` Vitest `607` tests, Playwright Chromium `2/2`, `0` lỗi console + 4 ảnh 1080p tại `docs/ui-after/`)
- **Nhánh làm việc:** `feat/safelift3d-v4-aaa-upgrade` (đã tạo backup an toàn `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-194305122026 (test - safelift3d-v4-6-ui-svg-studio-drag).zip`)
- **Khóa `[LOCK-01..06]`:** **0 chạm tuyệt đối** (`src/sim/manifest.js`, `src/core/physics-world/*`, `src/core/standards/*`, `firestore.rules` giữ nguyên 100%).
- **Quy chuẩn code:** Mọi file mới/sửa `<= 250` dòng kèm `// @purpose:`; bảo toàn 100% tính năng & test v3.4–v4.5 (Anti-Cheat Test Guard).

---

## BƯỚC 1 — KHÔI PHỤC LƯỚI 6 TAB (3×2) ĐÚNG TRÌNH TỰ TRUYỀN LỰC & ĐỒNG BỘ DESIGN SYSTEM
1. **Tái cấu trúc thanh Tab Ngăn kéo phải (`app/index.html`, `src/ui/FiveTabFlowEnhancer.js`, `src/sim/session/presets/DrawerAndPanelController.js`, bộ phím tắt `1..6` & từ điển `VI/EN`):**
   - Bỏ cơ chế gộp 5 tab `5. Móc/Site`; khôi phục đủ **6 Tab lưới `2 hàng × 3 cột`** (`grid-cols-3`):
     - **Hàng 1:** `1. Biên móc` (`crane`) | `2. Dầm ngáng` (`rig`) | `3. Cáp treo` (`gear`)
     - **Hàng 2:** `4. Hàng hóa` (`cargo`) | `5. Điểm nâng` (`lugs`) | `6. Hiện trường` (`site`)
   - Nút thanh đỉnh hiển thị **`Thông Số (1-6)`**, đồng bộ 1:1 phím tắt `1..6` và song ngữ VI/EN (`1. Hook` | `2. Spreader` | `3. Slings` | `4. Cargo` | `5. Lift Points` | `6. Site`).
2. **Thống nhất Design System (`src/styles/unified_popup_system.css` + tách CSS phụ `<= 200` dòng nếu gần ngưỡng 250):**
   - Áp dụng thống nhất thẻ lưới 2 cột bo tròn `10px`, `gap: 8px`, tiêu đề đậm + mô tả 1 dòng ngắn, viền vàng `#F59E0B` khi chọn; nút cao `30–34px`, ô số `tabular-nums`, sạch đẹp trên cả **Dark Studio** & **Light CAD** (không cắt chữ, không kéo dài thừa).
3. **Chuẩn hóa thứ tự Tab 4 (`4. Hàng hóa`) & Tab 6 (`6. Hiện trường`):**
   - **Tab 4:** Cụm thao tác Container dính liền (`[Dựng/Gập vách]` + `[Có hàng/Rỗng]` + `[Phủ bạt/Kèo nóc]`) → OOG / Màu gọn 1 dòng → Kích thước & Trọng lượng → Trọng tâm CoG → Hướng đặt & Góc kéo.
   - **Tab 6:** Sửa lỗi trùng số mục `6.1`, gom thành đúng **3 mục Accordion**: `6.1 Sàn thử & Thời tiết`, `6.2 Đà kê gỗ & Độ dốc nền`, `6.3 Hành trình A→B · Dây mồi & Vật cản`. Việt hóa 100% nhãn tiếng Anh còn lọt trong `src/ui/LiftMissionUiController.js` (`<= 250` dòng) khi ở chế độ `VI`.

---

## BƯỚC 2 — ĐẠI TU HOÀN TOÀN TAB 3 (`3. CÁP TREO & PHỤ KIỆN`) VỚI 4 TIỂU MỤC + 13 HÌNH SVG
1. **Tạo `src/ui/RiggingEquipmentSvg.js` (`<= 220` dòng, `// @purpose:`):**
   - Vẽ 13 icon SVG kỹ thuật sắc nét, sạch bản quyền:
     - *5 loại dây:* `Wire Rope`, `Chain Sling`, `Web Sling`, `Round Sling`, `Grommet`.
     - *8 phụ kiện:* `Bow Shackle`, `D-Shackle`, `Clevis Hook`, `Eye Hook`, `Swivel Hook`, `Eye Bolt`, `Plate Clamp`, `Load Cell`.
2. **Sắp xếp lại `#drawer-page-gear` (`app/index.html` + gắn SVG qua `RiggingEquipmentSvg.js`, giữ nguyên 100% sự kiện click/binding trong `RiggingStoreCardsBinder.js`):**
   - **`3.1A — Chủng loại Dây Cẩu (Slings)`:** 5 thẻ lưới 2 cột (thẻ thứ 5 căn cân đối).
   - **`3.1B — Ma Ní Kết Nối (Shackles)`:** 2 thẻ cạnh nhau (`Bow Shackle` | `D-Shackle`).
   - **`3.1C — Móc Cẩu & Khớp Xoay (Hooks)`:** 3 thẻ lưới 2 cột (`Clevis Hook`, `Eye Hook`, `Swivel Hook`).
   - **`3.1D — Kẹp, Tai Bu-lông & Đo Lực (Clamps & Sensors)`:** 3 thẻ lưới 2 cột (`Eye Bolt`, `Plate Clamp`, `Load Cell`).
   - Mỗi thẻ: khung SVG `36×36px` bên trái + Tiêu đề rõ & phụ đề 1 dòng bên phải.
   - Tiếp theo bên dưới: `3.2 Kiểu buộc (Direct/Choker/Basket) · Lót góc · Pa-lăng cân CoG` → `3.3 Thông số SWL / Đường kính / Chiều dài` → `3.4 Bảng vật tư ráp bộ (BOM)`.

---

## BƯỚC 3 — NÂNG CẤP `/studio/`: KÉO THẢ GẮN ĐIỂM NÂNG 3D (`PORT_*`) & SỬA ÁNH SÁNG / UI
1. **Tạo `src/studio/StudioPortDragAttach.js` (`<= 230` dòng, `// @purpose:`):**
   - **Khay Điểm Nâng Trực Quan (Palette)** có icon SVG cho 4 loại: `Tai cẩu hàn (PADEYE_HOLE)`, `Chốt Ma ní (SHACKLE_PIN)`, `Khuyên / Móc đỉnh (HOOK_SADDLE)`, `Gù góc ISO (ISO_CORNER_CASTING)`.
   - Hỗ trợ **kéo thả trực tiếp** (`dragstart` → `dragover` → `drop` trên canvas 3D) **VÀ** chế độ bật nhanh `📍 Chấm gắn trên mặt 3D`: dùng `THREE.Raycaster` bắt tọa độ chạm + véc-tơ pháp tuyến (`face.normal`), sinh **mô hình 3D Tai Cẩu hữu hình** (tấm tai cẩu có lỗ chốt vàng-cam + mũi tên hướng kéo xanh ngọc) đính khít `0mm` vuông góc bề mặt.
   - Click chọn `PORT_*` trên 3D để gắn **`TransformControls`** kéo trượt trực tiếp (đồng bộ ngay tọa độ `X/Y/Z` vào Manifest & danh sách), kèm 3 nút đối xứng 1 chạm: **`↔ Đối xứng X`**, **`↕ Đối xứng Z`**, **`❖ Nhân 4 góc đối xứng`**.
2. **Sửa ánh sáng CAD sáng & dọn UI `/studio/` (`src/studio/studio_main.js` rút `<= 245` dòng, `src/studio/studio.css`, `src/studio/StudioPortProtocolStation.js`, `src/studio/StudioColliderCogStation.js`, `studio/index.html`):**
   - Gắn `RoomEnvironment` IBL sáng + ánh sáng 3 điểm cân bằng cho chế độ `Sáng CAD (#E5E9EF)` giúp khối thép tối màu hiện rõ độ khối, phản chiếu kim loại.
   - Xóa sạch đánh số cũ `3A, 3B, 4A, 4B` — gom đúng **3 Bước rõ ràng** (`Bước 1: Khối 3D`, `Bước 2: Vật lý & Điểm nâng`, `Bước 3: Thử & Xuất`); sửa ô chọn `Loại khớp` / `Giới tính` sang bố cục đủ rộng không bị cắt chữ (`PADEYE_HOLE`, `KHỚP 0mm XUYÊN` hiển thị trọn vẹn).

---

## BƯỚC 4 — KHÔI PHỤC FULL KIỂM THỬ, ĐỒNG BỘ `CONTEXT.MD` & COMMIT SẠCH
1. **Mở rộng `e2e/safelift3d_v4_aaa.spec.js` (Chromium `1920×1080`, `0` lỗi console):**
   - Kiểm chứng 6 Tab (3×2) đúng thứ tự truyền lực, phím tắt `1..6`, chuyển `VI ↔ EN` sạch `0` chữ lọt.
   - Kiểm chứng Tab 3 có đủ 13 thẻ kèm `<svg>` trong lưới 2 cột (không có thẻ phụ kiện rộng quá 55% chiều rộng ngăn kéo).
   - Kiểm chứng `/studio/`: kéo thả điểm nâng tạo mesh tai cẩu 3D hữu hình, bấm `❖ Nhân 4 góc đối xứng` sinh đủ 4 `PORT_*` đối xứng, đổi `originRule` đồng bộ model + collider + ports, không cắt tràn chữ/dropdown.
   - Bảo toàn kiểm thử `EffectComposer` Ultra, kích thước popup gọn (`<= 900px`, input `<= 240px`, button `<= 260px`) & chụp **4 ảnh nghiệm thu mới** vào `docs/ui-after/`.
2. **Cập nhật `auto_memory/CONTEXT.md` (`<= 80` dòng)** lên mốc `v4.6`.
3. **Chạy xanh 100% 6 Cổng Kiểm Chứng:** `architecture:gate`, `ip_and_trademark_guard`, `golden_physics_invariants`, full `vitest`, `npm run build` + `check:dist`, Playwright Chromium E2E; chạy `auto_check.ps1` + `auto_log.ps1` và `git commit` sạch trên `feat/safelift3d-v4-aaa-upgrade` (KHÔNG tự `git push`).
