# KẾ HOẠCH TRIỂN KHAI (PLAN) — TÁI CẤU TRÚC AN TOÀN ĐỢT 9 (WAVE 9: STRANGLER FIG)
> **Mục đích:** Tách mỏng file khủng long cuối cùng trên 1.500 dòng trong `src/` là `src/sim/scene.js` (`1.991` dòng, 25 hàm + các biến dùng chung & gán `window.*`) xuống `< 250` dòng (thực tế: **`106` dòng**, giảm **`-94,7%`**) theo kiến trúc Strangler Fig (`ADR-001` & `ADR-002`) thành 12 module chuyên trách + `index.js` (`< 250` dòng/file) đặt tại `src/sim/scene/`.
> **Trạng thái:** `DONE` (Đã hoàn tất 6/6 bước, xanh 100% `90/90` Vitest `518/518`, `architecture:gate`, `vite build`, `check:dist` & Playwright E2E).
> **Nhánh làm việc:** `feat/horizon-clouds` (đã tạo backup an toàn `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-223401122026 (test - refactor-wave9-scene).zip`).

---

## 1. GIẢ ĐỊNH ĐÃ CHỌN & KẾT QUẢ QUÉT PHỤ THUỘC TRƯỚC KHI TÁCH
- **Kiểm tra bài test đọc thẳng mã nguồn `src/sim/scene.js`:** Đã quét toàn bộ `test/` và `e2e/` → phát hiện **đúng 1 bài test** là `test/optimize_horizon_cargo_perf.test.js` (dòng 177–180) kiểm tra chuỗi `'if (count > 8000) return;'` trong `applyCADFeatureEdges` (file test này **không** nằm trong `[LOCK-01..06]`). Ở Bước 1 khi chuyển `applyCADFeatureEdges` sang `src/sim/scene/CadEdgesAndStudioEnv.js`, cập nhật đúng 1 dòng đường dẫn đọc file trong `test/optimize_horizon_cargo_perf.test.js` để bài test tiếp tục kiểm chứng đúng mã nguồn thật đang chạy (giống chuẩn Đợt 4 & Đợt 5).
- **Kiểm tra các hàm/biến dùng chung toàn `src/sim/` (11 hàm được nhiều file gọi trực tiếp):**
  - `initMaterials`, `initScene` (`state.js`), `getDynamicSlingMaterial` (`draw_update.js`, `SlingLibraryPreviewBuilder.js`, `window.getDynamicSlingMaterial`, `MATS.getDynamicSlingMaterial`).
  - `applyCADFeatureEdges` (9 file trong `cargo/`, `library/`, `session/`), `groundSurfaceY` (4 file `gear/`, `library/`), `supportY` (**23 file** trong `physics/`, `rigging/`, `dynamics.js`, `weather_fx.js`, `prelift_reset.js`), `supportNormal` (5 file `physics/`).
  - `buildWorld` (`prelift_reset.js`, `presets/`), `buildCraneVehicle` (6 file `library/`, `plan_wizard.js`, `session/`, `state.js`), `invalidateContainerHomePad` (`shell_rebuild.js`, `prelift_reset.js`), `updateCargoGroundAngleIndicator3D` (5 file `session/`, `telemetry.js`), `createLatticeBoomMesh` (`cargo/`, `library/`), `updateCraneKinematics` (`prelift_reset.js`, `telemetry.js`).
- **Giữ nguyên 100% các biến dùng chung ở shared scope (`state.js`) và `window.*`:**
  - Túi `_sceneDeps` khởi tạo 1 lần duy nhất trong `src/sim/scene.js` cung cấp getter/setter tới các biến shared scope (`scene`, `camera`, `renderer`, `sceneRenderer`, `envManager`, `pbrFactory`, `keyLight`, `fillLight`, `controls`, `prevFollowWorldPos`, `cameraFollowMarker`, `floorMesh`, `gridHelper`, `envDressing`, `waterMesh`, `dunnageGroup`, `craneVehicleGroup`, `craneDynamicParts`, `raycaster`, `mouse`, `dragPlane`, `cadEdgeObjects`, `pullCompassGroup`, `pullDirectionArrow`, `cargoGroundAngleGroup`, `cargoYawGizmoHandle`, `hookAssemblyGroup`, `customCraneMeshes`, `MATS`, `state`, `phy`, `THREE`, `GFX`, `L`) và túi nội bộ `_sceneRt` (`craneVehicleCache`, `groundAngleBadgeTexture`, `groundAngleBadgeCanvas`, `groundAngleParts`, `containerHomePadGroup`).
  - Giữ nguyên 100% các gán `window.*`: `window.pbrFactory`, `window.getDynamicSlingMaterial`, `MATS.getDynamicSlingMaterial`, `window.sceneRenderer`, `window.envManager`, `window._techGridFloor`, `window._cargoContactShadow`, cùng hook pre-warm `requestIdleCallback` / `load`.
- **Tái sử dụng đúng cầu nối sạch của Đợt 1–8 (KHÔNG đụng `[LOCK-05]` `src/sim/manifest.js`):**
  1. Đặt 12 module con (`90–225` dòng/file, mở đầu `// @purpose: ...`) tại `src/sim/scene/*.js`.
  2. Gom xuất qua `src/sim/scene/index.js` và thêm đúng **+1 dòng** `export * as SceneModules from '../sim/scene/index.js';` vào `src/graphics/index.js` → cả Vite (`boot.js`) lẫn Vitest (`sim_test_harness.js`) tự nhận `GFX.SceneModules`.
  3. **Zero-Allocation 60 FPS Hot Path:** `supportY`, `supportNormal`, `groundSurfaceY`, `updateCraneKinematics`, `updateCargoGroundAngleIndicator3D` đều dùng chung 1 object `_sceneDeps` duy nhất, không cấp phát object mới mỗi khung hình.

## 2. RỦI RO & PHÒNG NGỪA (KHỞI TẠO CẢNH 3D & THỨ TỰ BOOT)
- **Thứ tự boot nhạy cảm (`manifest.js`: `state.js` → `ui-layout.js` → `audio.js` → `scene.js` → `rigging/`...):** Giữ nguyên vị trí & phạm vi khai báo của tất cả 23 hàm wrapper mỏng trong `src/sim/scene.js`; `window.getDynamicSlingMaterial` và `MATS.getDynamicSlingMaterial` vẫn gán ngay lúc nạp module; `warmUpCraneModels` vẫn giữ đúng nhánh `requestIdleCallback` / `load`.
- **Chống file phình > 250 dòng ở 2 cụm lớn (`buildCraneVehicle` 357L & `buildCargoGroundAngleIndicator3D` + `update` 442L):**
  - Tách `buildCraneVehicle` thành `MobileAndCrawlerCraneBuilder.js` (~210L: xe cẩu lốp Liebherr LTM 1200 + cẩu xích LR 1300) và `CraneVehicleFactory.js` (~165L: `hook_only`, cầu trục Gantry, cẩu tùy chỉnh, cache & `warmUpCraneModels`).
  - Tách cụm thước đo góc mặt đất thành `GroundAngleIndicatorBuilder.js` (~215L: dựng thước đo góc 360° & vạch vàng/đỏ/heading) và `GroundAngleIndicatorUpdater.js` (~210L: texture nhãn trục/badge độ & cập nhật realtime theo góc xoay hàng).
- **Chống vòng lặp phụ thuộc (Acyclic DAG):** Các module trong `src/sim/scene/` chỉ gọi nhau 1 chiều hoặc qua `_sceneDeps` (không import chéo giữa `GroundAngleIndicatorBuilder` và `GroundAngleIndicatorUpdater`).

## 3. PHẠM VI MVP & BỔ SUNG SAU
- **MVP (Làm trong Đợt 9 này):** Rút mỏng trọn bộ `src/sim/scene.js` (`1.991` → `~135` dòng) qua 6 bước lát mỏng an toàn, giữ nguyên 100% khởi tạo cảnh 3D, GTA Sky/Dark Studio, sàn lưới, địa hình/đà kê, 4 loại cẩu 3D, thước đo góc mặt đất, động học cần cẩu & vật liệu PBR; nghiệm thu xanh 100% `90/90` Vitest (`518/518`), `architecture:gate`, `vite build`, `check:dist` và Playwright.
- **BỔ SUNG SAU (Không làm trong Đợt 9):** Các file còn lại `~1.000–1.500` dòng (`physics/step_engine.js`, `physics/hoist_contacts.js`, `rigging/draw_update.js`, `physics/footprint_rig.js`) để sang các đợt kế tiếp nếu Founder yêu cầu.

---

## 4. RÀNG BUỘC AN TOÀN TUYỆT ĐỐI (ZERO-REGRESSION)
- **100% Behavior Preservation:** Không thay đổi bất kỳ hành vi khởi tạo cảnh 3D, camera, ánh sáng GTA Sky/Dark Studio, sàn lưới, mô hình cẩu 3D, vật liệu PBR hay thứ tự boot nào.
- **CẤM ĐỤNG `[LOCK-01..06]`:** Tuyệt đối không sửa `src/core/physics-world/*`, `src/core/standards/*`, `src/core/*` (`[LOCK-03]`), `firestore.rules`, `src/sim/manifest.js` + 6 shim, `src/utils/firestoreSanitize.js`, `src/utils/localDataStore.js`, `src/seo/mini_tools_engine.js`, `test/seo_mini_tools.test.js`.
- **Giữ nguyên Physics Quarantine:** Cấm import DOM/Three.js vào `src/core/`.
- **Mỗi bước = 1 commit sạch** và bắt buộc đo số dòng `< 250` + chạy `npm run architecture:gate` + `npx vitest run` (`90/90` file, `518/518` tests) xanh 100% mới sang bước kế tiếp.

---

## 5. BẢNG TỔNG HỢP LỘ TRÌNH 6 BƯỚC LÁT MỎNG (STRANGLER FIG WAVE 9)

| Bước | File mới / sửa (`< 250` dòng/file) | Hàm di chuyển | `scene.js` Trước → Sau |
|---|---|---|---|
| **Bước 1** | `src/sim/scene/MaterialsAndSlingFactory.js` (~225 dòng)<br>`src/sim/scene/CadEdgesAndStudioEnv.js` (~90 dòng)<br>`src/sim/scene/index.js` + `src/graphics/index.js` (+1 dòng)<br>`test/optimize_horizon_cargo_perf.test.js` (1 dòng path) | `initMaterials`, `getDynamicSlingMaterial`, `applyCADFeatureEdges`, `createStudioEnvironmentMap` | **1.991 → ~1.715 dòng** |
| **Bước 2** | `src/sim/scene/SceneBootstrap.js` (~195 dòng)<br>`src/sim/scene/TerrainGeometryAndSupport.js` (~135 dòng) | `initScene`, `createCircularGroundGeometry`, `groundSurfaceY`, `supportY`, `supportNormal`, `boxCorners` | **~1.715 → ~1.415 dòng** |
| **Bước 3** | `src/sim/scene/WorldEnvironmentBuilder.js` (~175 dòng) | `SCENE_LABELS`, `GROUND_LABELS`, `buildWorld` | **~1.415 → ~1.255 dòng** |
| **Bước 4** | `src/sim/scene/MobileAndCrawlerCraneBuilder.js` (~210 dòng)<br>`src/sim/scene/CraneVehicleFactory.js` (~165 dòng) | `buildMobileTelescopicCrane`, `buildCrawlerCrane`, `buildGantryCrane`, `buildCraneVehicle`, `warmUpCraneModels` | **~1.255 → ~885 dòng** |
| **Bước 5** | `src/sim/scene/CraneBoomGeometryBuilders.js` (~135 dòng)<br>`src/sim/scene/CompassAndHomePadMarks.js` (~170 dòng) | `createTelescopicBoomMesh`, `createLatticeBoomMesh`, `buildPullDirectionCompass3D`, `isContainerFamilyCargo`, `invalidateContainerHomePad`, `ensureContainerHomePadGroup`, `updateContainerHomePadMarks` | **~885 → ~630 dòng** |
| **Bước 6** | `src/sim/scene/GroundAngleIndicatorBuilder.js` (~215 dòng)<br>`src/sim/scene/GroundAngleIndicatorUpdater.js` (~210 dòng)<br>`src/sim/scene/CraneKinematicsUpdater.js` (~135 dòng) | `buildCargoGroundAngleIndicator3D`, `makeAxisTagTexture`, `getGroundAngleBadgeTexture`, `updateCargoGroundAngleIndicator3D`, `updateCraneKinematics` | **~630 → ~135 dòng (`< 250`!)** |

---

## 6. CHI TIẾT TỪNG BƯỚC & CHỐT KIỂM CHỨNG

### Bước 1: Dựng cầu nối `GFX.SceneModules` + Tách Vật Liệu PBR, Dây Cáp EN 1492, Viền CAD & Môi Trường Studio (`b5d4caa`)
- [x] **Tạo mới:** `src/sim/scene/MaterialsAndSlingFactory.js` (`221` dòng), `src/sim/scene/CadEdgesAndStudioEnv.js` (`78` dòng), `src/sim/scene/index.js`.
- [x] **Sửa:** `src/graphics/index.js` (+1 dòng `export * as SceneModules`), `src/sim/scene.js` (dựng túi `_sceneDeps` zero-alloc + wrapper Bước 1 + giữ nguyên `window.getDynamicSlingMaterial` & `MATS.getDynamicSlingMaterial`), `test/optimize_horizon_cargo_perf.test.js` (cập nhật 1 dòng đọc `CadEdgesAndStudioEnv.js`).
- [x] **CẤM đụng:** Toàn bộ `[LOCK-01..06]`.
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 1 (`b5d4caa`).

### Bước 2: Tách Khởi Tạo Cảnh 3D (`initScene`) & Hình Học Mặt Sàn / Cao Độ Nâng Đỡ (`supportY` / `supportNormal`) (`9169db3`)
- [x] **Tạo mới:** `src/sim/scene/SceneBootstrap.js` (`201` dòng), `src/sim/scene/TerrainGeometryAndSupport.js` (`129` dòng).
- [x] **Sửa:** `src/sim/scene/index.js`, `src/sim/scene.js` (giữ nguyên toàn bộ khởi tạo `scene`, `camera`, `renderer`, `controls`, sự kiện chuột & Resize).
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 2 (`9169db3`).

### Bước 3: Tách Dựng Môi Trường, Preset Ánh Sáng/Trời VN & Đường Tâm Mặt Sàn (`buildWorld`) (`ac1a42e`)
- [x] **Tạo mới:** `src/sim/scene/WorldEnvironmentBuilder.js` (`175` dòng).
- [x] **Sửa:** `src/sim/scene/index.js`, `src/sim/scene.js`.
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 3 (`ac1a42e`).

### Bước 4: Tách Dựng 4 Loại Cần Cẩu 3D (`Mobile`, `Crawler`, `Gantry`, `Hook Only`, `Custom`) & Cache Pre-Warm (`248d138`)
- [x] **Tạo mới:** `src/sim/scene/MobileAndCrawlerCraneBuilder.js` (`227` dòng), `src/sim/scene/CraneVehicleFactory.js` (`166` dòng).
- [x] **Sửa:** `src/sim/scene/index.js`, `src/sim/scene.js` (giữ nguyên `craneVehicleCache` và hook `requestIdleCallback` / `load`).
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 4 (`248d138`).

### Bước 5: Tách Cần Ống Lồng/Cần Giàn, La Bàn Hướng Kéo & Vạch Vàng Chân Container (`HomePad`) (`0a0dce5`)
- [x] **Tạo mới:** `src/sim/scene/CraneBoomGeometryBuilders.js` (`122` dòng), `src/sim/scene/CompassAndHomePadMarks.js` (`165` dòng).
- [x] **Sửa:** `src/sim/scene/index.js`, `src/sim/scene.js`.
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 5 (`0a0dce5`).

### Bước 6: Tách Thước Đo Góc Mặt Đất 360° & Động Học Cần Cẩu (`updateCraneKinematics`) + Nghiệm Thu Cuối Đợt 9 (`0f09ad6`)
- [x] **Tạo mới:** `src/sim/scene/GroundAngleIndicatorBuilder.js` (`206` dòng), `src/sim/scene/GroundAngleIndicatorUpdater.js` (`211` dòng), `src/sim/scene/CraneKinematicsUpdater.js` (`125` dòng).
- [x] **Sửa:** `src/sim/scene/index.js` (`50` dòng), `src/sim/scene.js` (rút gọn còn **`106` dòng `< 250` — xóa sạch file khủng long cuối cùng trên 1.500 dòng!**).
- [x] **Nghiệm thu cuối Đợt 9 (chạy tuần tự, không chạy song song Vitest + Playwright):**
  1. Kiểm tra số dòng 100% file trong `src/sim/scene/` (13 file, `50–227` dòng) và `src/sim/scene.js` (`106` dòng) đều `< 250` dòng.
  2. `npm run architecture:gate` PASSED.
  3. `npx vitest run` (`90/90` file, `518/518` tests xanh 100%).
  4. `npm run build` (13 trang) & `npm run check:dist` PASSED.
  5. `npx playwright test e2e/unified-physics.spec.js --project=fhd-1080p` PASSED (`1/1`).
  6. Cập nhật `auto_memory/PLAN.md` (`DONE`), `auto_memory/CONTEXT.md` (`<= 80` dòng), `STATE.md`, chạy `./scripts/auto_log.ps1` và `./scripts/auto_check.ps1`.
