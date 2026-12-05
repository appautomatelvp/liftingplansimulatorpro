# KẾ HOẠCH ĐẠI TU TINH GỌN UX, HỢP NHẤT STUDIO KIỂU MESHY AI (NỀN CAD SÁNG) & DỌN CODE THỪA — SAFELIFT3D V4.5

- **STATUS:** `COMPLETED` (✅ **ĐÃ HOÀN TẤT TRỌN BỘ 4/4 PHA SAFELIFT3D V4.5** — `0` chạm `[LOCK-01..06]`, xóa 9 file thừa nhẹ đi `51.5 KB`, `UnifiedPhysicsRuntime.js` `244L <= 245L`, xanh 6/6 Cổng + Playwright `2/2` & 4 ảnh `1920×1080`)
- **Nhánh làm việc:** `feat/safelift3d-v4-aaa-upgrade` (nhánh `main` giữ nguyên vẹn ở v3.4 `2f9412f`)
- **Luật cứng bắt buộc:** **`0` chạm `[LOCK-01..06]`** (tuyệt đối KHÔNG sửa `src/sim/manifest.js`, `src/core/physics-world/*`, `src/core/standards/*`, `firestore.rules`), mọi file mới/sửa `<= 250` dòng có `// @purpose:`, bảo toàn 100% thành quả vật lý/3D v3.4–v4.0, rút gọn `UnifiedPhysicsRuntime.js` (`253L` → `<= 245L`).

---

## PHA 1 — CHUẨN HÓA NGÔN NGỮ THIẾT KẾ (THEO MẪU THẺ `3.1`) & DỌN GỌN POPOVER / DROPDOWN
1. **Chuẩn thẻ lưới `3.1` dùng chung (`src/styles/unified_popup_system.css`):**
   - Chuẩn hóa hệ thẻ 2 cột bo tròn `10px`, `gap: 8px`, tiêu đề rõ + phụ đề 1 dòng ngắn, viền vàng `#F59E0B` khi chọn (hỗ trợ đồng thời Dark Studio & Light CAD).
2. **Đại tu Dropdown `Hồ Sơ & Chuẩn` (`#dropdown-panel-docs`) và 4 Popover thanh đỉnh (`#dropdown-panel-camera`, `#display-options-popover`, `#gfx-menu-popover`, `#dropdown-panel-system`):**
   - Bỏ hoàn toàn các nút khối dài sặc sỡ kéo tràn bề rộng.
   - Chuyển sang **Compact Menu List** (`width: max-content`, `min-width: 215px`, `max-width: 280px`), nền kính mờ than chì đồng nhất + Light CAD, mỗi dòng cao `32–34px` gồm icon nhỏ + nhãn ngắn, hover nền nhẹ, duy nhất 1 CTA chính có điểm nhấn vàng.
   - Xóa trùng lặp giữa thanh đỉnh và dropdown (chỉ giữ 1 lối mở `Xếp Khối Phương Án` duy nhất).

---

## PHA 2 — TÁI CẤU TRÚC LUỒNG 5 TAB CHUẨN KỸ SƯ & `XẾP KHỐI PHƯƠNG ÁN` CÓ HÌNH MINH HỌA SVG
1. **Gom Ngăn kéo phải (`#right-side-drawer`) từ 6 Tab rời rạc thành 5 Tab đúng trình tự lập phương án:**
   - **Tab 1 — Hàng hóa (`Cargo`):**
     - `1.1` Chọn loại hàng (10 Họ Container ISO / 8 Hàng Dự Án / Hàng từ Studio).
     - `1.2` **Cấu hình cơ bản Container dính liền 1 cụm:** Đặt `[Dựng vách / Gập vách]`, `[Có hàng / Cont rỗng]` và `[Phủ bạt / Kèo nóc]` nằm sát cạnh nhau ngay đầu khối; bảng OOG chỉ mở khi `Có hàng: BẬT`; hàng chấm màu sơn gọn 1 dòng.
     - `1.3` Kích thước `L × W × H` & Khối lượng (lưới 4 ô trên 1 hàng).
     - `1.4` **Trọng tâm (CoG)** (bản đồ 2D + X/Y/Z).
     - `1.5` **Hướng đặt & Góc kéo** (Yaw/Pitch/Roll trên nền đất + hướng kéo Pull Vector).
   - **Tab 2 — Ngáng & Dầm (`Spreader`):** Chọn Spreader/Lifting Beam/STS+OHF theo lưới thẻ chuẩn `3.1` + chiều dài dầm Auto-fit.
   - **Tab 3 — Điểm nâng (`Lifting Points`):** Số điểm nâng & tọa độ tai cẩu `LP1..LP4` / gù góc ISO.
   - **Tab 4 — Cáp & Móc (`Slings & Hooks`):** Loại dây, kiểu buộc (`Direct/Choker/Basket`, Lót góc, Pa-lăng cân CoG), chiều dài/WLL & Ma ní/Móc.
   - **Tab 5 — Biên móc & Hiện trường (`Hook & Site`):** Gom gọn Biên móc 1–2 móc (`Dual-Hook Upending`), Đà kê/Độ dốc, Thời tiết, Hành trình `A→B`/Tagline/Vật cản theo dạng **Accordion đóng/mở gọn** (mặc định chỉ mở mục đang dùng).
2. **Nâng cấp `Xếp Khối Phương Án` có Hình Minh Họa SVG sạch bản quyền:**
   - Tạo `src/ui/VisualPlanStackSvg.js` (`<= 220` dòng) vẽ bộ sơ đồ SVG kỹ thuật cho: `1 Móc cầu`, `2 Móc · Dual-Hook`, `Ngáng STS Container`, `Spreader Beam`, `Lifting Beam`, `H-Beam`, `Cáp 4 nhánh`, `Choker/Basket`, `Container/Flat Rack/Hàng dự án`.
   - Gắn hình minh họa SVG cạnh mỗi thẻ lựa chọn và trên sơ đồ khối nối từ trên xuống dưới trong `src/sim/plan_wizard.js` (hook mỏng) / `src/ui/VisualPlanStackSvg.js`; hợp nhất bỏ trùng lặp giữa `Tạo Phương Án Kéo (Wizard)` và `Xếp Khối Phương Án`.

---

## PHA 3 — HỢP NHẤT & THIẾT KẾ LẠI `SAFELIFT3D STUDIO` (`/studio/`) KIỂU MESHY AI + NỀN AUTOCAD XÁM SÁNG
1. **Nền thiết kế 3D Xám Sáng chuẩn AutoCAD & Bố cục kiểu Meshy AI:**
   - Mặc định sân khấu `/studio/` dùng nền **Xám sáng CAD (`#E5E9EF`)**, lưới sàn kỹ thuật mảnh (`#94A3B8`/`#CBD5E1`), ánh sáng 3 điểm studio cân bằng + nút chuyển nhanh `Sáng CAD / Tối` ở góc viewport.
   - Viewport 3D chiếm `>= 70%` diện tích màn hình; thanh trái `<= 280px`, thanh phải `<= 260px` có nút thu gọn.
2. **Rút từ 5 trạm xuống đúng 3 Bước trực quan + Gộp dựng khối cơ bản từ `CadSolidSchema.js` / `CadViewportBuilder.js`:**
   - **Bước 1 — Khối 3D (Model):** (a) Kéo thả/chọn `.GLB/.OBJ`, HOẶC (b) Thêm nhanh khối cơ bản (`Khối hộp`, `Trụ/Bồn`, `Khung Skid` — bỏ Sketch 2D Extrude & Boolean Cut); (c) Xoay `90°`, Scale SI 1 chiều, chọn quy tắc gốc (`bottom_center` / `top_bearing_point` / `geometric_center`).
   - **Bước 2 — Vật lý & Điểm móc (Calibrate):** Gán chất liệu cơ học (`Thép cứng`, `Tôn vỏ móp`, `Chi tiết giòn`, `Gỗ/Cao su`) **đổi ngay chất liệu PBR trực tiếp trên khối 3D**; nút tự tính lại `COLLIDER_*` + kéo `TransformControls`; chỉnh `CoG`; click raycast trực tiếp lên vỏ gắn `PORT_*` (kèm mũi tên lực & vòng kiểm tra 0mm xuyên).
   - **Bước 3 — Thử & Dùng Ngay (Test & Export):** 2 nút trực quan `⚡ Treo thử` / `⬇️ Thả rơi thử` (chạy Rapier3D thật) + nút `✅ Lưu & Mở trong /app/` + tải `.glb + manifest.json`.
3. **Sửa triệt để lỗi đồng bộ hình học trong `/studio/`:**
   - Khi đổi `originRule` (`top_bearing_point` ↔ `bottom_center`), xoay `90°` hay đổi `1-Dim Scale`, tự động đồng bộ lại ngay trong cùng khung hình: **vị trí model + toàn bộ `COLLIDER_*` + quả cầu `CoG` + các `PORT_*` + camera Frustum Auto-Fit** (0 lệch khung xanh dương).
4. **Đơn giản hóa lối vào trong `/app/`:**
   - Bỏ modal CAD Studio và 3 tab phức tạp trong `#library-studio-modal`; thay bằng 1 popup gọn **Kho Tài Sản 3D** (chọn nhanh tài sản mặc định / tài sản đã lưu từ `/studio/` + nút nổi bật `Mở SafeLift3D Studio ↗`).

---

## PHA 4 — DỌN SẠCH CODE THỪA, RÚT GỌN FILE & NGHIỆM THU 6 CỔNG
1. **Xóa sạch 9 file thừa/trùng lặp đã kiểm toán dây chuyền import (chỉ chạm 3 nơi gọi, 0 chạm `[LOCK-05] manifest.js`):**
   - Nhóm CAD Studio cũ (chuyển nút gọi trong `src/main.js` & `src/saas/workspace_platform_ext.js` sang mở `/studio/`, xóa link CSS ở `app/index.html` L26):
     - `src/ui/cad_studio_modal.js`, `src/ui/cad_studio_panels.js`, `src/ui/cad_studio_viewport.js`, `src/ui/cad_sketch_extrude.js`, `src/styles/cad_studio.css`, `e2e/cad-studio.spec.js`.
   - Nhóm Image2D & Assembly cũ trong thư viện (dọn sạch export ở `src/sim/library/modules/index.js` & `src/sim/library/reconstruction_export.js`):
     - `src/sim/library/modules/Image2DTo3DReconstructor.js`, `src/sim/library/modules/AssemblyPartsPreview.js`, `src/sim/library/modules/AssemblyPartsUiRenderer.js`.
2. **Rút gọn `src/rigging/UnifiedPhysicsRuntime.js`:** Từ `253` xuống `<= 245` dòng (giữ nguyên 100% tính năng).
3. **Chạy đủ 6 Cổng Kiểm Chứng & Chụp 4 ảnh nghiệm thu Playwright (`1920×1080`):**
   - `npm run architecture:gate`, toàn bộ `npx vitest run`, `npm run build`, `npm run check:dist`, `npx playwright test` (`0` console error).
   - 4 ảnh nghiệm thu trực quan trong `docs/ui-after/`:
     1. `/studio/` nền xám sáng CAD + collider khớp khít model sau khi đổi `originRule`.
     2. Dropdown `Hồ Sơ & Chuẩn` gọn gàng dạng Compact Menu List.
     3. `Xếp Khối Phương Án` có hình minh họa SVG.
     4. Tab 1 Flat Rack có cụm `[Dựng/Gập vách] + [Có hàng/Rỗng]` dính liền và 5 Tab mới gọn gàng.
