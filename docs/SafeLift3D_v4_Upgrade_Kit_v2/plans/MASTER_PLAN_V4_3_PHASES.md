# KẾ HOẠCH ĐẠI TU TỔNG THỂ SAFELIFT3D V4.0 (3 PHA TRÊN NỀN V3.4 STABLE `main`)

> **Nền tảng khởi đầu:** Nhánh `main` đã hoàn tất **SafeLift3D 3.4** (10 Họ · 35 Mã ISO · 46 `.glb` v8, Khung OHF `20/40/45ft`, `FlatRackWallAnimator` giữ thớt 20ft + bật ngược khi cấn hàng, `AutoBeamLengthPolicy`, `DynamicSlopeWedge3D`, Demo 60 FPS, Cẩm nang 23 kiện lọc 10 họ, đã dọn 27 file chết).
> **Phạm vi 3 Pha (1B):** Thực thi trong **1 Repo duy nhất**, tách chunk riêng cho `/studio/`. Không làm lại bất kỳ hạng mục nào đã xong ở v3.2–v3.4.
> **Mở khóa được duyệt (2A):** Được mở có kiểm soát đúng 2 file `[LOCK-01]` (`RiggingMultibodyBridge.js`, `RiggingCompoundColliders.js`) cho Pha 2 & Pha 3; **khóa cứng `[LOCK-02..06]`**.

---

## PHA 1 (v4.0): ĐẠI TU UI/UX TOÀN BỘ POPUP, MODAL & MENU ĐIỀU KHIỂN 3D
**Mục tiêu:** Làm mới hoàn toàn trải nghiệm điều khiển 3D theo `docs/v4_upgrade_kit/specs/ui_ux_popup_overhaul_spec.md` — gọn gàng, đồng bộ tông màu công nghiệp, nút/input vừa khít nội dung, không che lấp vật thể 3D, sạch song ngữ VI/EN 100%. **0 chạm `[LOCKED]` ở Pha 1.**

### Bước 1.1 — Xây dựng Hệ Thống Token Popup Thống Nhất (`src/styles/unified_popup_system.css`)
- Tạo `src/styles/unified_popup_system.css` (`<= 240` dòng) chuẩn hóa chung cho mọi modal, floating card, popover và nút bấm trong `/app/` (hỗ trợ cả Dark Studio lẫn Light CAD):
  - Quy chuẩn `max-width` cho từng loại popup (Modal Thư viện `<= 840px`, Wizard `<= 680px`, Popover `<= 300px`, Inspector `<= 340px`).
  - Lưới gọn 4 cột cho nhóm `L / W / H / Mass`, nút bấm `height: 30–34px`, `width: fit-content`, khoảng đệm đồng nhất.

### Bước 1.2 — Đại tu Modal Thư Viện & Nhập Khối 3D (Sửa triệt để lỗi trong `image_445b66.png`)
- Rà soát và tinh gọn giao diện modal 3D Custom/Library trong `app/index.html`, `src/sim/library/core.js`, `src/sim/library/modules/Custom3DLibraryExport.js`, `src/sim/library/modules/AssemblyPartsUiRenderer.js`:
  - Chuyển sang bố cục **2 cột Split-Pane gọn (`max-width: 840px`, `max-height: 82vh`)** — luôn chừa không gian nhìn thấy vùng 3D chính.
  - Đổi 3 nút Tab thành thanh Tab pill nhỏ gọn vừa nội dung; ẩn thẻ kỹ thuật `(alias)` trùng lặp khỏi danh sách hiển thị người dùng.
  - Gom `Length L`, `Width W`, `Height H`, `Load (t)` thành **1 hàng lưới 4 cột nhỏ gọn** (`<= 110px/ô`), tuyệt đối không kéo dài hết màn hình.
  - Chỉnh khung Preview 3D bên phải sang tỷ lệ cân đối (`aspect-ratio: 4/3`, `min-height: 280px`) + tự động gọi **Frustum Auto-Fit** khi nạp `.glb/.obj/.stl` để nhìn trọn 100% vật thể (không bị zoom sát cắt mất hình).
  - Thêm gợi ý phân loại thông minh (`Kiện hàng` vs `Phụ kiện treo` như ma ní/móc) tránh nhầm ma ní thành kiện hàng `3.78m`.

### Bước 1.3 — Chuẩn Hóa Toàn Bộ Popover, Gear Inspector, Wizard & Song Ngữ 100%
- Kiểm toán và đồng bộ theo `unified_popup_system.css`:
  - Các dropdown thanh đỉnh (`Camera`, `Hiển thị`, `Đồ họa`, `Hồ sơ & Chuẩn`, `Hệ thống`): bố cục lưới 2 cột gọn, `max-width <= 300px`, không che khuất khu vực trung tâm kiện hàng.
  - Thanh dock đáy (`#bottom-dock-bar`) & popover `⋯ Thêm`: chuẩn hóa độ cao đồng đều, nút vừa nội dung.
  - Bảng **Gear Editor / Sling Inspector** nổi & **Plan Wizard**: thu gọn khoảng thừa, gom thông số theo cặp 2 cột.
  - **Sạch song ngữ VI/EN 100%:** Bổ sung đầy đủ các chuỗi còn thiếu vào `src/sim/session/presets/UiDict*.js` (diệt sạch `Cao H (m)`, `Đang chọn...`, `Đã tối ưu vỏ ngoài...` lọt khi chuyển sang EN).
- **Cổng nghiệm thu Pha 1:** Chạy đủ 6 Cổng Kiểm Chứng + bài test Playwright tự động đo kích thước ô nhập (`<= 240px`), nút (`<= 260px`), bề rộng Modal (`<= 900px`), tỷ lệ Preview 3D (`<= 2.2`) và 0 lọt tiếng Việt ở chế độ EN.

---

## PHA 2 (v4.1): XƯỞNG HIỆU CHỈNH `/studio/` (5 TRẠM) & CHUẨN LẮP GHÉP LEGO (`MODEL.GLB + MANIFEST.JSON`)
**Mục tiêu:** Tận dụng phôi `.glb` thô từ Neon/AI (0 đồng chi phí mua model) biến thành tài sản cơ khí chuẩn SI, có đủ vật liệu cơ học, collider ghép, cổng nối `PORT_*` 0mm xuyên thép và test vật lý sống trước khi đưa vào `/app/`.

### Bước 2.1 — Lõi Dữ Liệu Chuẩn Lego (`src/core/AssetManifestSchema.js` & `PortCompatibilityEngine.js`)
- Tạo `src/core/AssetManifestSchema.js` (`<= 220` dòng, khớp `docs/v4_upgrade_kit/specs/asset-manifest.schema.json`): validate/serialize cặp `model.glb + manifest.json`.
- Tạo `src/core/PortCompatibilityEngine.js` (`<= 200` dòng, thuần SI): kiểm tra ghép nối `MALE/FEMALE`, loại khớp cơ khí, dung sai chốt–lỗ `pinDiaMm + 1 <= holeDiaMm`, kiểm tra WLL và tính tiếp xúc bề mặt thép–thép $r_A + r_B$.

### Bước 2.2 — Route `/studio/` Tách Chunk Độc Lập & 5 Trạm Hiệu Chỉnh
- Thêm entry `studio/index.html` vào `vite.config.js` (Vite tách chunk riêng — **0 KB thêm vào `/app/`**; bảo vệ truy cập qua Firebase Auth).
- Thiết kế giao diện `/studio/` theo đúng `unified_popup_system.css` (bố cục 3 phần: Trái thanh 5 trạm gọn `320px`, Giữa sân khấu 3D rộng thoáng, Phải thuộc tính gọn) và tạo 5 module (`<= 240` dòng/file trong `src/studio/`):
  1. **Trạm 1 (`StudioDatumAndMeshStation.js`):** Nạp `.glb` từ Neon/máy, xoay trục `±90°`, **1-Dimension Master Scale** (nhập 1 kích thước thật → tự scale 3 trục SI), auto-origin (`bottom_center` cho Cargo, `top_bearing_point` cho Rigging Gear), kiểm đếm tam giác/Draw Calls, nút `mergeGeometries` + gỡ vết bẩn/rỉ giả AI.
  2. **Trạm 2 (`StudioMaterialStrengthStation.js`):** Click mesh con gán thẻ vật liệu kỹ thuật (`forged_steel`, `sheet_steel`/`dent_*`, `brittle_part`/`fragile_*` + `F_break`, `wood`, `rubber`, `webbing`) — đồng bộ tức thì PBR + thông số độ bền vật lý.
  3. **Trạm 3 (`StudioColliderCogStation.js`):** Tự động gợi ý khối va chạm ghép `COLLIDER_*` (`Box/Cylinder/Capsule`) bán trong suốt + kéo chỉnh bằng `TransformControls`; nhập Mass & đặt quả cầu CoG 3 trục.
  4. **Trạm 4 (`StudioPortProtocolStation.js`):** Click raycast lên vỏ 3D gắn `PORT_*`, chỉnh hướng lực, khai báo `type`, `gender`, `bearingRadiusMm`, `pinDiaMm/holeDiaMm`, `wllT` + vòng thử lắp ghép 0mm xuyên.
  5. **Trạm 5 (`StudioLiveTestAndPublish.js`):** Nút **"⚡ Treo thử & Thả rơi thử"** chạy sống trên `UnifiedPhysicsRuntime.js` (Rapier3D + XPBD) ngay trong Studio; kiểm tra pass bất biến vật lý rồi xuất cặp **`asset.glb + manifest.json`** (tải về, lưu `IndexedDB` local, hoặc đẩy vào thư viện `/app/`).

### Bước 2.3 — Bộ Nạp Tài Sản Manifest Trong `/app/` (`ManifestAssetRuntimeLoader.js`)
- Tạo `src/graphics/ManifestAssetRuntimeLoader.js` (`<= 220` dòng) và nối vào `RiggingCompoundColliders.js` (`[LOCK-01]` mở có kiểm soát): tự dựng compound collider, gắn `PORT_*` 0mm xuyên và kích hoạt `dent_*`/`fragile_*` cho mọi tài sản xuất từ `/studio/`.
- Cung cấp đường dẫn thay thế trung tính cho các model phụ kiện cũ (`crosby_shackle.glb` / `modulift_spreader.glb`) thông qua `NeutralBrandAliases.js` khi có asset mới từ Studio.
- **Cổng nghiệm thu Pha 2:** Chạy đủ 6 Cổng Kiểm Chứng + test Playwright luồng 5 trạm `/studio/` + xác minh bundle `/app/` không phình.

---

## PHA 3 (v4.2): ĐỒ HỌA SIÊU THỰC THÍCH ỨNG GPU & VẬT LÝ THẬT AAA 100%
**Mục tiêu:** Đạt ngưỡng chân thực tối đa trên WebGL2 trong khi giữ vững 60 FPS trên laptop iGPU (`3A`) và xóa sạch diễn hoạt giả.

### Bước 3.1 — Đồ Họa Siêu Thực Thích Ứng GPU (`src/graphics/AaaPostAndHdriRig.js`)
- **HDRI Cảng biển thực tế (PMREM Cached):** Nâng cấp bản đồ phản chiếu IBL môi trường cảng biển thực tế (tận dụng `_proceduralEnvCache` đã có để chuyển cảnh Demo vẫn `0 ms` khựng).
- **Sợi vải thật (`sheen`):** Nâng cấp `PBRMaterialFactory.js` dùng `MeshPhysicalMaterial` (`sheen: 0.75`, `sheenRoughness: 0.65`) cho Cáp vải bẹ & Cáp vải tròn.
- **Hậu kỳ Chọn lọc (`EffectComposer`):** Thêm `GTAOPass`/`SSAOPass` nhẹ (đổ bóng khe kẽ mắt xích/gầm hàng) + `UnrealBloomPass` nhẹ (chỉ phát sáng tia lửa cắt cáp & đèn pha đêm).
- **Chính sách GPU Adaptive (3A):** iGPU mặc định `High` 60 FPS (HDRI + Contact Shadow + `sheen`, tắt SSAO/Bloom); bật đầy đủ ở `Ultra` và `Demo`; `PerformanceOptimizer.js` tự hạ bậc nếu FPS `< 45` liên tục `> 2.0 s`.

### Bước 3.2 — Diệt 100% Diễn Hoạt Giả: Lực Thật Rapier3D + XPBD
- **3D & Vật lý thật cho Kiểu buộc (GĐ 3):** Tạo `src/rigging/RealHitchAndGear3D.js` (`<= 230` dòng): vẽ khối 3D thật cho **Pa-lăng xích kéo tay**, **Miếng lót góc** ốp cạnh hàng, quỹ đạo dây quấn vòng **Choker / Basket** thật; nối giảm bền cạnh sắc $D/d$ vào `XpbdLoadPublisher.js` / `DynamicRuptureHandler.js`.
- **Hành trình A→B & Dây mồi Tagline bằng Lực Thật (GĐ 4):** Nâng cấp `LiftMission3DVisualizer.js` & `LiftMissionUiController.js`: cho phép **tự thêm/sửa/xóa Waypoints (X, Y, Z, Yaw°)**; điều khiển trực tiếp `phy.hookTarget` kéo móc thật trong Rapier3D (hàng lắc quán tính thật) và áp dụng **lực ghìm đơn phương thật của Dây mồi Tagline** lên góc kiện để khử lắc & xoay đúng `Yaw°`.
- **2 Móc Cẩu Thật — Dual-Hook Tandem & Upending (GĐ 5):** Mở có kiểm soát `[LOCK-01]` `RiggingMultibodyBridge.js` thêm `hook_block_2` độc lập + RopeJoints tới tai cẩu đuôi; nối `DualHook3DVisualizer.js` chạy nâng song song & **Upending `0°→90°`** trên chính kiện hàng thật đang mở.

### Bước 3.3 — Ma Sát Khô/Ướt, Biến Dạng Móp Tôn + Vỡ Mảnh 6-DOF + Âm Thanh CC0 & Luật PDF Free (4A)
- **Ma sát Cặp Vật Liệu (`src/core/MaterialFrictionMatrix.js`):** Nối bảng ma sát 6 cặp khô/mưa ướt (`rain > 5 mm/h`) vào `UnifiedEnvironmentSync.js` và collider Rapier3D.
- **Biến dạng Móp Tôn & Trầy Sơn (`src/rigging/DynamicMeshDentingEngine.js`):** Tự `subdivide` nhẹ lưới `dent_*` nếu quá thưa; khi va chạm `v_closing >= 0.45 m/s` chia biến dạng theo $\sigma_y$ ($lpha_A, lpha_B$), đẩy đỉnh lưới lõm + gờ phồng + trầy sơn `vertexColors` + `computeVertexNormals()`; dán **`3D Impact Decal`** nứt/lõm lên sàn bê tông/tôn hầm tàu, lún thực đà gỗ/đất mềm; bấm `↺ Reset` khôi phục 100% từ `origPositions`.
- **Âm thanh Vật lý CC0 (`src/sim/PhysicsImpactAudio.js`):** Tổng hợp thuần Web Audio theo vật liệu & động năng (thép va đập trầm, gỗ gãy răng rắc, xích kim loại, cáp rít trước đứt).
- **Khóa Luật PDF Free có Watermark (4A):** Kiểm chứng `RiskAssessmentReport.js` & luồng xuất PDF: gói `free` xuất được PDF đầy đủ thông số nhưng luôn gắn Watermark chéo `SafeLift3D Community` và khóa đổi logo công ty; `pro`/`enterprise` gỡ sạch watermark.
- **Cổng nghiệm thu Pha 3 (Final Gate):** Chạy xanh 100% toàn bộ 6 Cổng Kiểm Chứng + `test/golden_physics_invariants.test.js` + `e2e/safelift3d_v4_aaa.spec.js`.
