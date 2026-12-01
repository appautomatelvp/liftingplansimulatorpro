# KẾ HOẠCH THỰC HIỆN (PLAN.md)
Trạng thái: ACTIVE
Tính năng: NÂNG CẤP MỸ THUẬT 3D STUDIO (IBL Softbox, Dynamic DPR, PBR Cân Bằng Công Nghiệp, Lưới Kỹ Thuật `fwidth`, Chế Độ `3D ↔ Bản Vẽ 2D`, Nút Đổi Nhanh Dark/Light 1 Chạm) & PHONG CÁCH NÚT BẤM CÔNG NGHIỆP (Cảm hứng từ `backsweep.com`)
Nhánh Git: feat/horizon-clouds (Chờ Founder duyệt — chạy `./scripts/auto_backup.ps1 -FeatureName "backsweep-studio-visual-ui"` ngay trước khi bắt đầu Bước 1, sau khi thêm `backsweep.com/` vào `.gitignore` để không đóng gói thư mục tham khảo vào Git)
Người lập kế hoạch: Model cao nhất (CHƯA viết code ở bước này — chờ Founder duyệt kế hoạch rồi gõ `làm tiếp`).

---

## 0. KẾT QUẢ KHÁM CODE & ĐỐI CHIẾU `backsweep.com` vs `SafeLift3D`
1. **Độ nét & Bộ kết xuất (`src/graphics/SceneRenderer.js`):**
   - Mức mặc định `QUALITY_TIERS.high` đang khóa trần `maxDPR: 1.0`, làm hình 3D kém sắc trên màn hình 2K/4K/Retina so với `backsweep.com` (dùng DPR động `1.0 → 2.0` theo năng lực GPU).
   - `SceneRenderer.setSize(width, height)` hiện chỉ cập nhật `this.camera.aspect` (dành cho `PerspectiveCamera`), chưa xử lý `left/right/top/bottom` cho `OrthographicCamera`.
2. **Ánh sáng môi trường & Nền sân khấu (`src/graphics/EnvironmentManager.js`, `src/graphics/HorizonSkyDome.js`, `src/sim/scene.js`):**
   - `EnvironmentManager.generateProceduralSkyHDR()` hiện dùng gradient bầu trời êm, thiếu các mảng đèn hộp phản quang (Softbox / Ring Lightformer như `RoomEnvironment` của `backsweep.com`), nên vật liệu kim loại (móc cẩu, ma ní, dầm thép, cáp) chưa có dải phản chiếu sáng-tối sắc sâu.
   - Lưới sàn hiện tại trong `src/sim/scene.js` (dòng 432–471) dùng `THREE.GridHelper` dạng đường line 1px cố định, dễ răng cưa và không có độ mịn phân cấp như lưới shader `fwidth` của `backsweep.com`.
3. **Vật liệu PBR (`src/graphics/PBRMaterialFactory.js`, `src/graphics/pbr/*`):**
   - Đã có đầy đủ bản đồ PBR hao mòn công nghiệp (`IndustrialWearPBR.js`, `StressPBRMaterials.js`), nhưng chưa có hiệu ứng tối dịu mặt gầm (`underside shading`: `skyLight = mix(underside, 1.0, smoothstep(-0.9, 0.5, upness))`) và hàm giảm nhấp nháy moiré theo khoảng cách (`dFdx/dFdy` fade) như `backsweep.com`.
4. **Giao diện nút bấm (`src/styles/app.css`, `index.html`):**
   - Bố cục hiện tại gồm `#top-bar`, `#dock-hud`, `#bottom-dock-bar`, `#right-side-drawer` và 5 popover nổi (`#dropdown-panel-camera`, `#display-options-popover`, `#gfx-menu-popover`, `#dropdown-panel-docs`, `#dropdown-panel-system`) đã được kiểm thử chặt bởi `e2e/layout.spec.js` và `e2e/saas-accessibility.spec.js`.
   - Giao diện hiện có nhiều viền xanh dương/neon phát sáng (`sky-500`, `emerald`), chưa đồng bộ chất lì than chì + điểm nhấn vàng công nghiệp + độ khối tactile & chữ số chống rung `tabular-nums`.

---

## 1. QUYẾT ĐỊNH FOUNDER ĐÃ CHỐT (A1–A5)
1. **(A1) Không gian bối cảnh 3D:** **Giữ cả 2** — bổ sung chế độ mới **`Dark Studio`** (nền than chì tối giản + phòng đèn Softbox + lưới kỹ thuật mảnh kiểu Backsweep) song song với chế độ **Bãi cảng / Trời thực Việt Nam** hiện có.
2. **(A2) Bố cục & Nút bấm UI:** **CHỈ nâng cấp màu sắc, độ khối tactile & font chữ của hệ nút bấm hiện có — TUYỆT ĐỐI KHÔNG di chuyển vị trí bất kỳ cụm nút nào** (giữ nguyên toàn bộ ID, cấu trúc `#top-bar`, `#bottom-dock-bar`, `#dock-hud`, `#right-side-drawer`).
3. **(A3) Chế độ `3D ↔ Bản vẽ phẳng 2D (Orthographic)`:** **Có** — bổ sung nút chuyển nhanh giữa phối cảnh `3D` và hình chiếu phẳng `2D CAD` (tắt méo phối cảnh), hoạt động mượt cùng các góc `Đứng / Bên / Bằng / Iso` để soi kích thước và chụp ảnh xuất hồ sơ Lift Plan.
4. **(A4) Phong cách chất liệu bề mặt 3D:** **Cân bằng công nghiệp** — tăng độ sáng sâu kim loại kiểu Studio (IBL Softbox + `underside shading` + `clearcoat` chuẩn) ở móc cẩu, ma ní, ống thép, dầm ngáng, nhưng **vẫn giữ vân sơn & độ hao mòn thực tế công trường** (không biến thành đồ chơi nhựa bóng lộn).
5. **(A5) Đổi nhanh Sáng / Tối 1 chạm:** **Có** — bổ sung 1 nút nhỏ đổi nhanh **`Dark Studio` ↔ `Light CAD Sheet`** (nền sáng sạch chuẩn bản vẽ để xem/chụp in hồ sơ PDF) mà không cần mở sâu nhiều tầng menu.

---

## 2. RỦI RO & PHÒNG NGỪA
- **Rủi ro 1 — Lộ thư mục tham khảo `backsweep.com/` vào Git/build:** Thêm `backsweep.com/` vào `.gitignore` ở đầu Bước 1 (trước khi chạy `auto_backup.ps1` commit snapshot) để giữ repo và bản build `dist/` sạch 100%.
- **Rủi ro 2 — Phá vỡ test bố cục Playwright (`e2e/layout.spec.js`) hoặc che khuất nút trên Tablet/1080p:** Mọi style giao diện mới viết trong file riêng `src/styles/industrial_theme.css` (< 250 dòng), chỉ thay màu sắc/đổ bóng/bo viền/typography — KHÔNG đổi kích thước khung, chiều cao `#top-bar` (`44px`), chiều rộng `#right-side-drawer` hay vị trí dock.
- **Rủi ro 3 — Tụt FPS trên máy văn phòng / Tablet khi nâng DPR:** Cơ chế Dynamic DPR khóa trần theo thiết bị (PC `high` tối đa `1.5x` mặc định, `studio`/`ultra` tới `2.0x`, Tablet cảm ứng vẫn khóa `≤ 1.5x`) và tự hạ xuống `1.0x` nếu trung bình khung hình rớt dưới `42 FPS`.
- **Rủi ro 4 — Lỗi chọn điểm/kéo CoG/thước đo khi ở chế độ `2D Orthographic`:** Đồng bộ đầy đủ `camera` vào `controls.object`, `sceneRenderer.camera`, `raycaster.setFromCamera` và `setSize(w, h)` (hỗ trợ cả `isPerspectiveCamera` lẫn `isOrthographicCamera`).

## 3. BỔ SUNG SAU (KHÔNG LÀM Ở LƯỢT NÀY)
- Tái cấu trúc bố cục thanh công cụ thành các viên thuốc nổi rải quanh viewport (Founder đã chốt giữ nguyên vị trí cụm nút hiện có).
- Thêm vật thể trang trí studio (cốc cà phê, hiệu ứng quét tia sáng tự động chạy qua thân thép kiểu showcase sản phẩm).
- Xuất trực tiếp bản vẽ vector `.DXF / .SVG` từ chế độ `2D Orthographic`.

## 4. FILE CẤM ĐỤNG (`[LOCKED]` & VÙNG CÁCH LY)
- Toàn bộ `src/core/physics-world/*` (`LOCK-01`), `src/core/standards/*` (`LOCK-02`), `src/core/CraneLoadChartEngine.js`, `GroundPressureEngine.js`, `PhysicalCableSolver.js`, `DeformableSteelStructure.js` (`LOCK-03`), `firestore.rules` (`LOCK-04`), `src/sim/manifest.js` & các shim (`LOCK-05`), `src/utils/firestoreSanitize.js` & `localDataStore.js` (`LOCK-06`), toàn bộ `src/sim/physics/*` (bảo toàn 100% XPBD solver).

---

## 5. CÁC BƯỚC THỰC HIỆN TUẦN TỰ (MVP — Chạy 1 mạch Bước 1 → 6 sau khi Founder duyệt)

### [x] Bước 1: Phòng Đèn Studio Softbox (`RoomEnvironment`), Preset `Dark Studio` & Dynamic DPR
- **Chuẩn bị an toàn:** Thêm `backsweep.com/` vào `.gitignore` rồi chạy `./scripts/auto_backup.ps1 -FeatureName "backsweep-studio-visual-ui"`.
- **Tạo mới:** `src/graphics/StudioLightingRig.js` (< 220 dòng, `@purpose: Tạo bản đồ phản chiếu IBL phòng đèn hộp Softbox (RoomEnvironment) và bộ điều chỉnh độ nét Dynamic DPR thích ứng giữ 60 FPS`):
  - `createStudioSoftboxEnvMap(THREE, renderer, options)`: dựng phòng đèn mềm (trần rect intensity cao, 2 dải đèn sườn trái/phải, vòng đèn phía trước — truyền cảm hứng từ `RoomEnvironment` của Backsweep) lọc qua `PMREMGenerator` và cache theo `WeakMap(renderer)` để dùng chung 0ms mỗi khung.
  - `createAdaptiveDprController({ minDpr, maxDpr, targetFps })`: theo dõi khung hình thực tế để giữ nét `1.5x–2.0x` trên màn hình đẹp và tự hạ êm khi máy yếu (giữ trần `≤ 1.5x` trên Tablet cảm ứng).
  - `STUDIO_DARK_PRESET`: cấu hình ánh sáng cho chế độ **`dark_studio`** (nền than chì `#14161a`, đèn chính sắc nét không gắt, đèn viền tách khối kim loại, `envIntensity: 1.45`).
- **Sửa (≤ 25 dòng/file):**
  - `src/graphics/HorizonSkyDome.js`: thêm preset `dark_studio` vào `LIGHTING_PRESETS` (giữ nguyên toàn bộ preset `liebherr_studio`, `overcast`, `print_plan`, `sunset`, `night`).
  - `src/graphics/EnvironmentManager.js`: hỗ trợ `dark_studio` & `print_plan` dùng IBL Softbox từ `StudioLightingRig.js` (và trộn nhẹ dải phản quang softbox vào `generateProceduralSkyHDR` để kim loại sáng sâu hơn ngay cả ở chế độ Bãi cảng/Trời thực).
  - `src/graphics/SceneRenderer.js` + `src/graphics/index.js`: nâng `QUALITY_TIERS.high.maxDPR` từ `1.0` lên `1.5` kèm `AdaptiveDprController` nhẹ; export `StudioLightingRig`.
- **Tạo test:** `test/studio_lighting_and_dpr.test.js` kiểm tra preset `dark_studio`, cache Softbox envMap, giới hạn DPR theo PC/Tablet và hạ DPR khi FPS thấp.
- **Kiểm tra xong:** `npx vitest run test/studio_lighting_and_dpr.test.js test/graphics.test.js` + `npm run architecture:gate`.

### [x] Bước 2: Nâng Cấp Bề Mặt PBR Cân Bằng Công Nghiệp (Bóng Mặt Gầm + Phay Kim Loại + Chống Nhấp Nháy Xa)
- **Tạo mới:** `src/graphics/pbr/StudioFinishUpgrader.js` (< 210 dòng, `@purpose: Bổ sung shader bóng mặt gầm (underside shading), độ sâu clearcoat cân bằng công nghiệp và giảm nhấp nháy moiré theo khoảng cách cho vật liệu PBR`):
  - `applyUndersideShading(material, undersideFactor = 0.55)`: gắn `onBeforeCompile` an toàn (bảo toàn hook cũ + `customProgramCacheKey`) để mặt hướng xuống sàn tự tối dịu theo `upness = inverseTransformDirection(normal, viewMatrix).y`, tạo cảm giác khối kim loại/hàng có sức nặng thật.
  - `applyDistanceDetailFade(material, fadeRange = [0.08, 0.35])`: dùng `dFdx/dFdy` trên UV để làm mịn dần độ gồ ghề/nhám mịn khi camera zoom xa, triệt tiêu rỗ nhấp nháy trên cáp thép, xích và tôn sóng container.
  - `applyBalancedIndustrialFinish(material, role)`: tinh chỉnh `envMapIntensity`, `clearcoat`, `clearcoatRoughness` theo vai trò (`forged_hardware`, `painted_steel`, `wire_rope`, `cargo_shell`) — đảm bảo ma ní/móc/dầm sáng sâu kiểu Studio nhưng vẫn giữ vân sơn & hao mòn công trường.
- **Sửa (≤ 25 dòng/file):**
  - `src/graphics/PBRMaterialFactory.js`: áp dụng `applyBalancedIndustrialFinish` & `applyUndersideShading` cho `createForgedShackleMaterial`, `createPaintedSteelBeamMaterial`, `createWireRopeMaterial`, `createChainAlloyMaterial`, `createIndustrialCargoMaterial` (bọc bảo vệ an toàn khi chạy trong môi trường test headless).
  - `src/graphics/index.js`: export các helper từ `StudioFinishUpgrader.js`.
- **Cập nhật / tạo test:** cập nhật `test/industrial_pbr_materials.test.js` kiểm tra idempotency (`customProgramCacheKey`), không ghi đè mất hook shader cũ, và thông số cân bằng công nghiệp.
- **Kiểm tra xong:** `npx vitest run test/industrial_pbr_materials.test.js test/hyper_realistic_physics_pbr.test.js test/graphics.test.js` + `npm run architecture:gate`.

### [x] Bước 3: Sàn Lưới Kỹ Thuật Mảnh (`fwidth` Shader Grid) & Bóng Tiếp Xúc Mềm
- **Tạo mới:** `src/graphics/TechGridFloor.js` (< 230 dòng, `@purpose: Vẽ mặt sàn lưới kỹ thuật siêu sắc nét bằng shader fwidth (mờ dần về chân trời, tự đổi màu theo Dark Studio / Light CAD) kèm lớp bóng tiếp xúc mềm dưới đáy kiện hàng`):
  - `createTechGridFloor(THREE, options)`: mặt phẳng `ShaderMaterial` dùng công thức `abs(fract(r - 0.5) - 0.5) / fwidth(r)` vẽ 2 cấp lưới (`1m` mảnh + `5m` chính + trục tọa độ tâm `X/Z`), làm mờ mềm hình tròn về chân trời không lộ góc cắt, có `setTheme('dark' | 'light' | 'quay')` để hòa khớp tức thì với `Dark Studio`, `Light CAD Sheet` và `Bãi cảng`.
  - `createSoftContactShadowPlane(THREE)`: tạo lớp bóng tiếp xúc radial mượt (`CanvasTexture` mờ đa tầng, `depthWrite: false`, `polygonOffset`) tự co giãn bám theo `(L, W)` và chiều cao nâng `y` của kiện hàng (nhạt dần khi kiện nhấc lên khỏi mặt đất → tăng cảm nhận chiều cao thực tế rõ rệt, chi phí GPU ~0 ms).
- **Sửa (≤ 25 dòng/file):**
  - `src/graphics/index.js`: export `createTechGridFloor`, `createSoftContactShadowPlane`.
  - `src/sim/scene.js`: thay thế/đồng bộ `gridHelper` bằng `TechGridFloor` + gắn `SoftContactShadowPlane` dưới nhóm sàn, cập nhật tự động khi đổi preset (`dark_studio` ẩn bề mặt bê tông thô để lộ nền than chì studio + lưới kỹ thuật sắc nét; `liebherr_studio`/`overcast`/`sunset` vẫn giữ trọn mặt sân bê tông cảng + lưới mảnh).
  - `src/sim/telemetry.js` (≤ 12 dòng): cập nhật độ mờ & tọa độ `(x, z)` của bóng tiếp xúc theo vị trí kiện hàng thực tế.
- **Tạo test:** `test/tech_grid_floor.test.js` kiểm tra chuyển theme `dark/light/quay`, độ mờ bóng tiếp xúc theo cao độ nâng `cargoY` và `dispose()` sạch tài nguyên GPU.
- **Kiểm tra xong:** `npx vitest run test/tech_grid_floor.test.js test/optimize_horizon_cargo_perf.test.js` + `npm run architecture:gate`.

### [x] Bước 4: Chế Độ `3D ↔ Bản Vẽ 2D (Orthographic)`, Chuyển Góc Camera Êm & Nút 1 Chạm `Dark / Light`
- **Tạo mới:** `src/graphics/OrthoCameraBridge.js` (< 220 dòng, `@purpose: Cầu nối chuyển đổi mượt giữa PerspectiveCamera (3D) và OrthographicCamera (Bản vẽ 2D CAD), đồng bộ zoom/resize/raycast và nội suy chuyển góc camera êm ái`):
  - `createDualProjectionController({ THREE, perspectiveCamera, controls, sceneRenderer })`: quản lý song song 1 `OrthographicCamera`, chuyển qua lại `setProjectionMode('3d' | '2d')` giữ nguyên khung hình (tính `frustumSize = 2 * dist * tan(fov/2)` sao cho chuyển `3D ↔ 2D` không bị nhảy kích thước vật thể!), tự cập nhật `controls.object`, `sceneRenderer.camera`, và `resize(w, h)`.
  - `animateCameraPose(camera, controls, targetPos, targetLookAt, durationMs = 420)`: nội suy `cubicEaseOut` êm ái (như `cameraMoves` của Backsweep), tự hủy ngay nếu người dùng chạm chuột xoay tay.
  - `createQuickStudioThemeController({ envManager, techGrid, onModeChange })`: chuyển 1 chạm giữa **`Dark Studio`** (`dark_studio` + giao diện tối) và **`Light CAD Sheet`** (`print_plan` + `body.theme-light-cad`), đồng thời ghi nhớ chế độ trước đó và đồng bộ dropdown `#sel-gfx-preset`.
- **Sửa (≤ 25 dòng/file — KHÔNG di chuyển vị trí cụm nút cũ):**
  - `src/graphics/SceneRenderer.js`: cập nhật `setSize(width, height)` hỗ trợ cả `camera.isOrthographicCamera` (cập nhật `left/right/top/bottom`) và `setCamera(cam)` đồng bộ `renderPass.camera` / `aoPass.camera`.
  - `index.html`:
    - Thêm `<option value="dark_studio">🖤 Dark Studio (Lưới Kỹ Thuật)</option>` vào `#sel-gfx-preset`.
    - Thêm 2 nút nhỏ nằm GỌN bên trong cấu trúc có sẵn (KHÔNG đổi vị trí nút cũ): (1) cặp nút chuyển `3D | Bản vẽ 2D` ngay đầu `#dropdown-panel-camera` (và 1 nút nhỏ `#btn-toggle-ortho` cạnh cụm nút Cam trong `#bottom-dock-bar` nếu đủ chỗ không tràn 1080p), (2) nút 1 chạm `#btn-toggle-studio-theme` (`🌙/☀️`) nằm trong `#gfx-menu-popover` và cạnh `#btn-toggle-gfx` (cỡ icon vuông gọn `26px`, kiểm tra không tràn `#top-bar`).
  - `src/sim/session/presets_events.js`: đấu nối sự kiện `setProjectionMode`, `animateCameraPose` cho các nút `.cam-btn`, và nút 1 chạm `Dark Studio ↔ Light CAD` (kèm cập nhật nhãn song ngữ VI/EN trong `src/i18n/sim_ui_phrases.js`).
- **Tạo test:** `test/ortho_camera_and_theme_toggle.test.js` kiểm tra bảo toàn tỉ lệ khung hình khi đổi `3D ↔ 2D`, `SceneRenderer.setSize` với `OrthographicCamera`, và chuyển trạng thái 1 chạm `Dark Studio ↔ Light CAD`.
- **Kiểm tra xong:** `npx vitest run test/ortho_camera_and_theme_toggle.test.js test/v2_ux_dunnage_ruler_regression.test.js` + `npm run architecture:gate`.

### [ ] Bước 5: Hệ Mỹ Thuật Nút Bấm Công Nghiệp (Than Chì Lì – Vàng Công Nghiệp – Độ Khối Tactile)
- **Tạo mới:** `src/styles/industrial_theme.css` (< 245 dòng, `@purpose: Lớp mỹ thuật chuẩn công nghiệp (Than chì lì, điểm nhấn vàng công nghiệp, nút bấm tactile có độ sâu, số đo tabular-nums & biến thể Light CAD) giữ nguyên 100% vị trí bố cục cũ`):
  - Định nghĩa bộ biến màu sạch theo ngôn ngữ `backsweep.com`:
    - Nền panel than chì lì: `#141518` / `#1b1d21` (thay xanh tím đậm `#0b1120` chói viền xanh neon).
    - Viền hairline tinh gọn: `rgba(255, 255, 255, 0.11)` và rãnh lõm nội bộ (`inset 0 1px 0 rgba(255,255,255,0.06), 0 2px 6px rgba(0,0,0,0.45)`).
    - Nút `.pendant-btn` kiểu phím bấm máy công nghiệp tactile (mặt nút nâng nhẹ, nhấn xuống lún `1px`, trạng thái `.active` dùng **vàng công nghiệp `#f5c518` chữ than đen `#111317`** cực rõ nét; giữ màu cảnh báo đỏ/xanh lá dịu chuẩn an toàn công nghiệp).
    - Typography: áp dụng `font-variant-numeric: tabular-nums` cho toàn bộ `#dock-hud`, `.hud-val`, `.label-3d`, và badge tải trọng `#top-bar` để số chạy mượt không rung lắc; tiêu đề ngắn dùng độ đậm cô đọng (`letter-spacing` chuẩn kỹ thuật).
    - Chế độ `body.theme-light-cad`: chuyển nền HUD/nhãn 3D/popover sang tông giấy bản vẽ kỹ thuật trắng xám sạch (`#f4f5f7` / mực `#181b20`) khi bấm nút 1 chạm Light CAD Sheet, vẫn đảm bảo độ tương phản WCAG ≥ 4.5:1.
- **Sửa (≤ 10 dòng/file):**
  - `index.html`: tải thêm `<link rel="stylesheet" href="/src/styles/industrial_theme.css">` sau `app.css` (và thêm Google Font `Barlow Condensed:wght@600;700;800` cho tiêu đề kỹ thuật).
- **Kiểm tra xong:** `npm run build` + kiểm tra CSS không đè hỏng `tablet.css` hoặc `saas.css`.

### [ ] Bước 6: Kiểm Thử Toàn Diện, Đo Hiệu Năng & Nghiệm Thu Cuối
- Chạy đầy đủ bộ kiểm định:
  - `npx vitest run` (toàn bộ ~65+ file test, yêu cầu xanh 100%).
  - `npm run architecture:gate` (xác nhận không vi phạm Physics Quarantine).
  - `npm run build` và `npm run check:dist` (xác nhận không rò rỉ dữ liệu hay kéo nhầm file trong `backsweep.com/`).
  - `npx playwright test e2e/layout.spec.js e2e/saas-accessibility.spec.js --project=fhd-1080p` (chứng minh KHÔNG làm lệch/che khuất bất kỳ nút bấm nào trên bố cục hiện có).
  - `./scripts/auto_check.ps1` (kiểm tra mọi file mới < 300 dòng, có `@purpose`, không key lộ).
- Cập nhật `auto_memory/CONTEXT.md`, `STATE.md`, đổi `PLAN.md` sang `DONE`, và chạy `./scripts/auto_log.ps1`.
- **KHÔNG tự `git push` hay deploy** khi chưa có lệnh cho phép từ Founder.
