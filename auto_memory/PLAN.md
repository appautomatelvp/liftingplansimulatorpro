# KẾ HOẠCH TRIỂN KHAI (PLAN) — TÁI CẤU TRÚC AN TOÀN ĐỢT 8 (WAVE 8: STRANGLER FIG)
> **Mục đích:** Tách mỏng file khủng long vật lý đứt cáp `src/sim/physics/cables_break.js` (`1.594` dòng, 57 hàm + 16 gán `window.*`) xuống `< 250` dòng (thực tế: **`128` dòng**, giảm **`-92,0%`**) theo kiến trúc Strangler Fig (`ADR-001` & `ADR-002`) thành 9 module chuyên trách + `index.js` (`< 250` dòng/file) đặt tại `src/sim/physics/cables/`.
> **Trạng thái:** `DONE` (Đã hoàn tất 5/5 bước, xanh 100% `90/90` Vitest `518/518`, `architecture:gate`, `vite build`, `check:dist` & Playwright E2E).
> **Nhánh làm việc:** `feat/horizon-clouds` (đã tạo backup an toàn `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-220601122026 (test - refactor-wave8-cables-break).zip`).

---

## 1. GIẢ ĐỊNH ĐÃ CHỌN & KẾT QUẢ QUÉT PHỤ THUỘC TRƯỚC KHI TÁCH
- **Kiểm tra bài test đọc thẳng mã nguồn `cables_break.js`:** Đã quét toàn bộ `test/` và `e2e/` → **0 bài test** đọc chuỗi mã nguồn tĩnh của `src/sim/physics/cables_break.js` (toàn bộ 90 file Vitest / 518 tests kiểm chứng hành vi vật lý đứt cáp, giật quật XPBD và Rapier3D thực tế).
- **Kiểm tra `window.*` trong `cables_break.js`:** Có **16 gán `window.*`** (`cascadedTopOffsetY`, `cascadedSubBeamHalfSpan`, `autoSizeGearForLoad`, `evenTon`, `evenMm`, `slingSafetyFactor`, `relieveCableOverstretch`, `updateCableForceFlows`, `spawnCableForceFlow`, `syncCableForceFlowTriggers`, `hoistSpeedScaleFactor`, `cargoHoistRates`, `stsSpreaderHoistRates`, `hoistHoldSpeed`, `isHoistRising`, `isHoistLowering`) → **giữ nguyên 100%** ngay trong `cables_break.js`.
- **Kiểm tra chéo toàn bộ `src/sim/` (35+ hàm được file khác gọi trực tiếp):**
  - `step_engine.js`, `beams_seed.js`, `beams/*`, `hoist_contacts.js`, `footprint_rig.js`, `flatrack_payload.js`, `dynamics.js`: `cascadedTopOffsetY`, `effectiveSlingType`, `legRestLength`, `relieveCableOverstretch`, `legSwl`, `upperSwl`, `cableInvMass`, `solve3`, `upperAnchorWorld`, `initCableBreak`, `ensureCableBreakState`, `integrateBrokenCableStubs`, `releaseSnapImpulse`, `releaseRigForCableFailure`, `applyLostFrameBranchMoment`, `noteCableSnap`, `spawnSnapSparks`, `publishCableLoads`, `inertiaInverseAboutCog`, `alphaFromTorque`, `cargoHoistRates`, `hoistHoldSpeed`, `isHoistRising`, `isHoistLowering`.
  - `gear/editor.js`, `gear/modules/*`, `session/*`, `library/*`, `cargo/*`, `compliance.js`, `telemetry.js`, `state.js`: `autoSlingWll`, `evenTon`, `evenMm`, `autoSizeGearForLoad`, `relieveCableOverstretch`, `gearCableRecord`, `clearCableBreak`, `noteCableSnap`, `updateCableForceFlows`, `hoistSpeedScaleFactor`, `hoistHoldSpeed`, `placeLiftPoints`, `spreaderLocalAnchor`, `padEyeRingWorld`, `slingCrownWorld`, `lugEyeWorld`, `hasExplicitCableLength`.
- **Tái sử dụng đúng cầu nối sạch của Đợt 1–7 (KHÔNG đụng `[LOCK-05]` `src/sim/manifest.js`):**
  1. Đặt toàn bộ 9 module con (`135–220` dòng/file, mở đầu `// @purpose: ...`) tại `src/sim/physics/cables/*.js`.
  2. Gom xuất qua `src/sim/physics/cables/index.js` và thêm đúng **+1 dòng** `export * as CableBreakModules from '../sim/physics/cables/index.js';` vào `src/graphics/index.js` → cả trình duyệt Vite (`boot.js`) lẫn Vitest (`sim_test_harness.js`) tự nhận `GFX.CableBreakModules`.
  3. **Zero-Allocation 60 FPS Hot Path:** Khởi tạo đúng 1 túi getter `_cablesDeps` duy nhất trong `cables_break.js` (không tạo object mới trong vòng lặp 60 FPS / 20 substeps XPBD); các hàm toán học thuần (`solve3`, `evenTon`, `evenMm`, `slingSafetyFactor`, `cableInvMass`, `inertiaInverseAboutCog`, `applyInertiaInverse`, `alphaFromTorque`) truyền trực tiếp tham số gốc.

## 2. RỦI RO & PHÒNG NGỪA (VẬT LÝ ĐỨT CÁP NHẠY CẢM)
- **Tương tác Rapier3D (`UnifiedPhysicsRuntime` / `DynamicRuptureHandler`) & Hybrid Handover:** Giữ nguyên 100% thứ tự đánh dấu `broken = true`, gọi `initCableBreak`, `releaseSnapImpulse`, `releaseRigForCableFailure`, `applyLostFrameBranchMoment`, `noteCableSnap`, `checkTwinHalfDetachment` và mọi trường trạng thái trên `c.break` / `phy.breakHold` / `phy.shockFrames` / `phy.snapLog`.
- **Tránh file sát trần 250 dòng ở cụm xuất tải trọng (`publishXpbdLoads` 134L + `publishCableLoads` 103L):** Tách tách biệt `XpbdLoadPublisher.js` (`~150` dòng) và `CableLoadAndInertiaHoist.js` (`~205` dòng) thay vì dồn chung 237+ dòng vào 1 file.
- **Chống vòng lặp phụ thuộc (Acyclic DAG):** Sắp xếp 1 chiều tuyệt đối trong `src/sim/physics/cables/`:
  `LiftPointAnchorsAndSpecs` → `GearAutoSizingAndOverstretch` → `CableSwlAndStaticShares` → `CableBreakLifecycle` → `BrokenCableStubDynamics` → `CableSnapImpulseAndNotice` → `SnapSparksAndForceFlow` → `XpbdLoadPublisher` → `CableLoadAndInertiaHoist`.

## 3. PHẠM VI MVP & BỔ SUNG SAU
- **MVP (Làm trong Đợt 8 này):** Rút mỏng trọn bộ `src/sim/physics/cables_break.js` (`1.594` → `~140` dòng) qua 5 bước lát mỏng an toàn, giữ nguyên 100% vật lý đứt cáp, giật quật XPBD, tia lửa/dòng chảy lực, chia tải trọng, quán tính & tốc độ tời; nghiệm thu xanh 100% `90/90` Vitest (`518/518`), `architecture:gate`, `vite build`, `check:dist` và Playwright.
- **BỔ SUNG SAU (Không làm trong Đợt 8):** Các file lớn còn lại ở `physics/` (`step_engine.js`, `hoist_contacts.js`, `footprint_rig.js`) và `rigging/draw_update.js` để sang các đợt tiếp theo.

---

## 4. RÀNG BUỘC AN TOÀN TUYỆT ĐỐI (ZERO-REGRESSION)
- **100% Behavior Preservation:** Không thay đổi công thức, ngưỡng quá tải MBL, phản ứng đứt cáp, tốc độ tời hay tương tác với `DynamicRuptureHandler` / `UnifiedPhysicsRuntime` (Rapier3D).
- **CẤM ĐỤNG `[LOCK-01..06]`:** Tuyệt đối không sửa `src/core/physics-world/*`, `src/core/standards/*`, `src/core/*` (`[LOCK-03]`), `firestore.rules`, `src/sim/manifest.js` + 6 shim, `src/utils/firestoreSanitize.js`, `src/utils/localDataStore.js`, `src/seo/mini_tools_engine.js`, `test/seo_mini_tools.test.js`.
- **Giữ nguyên Physics Quarantine:** Cấm import DOM/Three.js vào `src/core/`.
- **Mỗi bước = 1 commit sạch** và bắt buộc đo số dòng `< 250` + chạy `npm run architecture:gate` + `npx vitest run` (`90/90` file, `518/518` tests) xanh 100% mới sang bước kế tiếp.

---

## 5. BẢNG TỔNG HỢP LỘ TRÌNH 5 BƯỚC LÁT MỎNG (STRANGLER FIG WAVE 8)

| Bước | File mới / sửa (`< 250` dòng/file) | Hàm di chuyển | `cables_break.js` Trước → Sau |
|---|---|---|---|
| **Bước 1** | `src/sim/physics/cables/LiftPointAnchorsAndSpecs.js` (~215 dòng)<br>`src/sim/physics/cables/GearAutoSizingAndOverstretch.js` (~215 dòng)<br>`src/sim/physics/cables/index.js` + `src/graphics/index.js` (+1 dòng) | `placeLiftPoints`, `spreaderLocalAnchor`, `slingAnchorWorld`, `padEyeRingWorld`, `cargoShackleScale`, `slingCrownWorld`, `lugEyeWorld`, `hasExplicitCableLength`, `cascadedSubBeamHalfSpan`, `cascadedTopOffsetY`, `effectiveSlingType`, `legRestLength`, `autoSlingWll`, `evenTon`, `evenMm`, `slingSafetyFactor`, `autoSizeGearForLoad`, `relieveCableOverstretch` | **1.594 → ~1.245 dòng** |
| **Bước 2** | `src/sim/physics/cables/CableSwlAndStaticShares.js` (~140 dòng)<br>`src/sim/physics/cables/CableBreakLifecycle.js` (~190 dòng) | `legSwl`, `upperSwl`, `activeUpperIndexes`, `cableInvMass`, `solve3`, `verticalShares`, `upperAnchorWorld`, `gearCableRecord`, `estimateCableMassKg`, `estimateCableSnapRecoil`, `initCableBreak`, `ensureCableBreakState`, `clearCableBreak` | **~1.245 → ~965 dòng** |
| **Bước 3** | `src/sim/physics/cables/BrokenCableStubDynamics.js` (~220 dòng)<br>`src/sim/physics/cables/CableSnapImpulseAndNotice.js` (~165 dòng) | `settleBrokenTipOnSolids`, `stepFreeRopeTip`, `applyHangingStubPull`, `integrateBrokenCableStubs`, `releaseSnapImpulse`, `releaseRigForCableFailure`, `applyLostFrameBranchMoment`, `noteCableSnap` | **~965 → ~625 dòng** |
| **Bước 4** | `src/sim/physics/cables/SnapSparksAndForceFlow.js` (~215 dòng) | `spawnSnapSparks`, `ensureForceFlowGroup`, `cableForcePathPoints`, `spawnCableForceFlow`, `updateCableForceFlows`, `syncCableForceFlowTriggers` | **~625 → ~435 dòng** |
| **Bước 5** | `src/sim/physics/cables/XpbdLoadPublisher.js` (~150 dòng)<br>`src/sim/physics/cables/CableLoadAndInertiaHoist.js` (~205 dòng) | `publishXpbdLoads`, `publishCableLoads`, `inertiaInverseAboutCog`, `applyInertiaInverse`, `alphaFromTorque`, `hoistSpeedScaleFactor`, `cargoHoistRates`, `winchSpeedForLoad`, `stsSpreaderHoistRates`, `hoistHoldSpeed`, `isHoistRising`, `isHoistLowering` | **~435 → ~140 dòng (`< 250`!)** |

---

## 6. CHI TIẾT TỪNG BƯỚC & CHỐT KIỂM CHỨNG

### Bước 1: Dựng cầu nối `GFX.CableBreakModules` + Tách Điểm Neo Lift Point, Khóa Nối Ma Ní & Tự Động Chọn Cỡ Thiết Bị (`5c6e069`)
- [x] **Tạo mới:** `src/sim/physics/cables/LiftPointAnchorsAndSpecs.js` (`191` dòng), `src/sim/physics/cables/GearAutoSizingAndOverstretch.js` (`189` dòng), `src/sim/physics/cables/index.js`.
- [x] **Sửa:** `src/graphics/index.js` (+1 dòng `export * as CableBreakModules`), `src/sim/physics/cables_break.js` (dựng túi `_cablesDeps` zero-alloc + wrapper mỏng Bước 1 + giữ nguyên 7 gán `window.*`).
- [x] **CẤM đụng:** Toàn bộ `[LOCK-01..06]`.
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 1 (`5c6e069`).

### Bước 2: Tách Tính SWL / Chia Tải Tĩnh & Vòng Đời Đứt Cáp (`initCableBreak` / `clearCableBreak`) (`0981f28`)
- [x] **Tạo mới:** `src/sim/physics/cables/CableSwlAndStaticShares.js` (`133` dòng), `src/sim/physics/cables/CableBreakLifecycle.js` (`176` dòng).
- [x] **Sửa:** `src/sim/physics/cables/index.js`, `src/sim/physics/cables_break.js`.
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 2 (`0981f28`).

### Bước 3: Tách Động Lực Học Đầu Dây Đứt Rơi/Quật XPBD & Xung Giải Phóng Khi Đứt Cáp (`3917e90`)
- [x] **Tạo mới:** `src/sim/physics/cables/BrokenCableStubDynamics.js` (`213` dòng), `src/sim/physics/cables/CableSnapImpulseAndNotice.js` (`162` dòng).
- [x] **Sửa:** `src/sim/physics/cables/index.js`, `src/sim/physics/cables_break.js`.
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 3 (`3917e90`).

### Bước 4: Tách Tia Lửa Đứt Cáp & Hiệu Ứng Dòng Chảy Lực Căng Trên Cáp (`e2d0f4b`)
- [x] **Tạo mới:** `src/sim/physics/cables/SnapSparksAndForceFlow.js` (`209` dòng).
- [x] **Sửa:** `src/sim/physics/cables/index.js`, `src/sim/physics/cables_break.js` (giữ nguyên 3 gán `window.*`).
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 4 (`e2d0f4b`).

### Bước 5: Tách Xuất Tải Trọng XPBD/Tĩnh, Quán Tính & Tốc Độ Tời + Nghiệm Thu Cuối Đợt 8 (`9827372`)
- [x] **Tạo mới:** `src/sim/physics/cables/XpbdLoadPublisher.js` (`142` dòng), `src/sim/physics/cables/CableLoadAndInertiaHoist.js` (`187` dòng).
- [x] **Sửa:** `src/sim/physics/cables/index.js` (`75` dòng), `src/sim/physics/cables_break.js` (rút gọn còn **`128` dòng `< 250` — thoát hẳn danh sách `⚠️>300`!**, giữ nguyên đủ 57 wrapper & 16 gán `window.*`).
- [x] **Nghiệm thu cuối Đợt 8 (chạy tuần tự, không chạy song song Vitest + Playwright):**
  1. Kiểm tra số dòng 100% file trong `src/sim/physics/cables/` (10 file, `75–213` dòng) và `src/sim/physics/cables_break.js` (`128` dòng) đều `< 250` dòng.
  2. `npm run architecture:gate` PASSED.
  3. `npx vitest run` (`90/90` file, `518/518` tests xanh 100%).
  4. `npm run build` (13 trang) & `npm run check:dist` PASSED.
  5. `npx playwright test e2e/unified-physics.spec.js --project=fhd-1080p` PASSED (`1/1`).
  6. Cập nhật `auto_memory/PLAN.md` (`DONE`), `auto_memory/CONTEXT.md` (`<= 80` dòng), `STATE.md`, chạy `./scripts/auto_log.ps1` và `./scripts/auto_check.ps1`.
