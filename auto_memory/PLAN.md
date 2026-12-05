# KẾ HOẠCH ĐẠI TU TỔNG THỂ SAFELIFT3D V4.0 (3 PHA TRÊN NỀN V3.4 STABLE `main`)

- **STATUS:** `COMPLETED` (✅ **ĐÃ HOÀN TẤT TRỌN BỘ 3/3 PHA SAFELIFT3D V4.0–V4.2** — `106/106` Vitest `603/603` tests, `architecture:gate`, `vite build` + `check:dist`, và Playwright Chromium `3/3 passed` · `0` lỗi console)
- **Nhánh làm việc:** `feat/safelift3d-v4-aaa-upgrade` (tách từ `main` `2f9412f`, có backup ZIP trong `_BACKUPS_LOCAL/`)
- **Nền tảng bảo toàn (v3.4 Zero-Regression):** 46 Container `.glb` v8 (10 Họ · 35 Mã ISO), Khung quá khổ OHF (`20/40/45ft`, `OhfSpecs.js`, `OhfFrameLoader.js`, `public/models/OHF/`), `FlatRackWallAnimator.js` (giữ thớt 20ft `~0.362m` + cấn hàng bật ngược), `AutoBeamLengthPolicy.js`, `DynamicSlopeWedge3D`, Demo 60 FPS không giật X-Ray, Cẩm nang Tab 2 lọc 10 họ.
- **Quyền mở khóa được duyệt (2A):** Mở có kiểm soát đúng 2 file `[LOCK-01]` (`RiggingMultibodyBridge.js`, `RiggingCompoundColliders.js`) cho Pha 2 & Pha 3 (bắt buộc pass 100% Golden Physics Tests). **KHÓA CỨNG `[LOCK-02..06]`**. **Pha 1: `0` chạm `[LOCKED]`.**

---

## ✅ PHA 1 (v4.0 — HOÀN TẤT 100%): ĐẠI TU UI/UX TOÀN BỘ POPUP, MODAL & MENU ĐIỀU KHIỂN 3D
**Mục tiêu:** Làm mới hoàn toàn trải nghiệm điều khiển 3D theo `docs/SafeLift3D_v4_Upgrade_Kit_v2/specs/ui_ux_popup_overhaul_spec.md` — gọn gàng, đồng bộ tông màu công nghiệp (Dark Studio + Light CAD), nút/input vừa khít nội dung, không che lấp vật thể 3D, khung Preview 3D chuẩn tỷ lệ `4:3` auto-fit, sạch song ngữ VI/EN 100%.

### Danh sách thành phần đã kiểm toán thực tế cần đại tu ở Pha 1
1. **Modal Thư viện & Upload 3D (`#library-studio-modal` trong `app/index.html`, `src/styles/app.css`, `src/sim/library/core.js`, `src/sim/library/modules/Custom3DLibraryExport.js`, `src/sim/library/modules/AssemblyPartsUiRenderer.js`):**
   - Hiện tại `max-w-[1220px] h-[88vh]` kèm lưới 12 cột lớn che kín viewport; khung preview `#studio-preview-container` bị ép cao `h-52` (208px) tạo dải ngang dẹt dễ cắt vật thể; 3 nút tab (`#tab-mode-file3d`, `#tab-mode-img3d`, `#tab-mode-assembly`) kéo giãn; danh sách `#lib-items-grid` còn lộ thẻ `(alias)` kỹ thuật; trộn VI/EN (`Cao H (m)` cạnh `Length L`, `Đang chọn...`, `Đã tối ưu...`).
2. **5 Top-Bar Popovers (`#dropdown-panel-camera`, `#display-options-popover`, `#gfx-menu-popover`, `#dropdown-panel-docs`, `#dropdown-panel-system`):**
   - Cần đồng bộ 1 hệ token kính mờ Than chì lì + Light CAD, chuẩn `max-width <= 320px`, nút/lưới gọn, không che trung tâm kiện hàng.
3. **Bottom-Dock Bar & Popover `⋯ Thêm` (`#bottom-dock-bar`, `#dock-more-popover`):**
   - Đồng bộ chiều cao nút (`30–34px`), `width: fit-content`, popover mở hướng lên `<= 280px`.
4. **Floating Inspectors & Compliance (`#gear-editor`, `#compliance-hud-panel`, `#dock-hud` / `#hud-details-panel`):**
   - Chuẩn hóa `#gear-editor` (`max-width <= 340px`), lưới 2 cột thông số cặp, stepper gọn, đồng bộ Light CAD.
5. **Wizards & Hồ sơ (`#plan-wizard-modal`, `#liftplan-modal`, `#cad-studio-modal` trong `src/ui/cad_studio_modal.js`):**
   - Chuẩn hóa `#plan-wizard-modal` (`max-width <= 680px`), `#liftplan-modal` gọn gàng, đồng bộ token bề mặt & song ngữ VI/EN.
6. **Right-Side Drawer Tab 1–6 (`#right-side-drawer`: `#drawer-page-cargo`, `lugs`, `rig`, `gear`, `crane`, `site`):**
   - Đồng bộ `360–390px`, nút chip tối đa 2 hàng, `tabular-nums`, sạch song ngữ VI/EN.

### Bước 1.1 — Xây dựng Hệ Thống Token Popup Thống Nhất (`src/styles/unified_popup_system.css`)
- Tạo `src/styles/unified_popup_system.css` (`<= 240` dòng) chuẩn hóa chung cho mọi modal, floating card, popover và nút bấm trong `/app/` (hỗ trợ cả Dark Studio lẫn Light CAD):
  - Quy chuẩn `max-width` (Modal Thư viện `<= 840px`, Wizard `<= 680px`, Popover `<= 300–320px`, Inspector `<= 340px`).
  - Lưới gọn 4 cột cho nhóm `L / W / H / Load`, nút bấm `height: 30–34px`, `width: fit-content`, `font-variant-numeric: tabular-nums`.
- Nhúng vào `src/main.js` (hoặc `app/index.html`) sau `industrial_theme.css`.

### Bước 1.2 — Đại tu Modal Thư Viện & Nhập Khối 3D (`#library-studio-modal`)
- Chuyển sang bố cục **2 cột Split-Pane gọn (`max-width: 840px`, `max-height: 82vh`)** — luôn chừa không gian nhìn thấy vùng 3D chính (`>= 50%` màn hình `1920×1080`).
- Đổi 3 nút Tab (`Upload 3D` | `Ảnh 2D → 3D` | `Lắp ghép`) thành thanh Tab pill nhỏ gọn vừa nội dung; ẩn thẻ kỹ thuật `(alias)` trùng lặp khỏi `#lib-items-grid`.
- Gom `Length L`, `Width W`, `Height H`, `Load (t)` (`#inp-target-L/W/H/weight`) thành **1 hàng lưới 4 cột nhỏ gọn** (`<= 110px/ô`), tuyệt đối không kéo dài quá `240px`.
- Chỉnh khung Preview 3D (`#studio-preview-container`) sang tỷ lệ cân đối (`aspect-ratio: 4/3`, `min-height: 260px`, `width/height <= 2.2`) + tự động gọi **Frustum Auto-Fit** khi nạp `.glb/.obj/.stl` kèm nút xoay nhanh góc `3/4 | Trước | Bên | Trên`.
- Thêm nhận diện gợi ý phân loại thông minh (`Kiện hàng` vs `Phụ kiện treo` như ma ní/móc) tránh nhầm ma ní thành kiện hàng `3.78m`.

### Bước 1.3 — Chuẩn Hóa Toàn Bộ Popover, Gear Inspector, Wizard & Song Ngữ 100%
- Đồng bộ 5 Top-Bar Popovers, `#bottom-dock-bar` + `#dock-more-popover`, `#gear-editor`, `#compliance-hud-panel`, `#plan-wizard-modal`, `#liftplan-modal` và `#right-side-drawer` theo `unified_popup_system.css`.
- **Sạch song ngữ VI/EN 100%:** Bổ sung đầy đủ các chuỗi còn thiếu vào `src/sim/session/presets/UiDict*.js` (diệt sạch `Cao H (m)`, `Đang chọn...`, `Đã tối ưu vỏ ngoài...` lọt khi chuyển sang EN).
- Tạo `test/golden_physics_invariants.test.js` (kích hoạt khối v3.4 Guard & chuẩn bị khung Pha 2/3) và `e2e/safelift3d_v4_aaa.spec.js` (chạy bài kiểm thử Pha 1 đo kích thước Modal `<= 900px`, input `<= 240px`, button `<= 260px`, preview `height >= 220` & `w/h <= 2.2`, 0 lọt VI ở EN, 0 lỗi console).
- **Cổng nghiệm thu Pha 1:** Chạy đủ 6 Cổng Kiểm Chứng đến khi xanh 100%.

---

## ✅ PHA 2 (v4.1 — HOÀN TẤT 100%): XƯỞNG HIỆU CHỈNH `/studio/` (5 TRẠM) & CHUẨN LẮP GHÉP LEGO (`MODEL.GLB + MANIFEST.JSON`)
**Mục tiêu:** Tận dụng phôi `.glb` thô từ Neon/AI biến thành tài sản cơ khí chuẩn SI, có đủ vật liệu cơ học, collider ghép, cổng nối `PORT_*` 0mm xuyên thép và test vật lý sống trước khi đưa vào `/app/`.

### Bước 2.1 — Lõi Dữ Liệu Chuẩn Lego (`src/core/AssetManifestSchema.js` & `src/core/PortCompatibilityEngine.js`)
- Tạo `src/core/AssetManifestSchema.js` (`<= 220` dòng, khớp `asset-manifest.schema.json`): validate/serialize cặp `model.glb + manifest.json`.
- Tạo `src/core/PortCompatibilityEngine.js` (`<= 200` dòng, thuần SI): kiểm tra ghép nối `MALE/FEMALE`, loại khớp cơ khí, dung sai chốt–lỗ `pinDiaMm + 1 <= holeDiaMm`, WLL và khoảng cách tiếp xúc bề mặt thép–thép $r_A + r_B$.

### Bước 2.2 — Route `/studio/` Tách Chunk Độc Lập & 5 Trạm Hiệu Chỉnh
- Thêm entry `studio/index.html` vào `vite.config.js` (tách chunk riêng — **0 KB thêm vào `/app/`**; bảo vệ truy cập qua Firebase Auth).
- Xây 5 module (`<= 240` dòng/file trong `src/studio/`):
  1. `StudioDatumAndMeshStation.js` (Nạp `.glb`, xoay trục `±90°`, 1-Dimension Master Scale SI, auto-origin, kiểm tam giác/Draw Calls, `mergeGeometries`, gỡ vết bẩn AI).
  2. `StudioMaterialStrengthStation.js` (Gán thẻ vật liệu PBR + độ bền: `forged_steel`, `sheet_steel`/`dent_*`, `brittle_part`/`fragile_*`, `wood`, `rubber`, `webbing`).
  3. `StudioColliderCogStation.js` (Tự động gợi ý `COLLIDER_*` Box/Cylinder/Capsule + `TransformControls`, Mass & CoG 3 trục).
  4. `StudioPortProtocolStation.js` (Raycast gắn `PORT_*`, hướng lực, `type`, `gender`, `bearingRadiusMm`, `pinDiaMm/holeDiaMm`, `wllT` + thử lắp ghép 0mm xuyên).
  5. `StudioLiveTestAndPublish.js` (**⚡ Treo thử & Thả rơi thử** sống trên `UnifiedPhysicsRuntime.js`, xuất cặp `asset.glb + manifest.json`).

### Bước 2.3 — Bộ Nạp Tài Sản Manifest Trong `/app/` (`src/graphics/ManifestAssetRuntimeLoader.js`)
- Nối vào `RiggingCompoundColliders.js` (`[LOCK-01]` mở có kiểm soát): dựng compound collider, gắn `PORT_*` 0mm xuyên, kích hoạt `dent_*`/`fragile_*`; hỗ trợ đường dẫn thay thế trung tính qua `NeutralBrandAliases.js`.
- **Cổng nghiệm thu Pha 2:** 6 Cổng Kiểm Chứng + Vitest Port Protocol + Playwright luồng 5 trạm `/studio/` + kiểm chứng `/app/` không phình bundle.

---

## ✅ PHA 3 (v4.2 — HOÀN TẤT 100%): ĐỒ HỌA SIÊU THỰC THÍCH ỨNG GPU & VẬT LÝ THẬT AAA 100%
**Mục tiêu:** Đạt ngưỡng chân thực tối đa trên WebGL2 trong khi giữ vững 60 FPS trên laptop iGPU (`3A`) và xóa sạch diễn hoạt giả.

### Bước 3.1 — Đồ Họa Siêu Thực Thích Ứng GPU (`src/graphics/AaaPostAndHdriRig.js`)
- HDRI Cảng biển thực tế (PMREM Cached tận dụng `_proceduralEnvCache`), `sheen` sợi vải (`PBRMaterialFactory.js`), `EffectComposer` (`GTAOPass`/`SSAOPass` + `UnrealBloomPass` nhẹ).
- **GPU Adaptive (3A):** iGPU mặc định `High` 60 FPS (tắt SSAO/Bloom nặng); bật đủ ở `Ultra`/`Demo`; tự hạ bậc nếu FPS `< 45` kéo dài `> 2.0 s`.

### Bước 3.2 — Diệt 100% Diễn Hoạt Giả: Lực Thật Rapier3D + XPBD
- `src/rigging/RealHitchAndGear3D.js`: 3D & vật lý thật cho Pa-lăng xích, Miếng lót góc, Choker/Basket + giảm bền cạnh sắc $D/d$.
- `LiftMission3DVisualizer.js` + `LiftMissionUiController.js`: tự thêm/sửa/xóa Waypoints `(X, Y, Z, Yaw°)` kéo `phy.hookTarget` thật + lực ghìm đơn phương thật của Dây mồi Tagline.
- Mở có kiểm soát `[LOCK-01]` `RiggingMultibodyBridge.js` thêm `hook_block_2` độc lập cho Dual-Hook Tandem & Upending `0°→90°` trên kiện hàng thật.

### Bước 3.3 — Ma Sát Khô/Ướt, Móp Tôn + Vỡ Mảnh 6-DOF, Âm Thanh CC0 & Luật PDF Free (4A)
- `src/core/MaterialFrictionMatrix.js`: 6 cặp ma sát khô/mưa ướt (`rain > 5 mm/h`) nối vào `UnifiedEnvironmentSync.js`.
- `src/rigging/DynamicMeshDentingEngine.js`: biến dạng móp tôn theo $\sigma_y$ (`v_closing >= 0.45 m/s`), trầy sơn `vertexColors`, `3D Impact Decal` nứt/lõm sàn, khôi phục 100% khi `Reset`.
- `src/sim/PhysicsImpactAudio.js`: tổng hợp âm thanh va đập CC0 theo vật liệu & động năng.
- Khóa Luật PDF Free (`RiskAssessmentReport.js`): Free xuất được PDF có Watermark `SafeLift3D Community` và khóa đổi logo công ty; Pro/Enterprise gỡ watermark.
- **Cổng nghiệm thu Pha 3 (Final Gate):** Xanh 100% 6 Cổng Kiểm Chứng + `test/golden_physics_invariants.test.js` + `e2e/safelift3d_v4_aaa.spec.js`.
