# KẾ HOẠCH TRIỂN KHAI (PLAN) — TÁI CẤU TRÚC AN TOÀN ĐỢT 2 (WAVE 2: STRANGLER FIG)
> **Mục đích:** Tách mỏng file khủng long `src/sim/library/reconstruction_export.js` (`2.149` dòng) xuống `< 250` dòng theo kiến trúc Strangler Fig (`ADR-001` & `ADR-002`) thành các module chuyên trách `< 250` dòng/file tại `src/sim/library/modules/`.
> **Trạng thái:** `DONE` (Đã hoàn tất 6/6 bước ngày 2026-12-01 — `reconstruction_export.js` giảm từ `2.149` → `158` dòng `< 250`, toàn bộ 14 file con trong `src/sim/library/modules/` đều `67–217` dòng `< 250`; `90/90` Vitest `518/518` tests, `architecture:gate`, `vite build`, `check:dist` và Playwright `unified-physics` xanh 100%).
> **Nhánh làm việc:** `feat/horizon-clouds` (đã tạo backup an toàn `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-180401122026 (test - refactor-wave2-reconstruction-export).zip`).

---

## 1. GIẢ ĐỊNH ĐÃ CHỌN & CƠ CHẾ KẾT NỐI KHÔNG ĐỤNG `[LOCK-05]` (`src/sim/manifest.js`)
- `src/sim/manifest.js` (`[LOCK-05]`) nối 28 file `src/sim/` vào cùng 1 closure (`new Function(...)`) nên không thể đặt câu lệnh ES `import` trực tiếp trong `reconstruction_export.js`.
- **Tái sử dụng đúng cầu nối đã kiểm chứng thành công ở Đợt 1:**
  1. Tạo các module ES con `< 250` dòng tại `src/sim/library/modules/*.js` (mỗi file mở đầu bằng `// @purpose: ...`, nhận tường minh `{ THREE, state, phy, camRt, ... }` qua tham số).
  2. Gom xuất qua `src/sim/library/modules/index.js` (`~30` dòng) và thêm đúng 1 dòng `export * as LibraryModules from '../sim/library/modules/index.js';` trong `src/graphics/index.js` → cả `src/app/boot.js` (trình duyệt Vite) lẫn `test/sim_test_harness.js` (Vitest) tự nhận `GFX.LibraryModules` mà **KHÔNG cần sửa `src/sim/manifest.js`**.
  3. Gom các biến trạng thái camera/vòng lặp (`prevFollowWorldPos`, `camCinema`, `_uiNdc`, `simAccumulator`, 11 vector nháp `_camV1.._camPan`) vào 1 túi trạng thái `camRt` tạo một lần trong `reconstruction_export.js` → vừa **không cấp phát object mới trong vòng lặp 60 FPS** (đúng luật 3D 8B.4), vừa an toàn tuyệt đối khi nhiều phiên test Vitest chạy song song.
  4. Giữ lại đầy đủ các hàm wrapper mỏng và gán `window.*` trong `src/sim/library/reconstruction_export.js` (`~185` dòng `< 250`) để mọi file khác gọi vào không bị `undefined` hay circular dependency.

## 2. RỦI RO ĐÃ PHÁT HIỆN & CÁCH PHÒNG NGỪA
- **2 bài test hồi quy đọc thẳng mã nguồn `reconstruction_export.js`:** Quét toàn bộ `test/` phát hiện `test/jobsite_lashing_follow_regression.test.js` (dòng 155–158) và `test/v2_ux_dunnage_ruler_regression.test.js` (dòng 98–101) đang `fs.readFileSync('src/sim/library/reconstruction_export.js')` để kiểm tra logic `Camera Follow` và `cf.angleBlend` (cả 2 file test này KHÔNG nằm trong `[LOCKED]`).
  - **Cách xử lý trung thực & không gian lận:** Ở **Bước 5 & Bước 6** khi chuyển hàm camera thật sang `CameraManualAndAngles.js`, `CameraBehaviorModes.js` và `CameraFollowSystem.js`, cập nhật 2 dòng đọc nguồn trong 2 bài test hồi quy này để đọc trực tiếp các module camera mới tách (nhằm tiếp tục kiểm chứng đúng code sống đang chạy).
- **Chạm ngưỡng 250 dòng/file:** Mỗi bước tách tối đa 2–3 module với định mức `75–225` dòng/file (dư biên an toàn trước trần 250 dòng); đo tự động số dòng mọi file trước khi chạy Vitest ở từng bước.

## 3. PHẠM VI MVP & BỔ SUNG SAU
- **MVP (Làm trong Đợt 2 này):** Tách trọn bộ 48 hàm trong `src/sim/library/reconstruction_export.js` (`2.149` → `~185` dòng) qua 6 bước lát mỏng an toàn, giữ 100% hành vi hiện có, nghiệm thu xanh 100% Vitest + `architecture:gate` + `vite build` + `check:dist` + Playwright.
- **BỔ SUNG SAU (Không làm trong Đợt 2):** Tách các file phình còn lại (`step_engine.js`, `draw_update.js`, `beams_seed.js`, `hoist_contacts.js`) sẽ để sang Đợt 3 sau khi Đợt 2 ổn định.

---

## 4. RÀNG BUỘC AN TOÀN TUYỆT ĐỐI (ZERO-REGRESSION)
- **100% Behavior Preservation:** Không đổi hành vi dựng 3D từ ảnh 2D, tổ hợp 3D, xuất OBJ, lưu `localStorage`, Replay, Camera Follow/Cinema, thước đo cao độ hay vòng lặp `animate()`.
- **CẤM ĐỤNG `[LOCK-01..06]`:** Tuyệt đối không sửa `src/core/physics-world/*`, `src/core/standards/*`, `src/core/*` (`[LOCK-03]`), `firestore.rules`, `src/sim/manifest.js` + 6 shim, `src/utils/firestoreSanitize.js`, `src/utils/localDataStore.js`, `src/seo/mini_tools_engine.js`, `test/seo_mini_tools.test.js`.
- **Giữ nguyên Physics Quarantine:** Cấm import DOM/Three.js vào `src/core/`.
- **Mỗi bước = 1 commit sạch** và bắt buộc chạy `npm run architecture:gate` + `npx vitest run` (`90/90` file, `518/518` tests) xanh 100% mới sang bước kế tiếp.

---

## 5. BẢNG TỔNG HỢP LỘ TRÌNH 6 BƯỚC LÁT MỎNG (STRANGLER FIG WAVE 2)

| Bước | File mới / sửa | Hàm di chuyển | `reconstruction_export.js` Trước → Sau |
|---|---|---|---|
| **Bước 1** | `src/sim/library/modules/Image2DTo3DReconstructor.js` (~175 dòng)<br>`src/sim/library/modules/Custom3DLibraryExport.js` (~195 dòng)<br>`src/sim/library/modules/index.js` + `src/graphics/index.js` (+1 dòng) | `drawDefaultSampleSilhouetteAndExtrude`, `handle2DImageUploadFor3D`, `rebuild3DFromUploadedImage`, `runAIVision3DReconstruction`, `showPendingGroupInPreview`, `savePendingCustom3DToLibrary`, `downloadTextFile`, `exportCurrentActive3DToOBJ` | **2.149 → ~1.825 dòng** |
| **Bước 2** | `src/sim/library/modules/AssemblyPartsPreview.js` (~155 dòng)<br>`src/sim/library/modules/AssemblyPartsUiRenderer.js` (~215 dòng) | `buildAssemblyPartMesh`, `updateAssembly3DPreview`, `renderAssemblyPartsUI`, `saveAssemblyToLibraryAndSim` | **~1.825 → ~1.515 dòng** |
| **Bước 3** | `src/sim/library/modules/CustomAssetsAndStudioState.js` (~190 dòng)<br>`src/sim/library/modules/ReplayAndResizeLoop.js` (~75 dòng) | `saveCustomAssetsToLocalStorage`, `restoreCustomAssetsFromLocalStorage`, `switchStudioMode`, `calibratedWeight`, `setDimAndCoG`, `onWindowResize`, `pushReplaySample`, `stepReplay`, `easeInOutCubic` | **~1.515 → ~1.300 dòng** |
| **Bước 4** | `src/sim/library/modules/CameraUiSafeFrame.js` (~215 dòng)<br>`src/sim/library/modules/CameraHeroPoseController.js` (~195 dòng) | `invalidateUiSafeNdcCache`, `computeUiSafeNdcCenter`, `getUiSafeNdcCenter`, `applyUiSafePanNow`, `reframeAutoToUiSafeCenter`, `panVectorToPlaceWorldAtNdc`, `getCinematicFocusWorld`, `ensureCameraFollowState`, `bakeCameraLockedOffset`, `getHeroCameraOffset`, `computeCinematicHeroPose`, `frameCinematicHeroShot` | **~1.300 → ~930 dòng** |
| **Bước 5** | `src/sim/library/modules/CameraManualAndAngles.js` (~150 dòng)<br>`src/sim/library/modules/CameraBehaviorModes.js` (~110 dòng)<br>`src/sim/library/modules/CameraFocusAndCinema.js` (~205 dòng)<br>+ cập nhật đường dẫn đọc nguồn tại `test/v2_ux_dunnage_ruler_regression.test.js` & `test/jobsite_lashing_follow_regression.test.js` | `bootstrapCameraFollow`, `takeManualCameraControl`, `markCameraViewSettled`, `cycleCargoAngleShot`, `bakeCinematicHoldAngle`, `seedFlycamFromView`, `setCameraBehavior`, `resolveCameraFocusKind`, `getActivityCameraFocusWorld`, `startCinematicFocusSubject`, `setCameraFocusOverride`, `startCinematicUiFrame`, `updateCameraCinema` | **~930 → ~535 dòng** |
| **Bước 6** | `src/sim/library/modules/CameraFollowSystem.js` (~220 dòng)<br>`src/sim/library/modules/MainAnimationLoop.js` (~175 dòng) | `getCameraFollowTargetWorld`, `centerCameraOnFollowTarget`, `ensureUiPanBias`, `refreshUiPanBias`, `updateCameraFollowSystem`, `animate` | **~535 → ~185 dòng (`< 250`!)** |

---

## 6. CHI TIẾT TỪNG BƯỚC & CHỐT KIỂM CHỨNG

### Bước 1: Dựng cầu nối `GFX.LibraryModules` + Tách cụm Dựng 3D từ Ảnh 2D & Xuất OBJ
- [x] **Tạo mới:** `src/sim/library/modules/Image2DTo3DReconstructor.js` (`< 195` dòng), `src/sim/library/modules/Custom3DLibraryExport.js` (`< 210` dòng), `src/sim/library/modules/index.js`.
- [x] **Sửa:** `src/graphics/index.js` (+1 dòng `export * as LibraryModules`), `src/sim/library/reconstruction_export.js` (thay dòng `6–364` bằng wrapper mỏng).
- [x] **CẤM đụng:** Toàn bộ `[LOCK-01..06]`.
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 1.

### Bước 2: Tách cụm Tổ hợp Khối 3D & Giao diện Bảng Danh sách Chi tiết
- [x] **Tạo mới:** `src/sim/library/modules/AssemblyPartsPreview.js` (`< 175` dòng) và `src/sim/library/modules/AssemblyPartsUiRenderer.js` (`< 230` dòng).
- [x] **Sửa:** `src/sim/library/modules/index.js`, `src/sim/library/reconstruction_export.js` (thay dòng `365–705` gốc bằng wrapper mỏng).
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 2.

### Bước 3: Tách cụm Lưu Tài sản Tùy chỉnh, Hiệu chuẩn Khối lượng & Vòng lặp Replay/Resize
- [x] **Tạo mới:** `src/sim/library/modules/CustomAssetsAndStudioState.js` (`< 210` dòng) và `src/sim/library/modules/ReplayAndResizeLoop.js` (`< 95` dòng).
- [x] **Sửa:** `src/sim/library/modules/index.js`, `src/sim/library/reconstruction_export.js` (thay dòng `706–930` gốc bằng wrapper mỏng + khởi tạo `camRt`).
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 3.

### Bước 4: Tách cụm Khung An toàn UI (Safe NDC) & Tư thế Camera Hero
- [x] **Tạo mới:** `src/sim/library/modules/CameraUiSafeFrame.js` (`< 230` dòng) và `src/sim/library/modules/CameraHeroPoseController.js` (`< 215` dòng).
- [x] **Sửa:** `src/sim/library/modules/index.js`, `src/sim/library/reconstruction_export.js` (thay 12 hàm Safe NDC + Hero Pose bằng wrapper mỏng, giữ đầy đủ `window.invalidateUiSafeNdcCache`, `window.getUiSafeNdcCenter`, `window.reframeAutoToUiSafeCenter`, `window.applyUiSafePanNow`, `window.frameCinematicHeroShot`, `window.playBootThirdsIntro`, `window.computeCinematicHeroPose`).
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 4.

### Bước 5: Tách cụm Chế độ Camera (Manual/Angle/Flycam) & Điều khiển Tiêu điểm Điện ảnh
- [x] **Tạo mới:** `src/sim/library/modules/CameraManualAndAngles.js` (`< 170` dòng), `src/sim/library/modules/CameraBehaviorModes.js` (`< 130` dòng), `src/sim/library/modules/CameraFocusAndCinema.js` (`< 225` dòng).
- [x] **Sửa:** `src/sim/library/modules/index.js`, `src/sim/library/reconstruction_export.js` (giữ đầy đủ wrapper & `window.setCameraBehavior`, `window.bakeCinematicHoldAngle`, `window.cycleCargoAngleShot`, `window.setCameraFocusOverride`, `window.startCinematicFocusSubject`, `window.startCinematicUiFrame`), và cập nhật đường dẫn đọc mã nguồn camera trong `test/v2_ux_dunnage_ruler_regression.test.js` + `test/jobsite_lashing_follow_regression.test.js` (chưa chạm phần Follow cho đến Bước 6 nếu cần đọc kết hợp).
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 5.

### Bước 6: Tách Hệ thống Bám Camera (`CameraFollowSystem`) & Vòng lặp Render Chính (`MainAnimationLoop`) + Nghiệm thu cuối Đợt 2
- [x] **Tạo mới:** `src/sim/library/modules/CameraFollowSystem.js` (`< 235` dòng) và `src/sim/library/modules/MainAnimationLoop.js` (`< 195` dòng).
- [x] **Sửa:** `src/sim/library/modules/index.js`, `src/sim/library/reconstruction_export.js` (gọn còn **`~185` dòng `< 250` — thoát khỏi `⚠️>300`!**), hoàn thiện đường dẫn đọc nguồn trong `test/jobsite_lashing_follow_regression.test.js` sang `CameraFollowSystem.js` + `CameraBehaviorModes.js`.
- [x] **Nghiệm thu cuối Đợt 2 (chạy tuần tự, không chạy song song Vitest + Playwright):**
  1. Kiểm tra số dòng 100% file trong `src/sim/library/modules/` và `src/sim/library/reconstruction_export.js` đều `< 250` dòng.
  2. `npm run architecture:gate`
  3. `npx vitest run` (`90/90` file, `518/518` tests xanh 100%)
  4. `npm run build` & `npm run check:dist`
  5. `npx playwright test e2e/unified-physics.spec.js --project=fhd-1080p`
  6. Cập nhật `auto_memory/PLAN.md` (`DONE`), `auto_memory/CONTEXT.md` (`<= 80` dòng), `STATE.md`, chạy `./scripts/auto_log.ps1` và `./scripts/auto_check.ps1`.
