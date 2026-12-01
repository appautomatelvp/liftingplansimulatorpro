# KẾ HOẠCH TRIỂN KHAI (PLAN) — TÁI CẤU TRÚC AN TOÀN ĐỢT 6 (WAVE 6: STRANGLER FIG)
> **Mục đích:** Tách mỏng file khủng long `src/sim/rigging/hook_pool.js` (`3.137` dòng, 64 hàm + 10 hằng số geometry dùng chung) xuống `< 250` dòng (**thực tế `182` dòng, giảm `-94,2%`**) theo kiến trúc Strangler Fig (`ADR-001` & `ADR-002`) thành 17 module chuyên trách + `index.js` (`78–246` dòng/file, `< 250`) đặt tại `src/sim/rigging/pool/`.
> **Trạng thái:** `DONE` (Đã hoàn tất 7/7 bước, nghiệm thu xanh 100% `architecture:gate`, `90/90` Vitest `518/518`, `vite build`, `check:dist` và Playwright `e2e/unified-physics.spec.js`).
> **Nhánh làm việc:** `feat/horizon-clouds` (đã tạo backup an toàn `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-203601122026 (test - refactor-wave6-hook-pool).zip`).

---

## 1. GIẢ ĐỊNH ĐÃ CHỌN & KẾT QUẢ QUÉT PHỤ THUỘC TRƯỚC KHI TÁCH
- **Kiểm tra bài test đọc thẳng mã nguồn `hook_pool.js`:** Đã quét toàn bộ `test/` và `e2e/` → **0 bài test** đọc chuỗi mã nguồn tĩnh của `src/sim/rigging/hook_pool.js` (toàn bộ kiểm chứng qua hành vi 3D/vật lý thật).
- **Kiểm tra `window.*` trong `hook_pool.js`:** Không gán mới `window.*`, chỉ đọc `window.getDynamicSlingMaterial` khi dựng xem trước thư viện cáp vải.
- **Kiểm tra chéo toàn bộ `src/sim/` (33 hàm + 6 hằng số geometry được file khác gọi trực tiếp):**
  - **6 hằng số geometry dùng chung** được `src/sim/rigging/draw_update.js` đọc trực tiếp: `CHAIN_LINK_GEO`, `CHAIN_NOMINAL_PITCH`, `WIRE_SEG_GEO`, `ROUND_SEG_GEO`, `WEB_SEG_GEO`, `GROMMET_SEG_GEO` → bắt buộc giữ nguyên ở top-level `hook_pool.js` bằng cách khởi tạo 1 lần từ `GFX.HookPoolModules.createSharedSlingGeometries(THREE)`.
  - **33 hàm được các file khác gọi chéo:**
    - `telemetry.js`: `createForgedCraneHookGroup`
    - `state.js`: `buildHookAndRiggingPool`
    - `cargo/specialty_meshes.js`, `cargo/meshes/BeamHardwareDressing.js`, `cargo/shell_rebuild.js`, `library/core.js`: `createBossRingGeometry`, `buildHardwareMesh`, `buildSlingLibraryPreviewMesh`
    - `physics/beams_seed.js`, `physics/hoist_contacts.js`, `physics/footprint_rig.js`, `physics/cables_break.js`, `physics/step_engine.js`: `hardwareCrownOffset`, `wireEyeFerruleExit`, `chainTopAssemblyLength`, `chainEndPathInset`, `slingEyeScaleFromMeta`, `pushOutOfCargoShellWorld`, `cargoShellTopWorldY`, `cargoLocalFromWorld`, `cargoWorldFromLocal`, `cargoWrapSolid`, `cargoRoofAtXZ`, `pushPointClear`, `ropeTautness`, `tensionQuaternion`, `pathLeaveArrive`
    - `rigging/draw_update.js`: `hardwareTubeRadius`, `wireEyeFerruleExit`, `chainEndLinkTubeRadius`, `chainTopAssemblyLength`, `pushOutOfCargoShellLocal`, `endSolidId`, `cargoLocalFromWorld`, `cargoWorldFromLocal`, `cargoWrapSolid`, `cargoRoofAtXZ`, `pushPointClear`, `ropeSkip`, `routeRopeAroundCargo`, `routeRopeAroundBeams`, `fitPathToFixedLength`, `polylineLength`, `solveDrapedRopePath`, `buildBrokenStubHangPath`, `tensionQuaternion`, `smoothSlingPolyline`, `resampleSlingPath`.
- **Tái sử dụng đúng cầu nối sạch của Đợt 1–5 (KHÔNG đụng `[LOCK-05]` `src/sim/manifest.js`):**
  1. Đặt toàn bộ 17 module con (`85–235` dòng/file, mở đầu `// @purpose: ...`) tại `src/sim/rigging/pool/*.js`.
  2. Gom xuất qua `src/sim/rigging/pool/index.js` và thêm đúng **+1 dòng** `export * as HookPoolModules from '../sim/rigging/pool/index.js';` vào `src/graphics/index.js` → cả trình duyệt Vite (`boot.js`) lẫn Vitest (`sim_test_harness.js`) tự nhận `GFX.HookPoolModules`.
  3. **Tối ưu 60 FPS (Zero-Allocation Hot Path):** Các hàm toán học thuần (`hardwareCrownOffset`, `tensionQuaternion`, `polylineLength`, `smoothSlingPolyline`, `resampleSlingPath`...) truyền trực tiếp tham số gốc; các hàm cần context dùng chung 1 object `_hookPoolDeps` khởi tạo 1 lần (với getter cho các biến `let` có thể bị gán lại như `hookAssemblyGroup`, `cargoRootGroup`, `spreaderRootGroup`, `hookPlumbLine`, `cogDropLine`, `activeCargoVisual`) để **không cấp phát rác mỗi khung hình 60 FPS**.

## 2. RỦI RO & PHÒNG NGỪA
- **Ba hàm lớn nội bộ vượt ngưỡng 230–277 dòng:**
  - `buildHookAndRiggingPool` (231 dòng): chuyển gọn vào `HookBlockAndPoolBuilder.js` (~225 dòng), tận dụng các helper đã tách ở `ForgedHookAndCheeks.js` và trả/gán tường minh các biến shared scope (`hookAssemblyGroup`, `hookPlumbLine`, `cargoRootGroup`, `cogIndicatorGroup`, `cogDropLine`, `spreaderRootGroup`, `padEyeMeshes`, `hwMeshes`, `sling3DPool`, `hoistRopeL`, `hoistRopeR`, `hoistFalls`).
  - `buildHardwareMesh` (277 dòng): chia đôi tự nhiên thành `buildShackleHardwareGroup` (Bow Shackle G-2130 + D-Shackle G-2150 trong `HardwareOffsetsAndShackles.js`) và `buildHardwareMesh` (móc mắt, móc xoay, master link, tăng đơ, cóc kẹp cáp, bu-lông mắt, khuyên cáp, ống ép, load cell, kẹp tôn, móc clevis trong `HardwareHooksAndClamps.js`) — cả 2 file `< 205` dòng.
  - `pushOutOfCargoShellLocal` (242 dòng): chia đôi thành `CargoShellLocalPushSpecials.js` (bồn áp lực + 3 cổ ống + gối yên, Open Top có/không bạt, Flat Rack + kiện OOG, ISO Tank/cuộn thép) và `CargoShellPushAndTopY.js` (điều phối + xe buýt/du thuyền/hộp bo cạnh + `pushOutOfCargoShellWorld` + `cargoShellTopWorldY`) — cả 2 file `< 200` dòng.
- **Bảo toàn hằng số Geometry dùng chung cho `draw_update.js`:** Khởi tạo đúng 1 lần lúc load file `hook_pool.js` (`const _hookPoolGeo = GFX.HookPoolModules.createSharedSlingGeometries(THREE);`) và destructure nguyên 10 hằng số (`CHAIN_LINK_GEO`, `WIRE_SEG_GEO`, ...) ở top-level `hook_pool.js` để không tốn thêm VRAM/GPU và không gãy bất kỳ tham chiếu nào từ `draw_update.js`.

## 3. PHẠM VI MVP & BỔ SUNG SAU
- **MVP (Làm trong Đợt 6 này):** Rút mỏng trọn bộ `src/sim/rigging/hook_pool.js` (`3.137` → `~145` dòng) qua 7 bước lát mỏng an toàn, giữ 100% hình học 3D, vật liệu PBR, pool tái sử dụng mesh và thuật toán dẫn tuyến/võng cáp, nghiệm thu xanh 100% Vitest + `architecture:gate` + `vite build` + `check:dist` + Playwright.
- **BỔ SUNG SAU (Không làm trong Đợt 6):** Các file khủng long còn lại ở tầng `rigging/draw_update.js` và `physics/*` (`step_engine.js`, `beams_seed.js`, `hoist_contacts.js`, `prelift_reset.js`) để sang các đợt tiếp theo.

---

## 4. RÀNG BUỘC AN TOÀN TUYỆT ĐỐI (ZERO-REGRESSION)
- **100% Behavior Preservation:** Không thay đổi hình dáng 3D, kích thước, màu sắc PBR, pool mesh hay đường cong võng/bọc vỏ kiện hàng của móc cẩu, ma ní, dây cáp, xích, cáp vải.
- **CẤM ĐỤNG `[LOCK-01..06]`:** Tuyệt đối không sửa `src/core/physics-world/*`, `src/core/standards/*`, `src/core/*` (`[LOCK-03]`), `firestore.rules`, `src/sim/manifest.js` + 6 shim, `src/utils/firestoreSanitize.js`, `src/utils/localDataStore.js`, `src/seo/mini_tools_engine.js`, `test/seo_mini_tools.test.js`.
- **Giữ nguyên Physics Quarantine:** Cấm import DOM/Three.js vào `src/core/`.
- **Mỗi bước = 1 commit sạch** và bắt buộc đo số dòng `< 250` + chạy `npm run architecture:gate` + `npx vitest run` (`90/90` file, `518/518` tests) xanh 100% mới sang bước kế tiếp.

---

## 5. BẢNG TỔNG HỢP LỘ TRÌNH 7 BƯỚC LÁT MỎNG (STRANGLER FIG WAVE 6)

| Bước | File mới / sửa (`< 250` dòng/file) | Hàm / Hằng số di chuyển | `hook_pool.js` Trước → Sau |
|---|---|---|---|
| **Bước 1** | `src/sim/rigging/pool/ForgedHookAndCheeks.js` (~195 dòng)<br>`src/sim/rigging/pool/HookBlockAndPoolBuilder.js` (~230 dòng)<br>`src/sim/rigging/pool/index.js` + `src/graphics/index.js` (+1 dòng) | `createVariableTubeGeometry`, `createForgedCraneHookGroup`, `createHookCheekPlateGeometry`, `createOvalMasterLink`, `createBoredLugGeometry`, `createBossRingGeometry`, `createDraggablePadEye`, `buildHookAndRiggingPool` | **3.137 → ~2.690 dòng** |
| **Bước 2** | `src/sim/rigging/pool/HardwareOffsetsAndShackles.js` (~185 dòng)<br>`src/sim/rigging/pool/HardwareHooksAndClamps.js` (~195 dòng) | `hardwareCrownOffset`, `hardwareTubeRadius`, `wireEyeFerruleExit`, `masterLinkHookBearingInset`, `chainEndLinkTubeRadius`, `chainTopAssemblyLength`, `chainEndPathInset`, `slingEyeScaleFromMeta`, `buildShackleHardwareGroup`, `buildHardwareMesh` | **~2.690 → ~2.360 dòng** |
| **Bước 3** | `src/sim/rigging/pool/SlingStrandAndEndHardware.js` (~215 dòng)<br>`src/sim/rigging/pool/SlingLibraryPreviewBuilder.js` (~180 dòng) | `createHelicalWireStrandGeometry`, `createRoundSlingWrinkleGeometry`, `createChainEndHardwareGroup`, `createRoundSlingTagGroup`, `createGrommetSeizingEyeGroup`, `createSlingEyeTerminationGroup`, `createWebEyeSleeveGroup`, `createInlineTurnbuckleGroup`, `buildSlingLibraryPreviewMesh` | **~2.360 → ~1.965 dòng** |
| **Bước 4** | `src/sim/rigging/pool/SharedSlingGeometries.js` (~145 dòng)<br>`src/sim/rigging/pool/ArticulatedSlingPoolFactory.js` (~85 dòng) | `mergeBufferGeometries`, `createGrommetDoubleStrandGeometry`, `createOvalChainLinkGroup`, `createSharedSlingGeometries` (`StadiumCurve`, `CHAIN_LINK_*`, `WIRE/ROUND/WEB/GROMMET_SEG_GEO`), `createArticulated3DSling` | **~1.965 → ~1.840 dòng** |
| **Bước 5** | `src/sim/rigging/pool/CargoShellLocalPushSpecials.js` (~190 dòng)<br>`src/sim/rigging/pool/CargoShellPushAndTopY.js` (~165 dòng) | `releaseLocalBox`, `pushOutOfCargoShellLocal` (tách nhánh đặc biệt bồn/OT/FR/tank + nhánh chung), `pushOutOfCargoShellWorld`, `cargoShellTopWorldY` | **~1.840 → ~1.515 dòng** |
| **Bước 6** | `src/sim/rigging/pool/CargoWrapSolidAndRoof.js` (~225 dòng)<br>`src/sim/rigging/pool/RopeClearanceAndWrap.js` (~180 dòng)<br>`src/sim/rigging/pool/RopeCargoAndBeamRouting.js` (~170 dòng) | `releaseBox`, `releaseCapsule`, `releaseSphere`, `endSolidId`, `cargoLocalFromWorld`, `cargoWorldFromLocal`, `cargoWrapSolid`, `cargoLocalRoofY`, `cargoRoofAtXZ`, `liftRopeOntoCargoRoof`, `pushPointClear`, `chordNeedsRoofDrape`, `ropeSkip`, `keepRopeClear`, `settleRope`, `seedTautCornerWrap`, `routeRopeAroundCargo`, `routeRopeAroundBeams`, `trimRopeLength` | **~1.515 → ~920 dòng** |
| **Bước 7** | `src/sim/rigging/pool/RopeLengthAndBendSolver.js` (~195 dòng)<br>`src/sim/rigging/pool/SoftRopeSurfaceDrape.js` (~200 dòng)<br>`src/sim/rigging/pool/DrapedRopePathSolver.js` (~195 dòng)<br>`src/sim/rigging/pool/CatenaryAndPolylineUtils.js` (~235 dòng) | `fitPathToFixedLength`, `resamplePolyline`, `ropeTautness`, `polylineLength`, `ropeMinBendRadius`, `enforceMinBendRadius`, `ejectFromCargoSolid`, `seedSurfaceDrape`, `settleSoftRope`, `solveDrapedRopePath`, `slingPathPoints`, `buildBrokenStubHangPath`, `trueCatenaryPoints`, `catenaryPoints`, `tensionQuaternion`, `pathLeaveArrive`, `restRopeOnCargo`, `smoothSlingPolyline`, `resampleSlingPath` | **~920 → ~145 dòng (`< 250`!)** |

---

## 6. CHI TIẾT TỪNG BƯỚC & CHỐT KIỂM CHỨNG

### Bước 1: Dựng cầu nối `GFX.HookPoolModules` + Tách Cụm Móc Cẩu, Má Puly, Pad-Eye & `buildHookAndRiggingPool`
- [x] **Tạo mới:** `src/sim/rigging/pool/ForgedHookAndCheeks.js` (`238` dòng), `src/sim/rigging/pool/HookBlockAndPoolBuilder.js` (`233` dòng), `src/sim/rigging/pool/index.js`.
- [x] **Sửa:** `src/graphics/index.js` (+1 dòng `export * as HookPoolModules`), `src/sim/rigging/hook_pool.js` (dựng túi `_hookPoolDeps` + wrapper mỏng Bước 1).
- [x] **CẤM đụng:** Toàn bộ `[LOCK-01..06]`.
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 1 (`af1d290`).

### Bước 2: Tách Thông số Khóa nối & Bộ dựng 3D Ma ní, Móc, Tăng đơ, Kẹp tôn (`buildHardwareMesh`)
- [x] **Tạo mới:** `src/sim/rigging/pool/HardwareOffsetsAndShackles.js` (`160` dòng), `src/sim/rigging/pool/HardwareHooksAndClamps.js` (`169` dòng).
- [x] **Sửa:** `src/sim/rigging/pool/index.js`, `src/sim/rigging/hook_pool.js`.
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 2 (`1d44a84`).

### Bước 3: Tách Hình học Sợi Cáp / Đầu Khóa Cáp & Bộ Xem trước Thư viện Sling
- [x] **Tạo mới:** `src/sim/rigging/pool/SlingStrandAndEndHardware.js` (`222` dòng), `src/sim/rigging/pool/SlingLibraryPreviewBuilder.js` (`138` dòng).
- [x] **Sửa:** `src/sim/rigging/pool/index.js`, `src/sim/rigging/hook_pool.js`.
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 3 (`8c27c02`).

### Bước 4: Tách Hằng số Geometry Dùng Chung (`CHAIN_LINK_GEO`, `WIRE_SEG_GEO`, ...) & `createArticulated3DSling`
- [x] **Tạo mới:** `src/sim/rigging/pool/SharedSlingGeometries.js` (`119` dòng), `src/sim/rigging/pool/ArticulatedSlingPoolFactory.js` (`78` dòng).
- [x] **Sửa:** `src/sim/rigging/pool/index.js`, `src/sim/rigging/hook_pool.js` (destructure nguyên 10 hằng số geometry dùng chung cho `draw_update.js`).
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 4 (`76c1724`).

### Bước 5: Tách Bộ Đẩy Cáp Khỏi Vỏ Kiện Hàng 3D (`pushOutOfCargoShellLocal/World` & `cargoShellTopWorldY`)
- [x] **Tạo mới:** `src/sim/rigging/pool/CargoShellLocalPushSpecials.js` (`216` dòng), `src/sim/rigging/pool/CargoShellPushAndTopY.js` (`129` dòng).
- [x] **Sửa:** `src/sim/rigging/pool/index.js`, `src/sim/rigging/hook_pool.js`.
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 5 (`56dc4c6`).

### Bước 6: Tách Hình Khối Bọc Kiện, Nóc Kiện Hàng & Dẫn Tuyến Cáp Quanh Hàng/Dầm
- [x] **Tạo mới:** `src/sim/rigging/pool/CargoWrapSolidAndRoof.js` (`232` dòng), `src/sim/rigging/pool/RopeClearanceAndWrap.js` (`246` dòng), `src/sim/rigging/pool/RopeCargoAndBeamRouting.js` (`168` dòng).
- [x] **Sửa:** `src/sim/rigging/pool/index.js`, `src/sim/rigging/hook_pool.js`.
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 6 (`72c23f4`).

### Bước 7: Tách Bộ Giải Chiều Dài Cố Định, Cáp Võng Catenary, Rũ Bề Mặt & Dây Đứt + Nghiệm thu cuối Đợt 6
- [x] **Tạo mới:** `src/sim/rigging/pool/RopeLengthAndBendSolver.js` (`212` dòng), `src/sim/rigging/pool/SoftRopeSurfaceDrape.js` (`194` dòng), `src/sim/rigging/pool/DrapedRopePathSolver.js` (`198` dòng), `src/sim/rigging/pool/CatenaryAndPolylineUtils.js` (`221` dòng).
- [x] **Sửa:** `src/sim/rigging/pool/index.js` (`111` dòng), `src/sim/rigging/hook_pool.js` (rút gọn còn **`182` dòng `< 250` — thoát hẳn danh sách `⚠️>300`!**), commit Bước 7 (`99259bb`).
- [x] **Nghiệm thu cuối Đợt 6 (chạy tuần tự, không chạy song song Vitest + Playwright):**
  1. Kiểm tra số dòng 100% file trong `src/sim/rigging/pool/` (18 file, `78–246` dòng) và `src/sim/rigging/hook_pool.js` (`182` dòng) đều `< 250` dòng.
  2. `npm run architecture:gate` — PASSED.
  3. `npx vitest run` (`90/90` file, `518/518` tests xanh 100%).
  4. `npm run build` (13 trang) & `npm run check:dist` — PASSED.
  5. `npx playwright test e2e/unified-physics.spec.js --project=fhd-1080p` — PASSED.
  6. Cập nhật `auto_memory/PLAN.md` (`DONE`), `auto_memory/CONTEXT.md` (`<= 80` dòng), `STATE.md`, chạy `./scripts/auto_log.ps1` và `./scripts/auto_check.ps1`.
