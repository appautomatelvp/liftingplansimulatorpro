# KẾ HOẠCH TRIỂN KHAI (PLAN) — TÁI CẤU TRÚC AN TOÀN ĐỢT 7 (WAVE 7: STRANGLER FIG)
> **Mục đích:** Tách mỏng file khủng long vật lý cuối cùng trên 3.000 dòng `src/sim/physics/beams_seed.js` (`3.005` dòng, 81 hàm + 29 gán `window.*`) xuống `< 250` dòng (**thực tế `186` dòng, giảm `-93,8%`**) theo kiến trúc Strangler Fig (`ADR-001` & `ADR-002`) thành 17 module chuyên trách + `index.js` (`73–237` dòng/file, `< 250`) đặt tại `src/sim/physics/beams/`.
> **Trạng thái:** `DONE` (Đã hoàn tất 8/8 bước, nghiệm thu xanh 100% `architecture:gate`, `90/90` Vitest `518/518`, `vite build`, `check:dist` và Playwright `e2e/unified-physics.spec.js`).
> **Nhánh làm việc:** `feat/horizon-clouds` (đã tạo backup an toàn `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-211301122026 (test - refactor-wave7-beams-seed).zip`).

---

## 1. GIẢ ĐỊNH ĐÃ CHỌN & KẾT QUẢ QUÉT PHỤ THUỘC TRƯỚC KHI TÁCH
- **Kiểm tra bài test đọc thẳng mã nguồn `beams_seed.js`:** Đã quét toàn bộ `test/` và `e2e/` → **0 bài test** đọc chuỗi mã nguồn tĩnh của `src/sim/physics/beams_seed.js` (toàn bộ 90 file Vitest / 518 tests kiểm chứng hành vi vật lý thực tế).
- **Kiểm tra `window.*` trong `beams_seed.js`:** Có **29 gán `window.*`** (`seatStsSpreaderToCargo`, `syncHookToRigTaut`, `ensureTwinCogMarkers`, `twinHalfLocalCog`, `twinOuterToCogLever`, `stsTwinCableMode`, `stsLegsGeometricallyTaut`, `cargoHasIntactLoadLegs`, `cargoAabbClearance`, `detachTwinHalfIfCut`, `checkTwinHalfDetachment`, `stepTwinFallenHalves`, `twinCableFlareTargetPitch`, `twinCableInnerBottomOutward`, `twinCableGeometricSep`, `twinCableFrictionParams`, `twinHalfPose`, `twinHalfMatrix`, `placeTwinHalfAboutOuterPivot`, `applyStsTwinCableFlareVisual`, `syncTwinCableLugsFromFlare`, `twinCableContactLocals`, `twinInnerBottomLocals`, `twinInnerBottomWorldMinY`, `twinPitchToPlantInner`, `clampTwinInnerToesPenetration`, `stepStsTwinCableFlare`, `clearStsTwinCableFlareState`, `twinTwentyLayout`) → **giữ nguyên 100%** ngay trong `beams_seed.js`.
- **Kiểm tra chéo toàn bộ `src/sim/` (36 hàm được file khác gọi trực tiếp):**
  - `step_engine.js`, `hoist_contacts.js`, `cables_break.js`, `footprint_rig.js`, `flatrack_payload.js`: `seedBeamsFromKinematic`, `attachWorld`, `appendUserCables`, `syncCableRest`, `applyBeamVisuals`, `seatStsSpreaderToCargo`, `cargoComNow`, `cableIsBroken`, `cargoHasIntactLoadLegs`, `cargoAabbClearance`, `basketUsesKinematicPose`, `stsTwinCableMode`, `ensureTwinCableFlareState`, `clearStsTwinCableFlareState`, `checkTwinHalfDetachment`, `applyStsTwinCableFlareVisual`, `syncTwinCableLugsFromFlare`, `kickEnd`, `endVelocity`, `solidRadius`, `beamCollisionRadius`, `calibrateBeamCollisionProxy`, `boxExit`, `depenetrateBeamFromCargo`, `contactLocals`, `runXpbdFrame`.
  - `rigging/hook_pool.js`, `rigging/draw_update.js`, `rigging/pool/*`: `lowerLegIsUnloadedByTopFailure`, `beamIsSuspended`, `beamCollisionRadius`, `segmentEnds`, `beamSegments`, `closestOnSegments`.
  - `gear/*`, `session/*`, `library/*`, `cargo/specialty_meshes.js`, `dynamics.js`, `telemetry.js`, `plan_wizard.js`, `state.js`: `seedBeamsFromKinematic`, `attachWorld`, `preserveOtherCables`, `placeExtraPicks`, `holdCableLengths`, `syncCableRest`, `applyBeamVisuals`, `seatStsSpreaderToCargo`, `syncHookToRigTaut`, `cargoComNow`, `cableIsBroken`, `cargoAabbClearance`, `stsTwinCableMode`, `ensureTwinCogMarkers`, `clearStsTwinCableFlareState`, `applyStsTwinCableFlareVisual`, `syncTwinCableLugsFromFlare`.
- **Tái sử dụng đúng cầu nối sạch của Đợt 1–6 (KHÔNG đụng `[LOCK-05]` `src/sim/manifest.js`):**
  1. Đặt toàn bộ 17 module con (`85–235` dòng/file, mở đầu `// @purpose: ...`) tại `src/sim/physics/beams/*.js`.
  2. Gom xuất qua `src/sim/physics/beams/index.js` và thêm đúng **+1 dòng** `export * as BeamPhysicsModules from '../sim/physics/beams/index.js';` vào `src/graphics/index.js` → cả trình duyệt Vite (`boot.js`) lẫn Vitest (`sim_test_harness.js`) tự nhận `GFX.BeamPhysicsModules`.
  3. **Zero-Allocation 60 FPS Hot Path:** Khởi tạo đúng 1 túi getter `_beamsDeps` duy nhất trong `beams_seed.js` (không tạo object mới trong vòng lặp 60 FPS / 20 substeps XPBD); các hàm thuần toán học truyền trực tiếp tham số gốc.

## 2. RỦI RO & PHÒNG NGỪA (VẬT LÝ NHẠY CẢM)
- **Hàm lõi `runXpbdFrame` dài 560 dòng (dòng 2303–2862):** Tách tuyến tính theo đúng **3 pha tự nhiên nguyên bản** không đổi 1 dòng thứ tự tính toán:
  1. `XpbdSubstepIntegrator.js`: Tích phân động lực học `cargo`/`beams` + bộ giải cáp Split-Impulse 8 pass (`stepXpbdSubstepBodiesAndCables`).
  2. `XpbdGroundAndDamping.js`: Tiếp xúc mặt đất/đà kê 2 pass + `keepSolidsApart` + tích lũy `stepT` + `integrateBrokenCableStubs` + chống bật ngược + giảm chấn công nghiệp (`stepXpbdSubstepContactsAndDamping`).
  3. `XpbdFrameOrchestrator.js`: Điều phối vòng lặp `substeps` + hậu xử lý sau substep (STS Headblock/Twistlock, H-Beam Direct Coupling, `depenetrateBeamFromCargo`, Basket lực căng, `beamCompression`, OOG rơi Flat Rack, telemetry, `stepStructuralDeformation`, Twin Flare/Detachment, `RiggingPhysicsSolver.evaluate`).
- **Tương tác Rapier3D (`UnifiedPhysicsRuntime`) & Hybrid Handover (`normal_hoist` ↔ `dynamic_event`):** Không đổi bất kỳ tên biến `phy.*` (`phy.rigLive`, `phy.shockFrames`, `phy.groundClearance`, `phy.twinCableFlare`, `phy.structuralDeformation`, `phy.beamCompression`, `phy.solverMaxOverrun`, `phy.pendingImpact`...) hay thứ tự gọi `enforceStsSpreaderAsHeadblock` / `enforceStsDirectTwistlockCouple`.
- **Chống vòng lặp phụ thuộc (Acyclic DAG):** Sắp xếp rõ tầng phụ thuộc giữa các module trong `src/sim/physics/beams/`:
  `BeamSeedingAndAttach` → `BeamRestAndVisuals` → `HookTautSyncAndStateHelpers` → `StsYawAndTwinLayout` → `TwinHalfKinematicsAndReset` → `TwinHalfDetachmentPhysics` & `TwinFlareVisualAndContacts` → `StsTwinCableFlareStep` & `StsHeadblockAndTwistlock` → `CableEndComplianceAndBeamGeo` → `BeamSolidDepenetration` → `XpbdSubstepIntegrator` & `XpbdGroundAndDamping` → `StructuralDeformationStep` → `XpbdFrameOrchestrator`.

## 3. PHẠM VI MVP & BỔ SUNG SAU
- **MVP (Làm trong Đợt 7 này):** Rút mỏng trọn bộ `src/sim/physics/beams_seed.js` (`3.005` → `~195` dòng) qua 8 bước lát mỏng an toàn, giữ nguyên 100% vật lý XPBD, STS Direct/Cable/Twin-20ft, Basket, H-Beam, va chạm dầm-kiện, biến dạng kết cấu và tương tác Rapier3D; nghiệm thu xanh 100% `90/90` Vitest (`518/518`), `architecture:gate`, `vite build`, `check:dist` và Playwright.
- **BỔ SUNG SAU (Không làm trong Đợt 7):** Các file lớn còn lại (`rigging/draw_update.js`, `physics/step_engine.js`, `physics/hoist_contacts.js`, `physics/cables_break.js`, `session/prelift_reset.js`) để sang các đợt tiếp theo.

---

## 4. RÀNG BUỘC AN TOÀN TUYỆT ĐỐI (ZERO-REGRESSION)
- **100% Behavior Preservation:** Không đổi công thức, hằng số vật lý, thứ tự tính toán, điều kiện biên hay tương tác giữa bộ giải cũ và `UnifiedPhysicsRuntime` (Rapier3D).
- **CẤM ĐỤNG `[LOCK-01..06]`:** Tuyệt đối không sửa `src/core/physics-world/*`, `src/core/standards/*`, `src/core/*` (`[LOCK-03]`), `firestore.rules`, `src/sim/manifest.js` + 6 shim, `src/utils/firestoreSanitize.js`, `src/utils/localDataStore.js`, `src/seo/mini_tools_engine.js`, `test/seo_mini_tools.test.js`.
- **Giữ nguyên Physics Quarantine:** Cấm import DOM/Three.js vào `src/core/`.
- **Mỗi bước = 1 commit sạch** và bắt buộc đo số dòng `< 250` + chạy `npm run architecture:gate` + `npx vitest run` (`90/90` file, `518/518` tests) xanh 100% mới sang bước kế tiếp.

---

## 5. BẢNG TỔNG HỢP LỘ TRÌNH 8 BƯỚC LÁT MỎNG (STRANGLER FIG WAVE 7)

| Bước | File mới / sửa (`< 250` dòng/file) | Hàm di chuyển | `beams_seed.js` Trước → Sau |
|---|---|---|---|
| **Bước 1** | `src/sim/physics/beams/BeamSeedingAndAttach.js` (~165 dòng)<br>`src/sim/physics/beams/BeamRestAndVisuals.js` (~105 dòng)<br>`src/sim/physics/beams/index.js` + `src/graphics/index.js` (+1 dòng) | `seedBeamsFromKinematic`, `attachWorld`, `preserveOtherCables`, `pickSpreaderPos`, `placeExtraPicks`, `appendUserCables`, `holdCableLengths`, `syncCableRest`, `applyBeamVisuals` | **3.005 → ~2.805 dòng** |
| **Bước 2** | `src/sim/physics/beams/StsSpreaderSeating.js` (~225 dòng)<br>`src/sim/physics/beams/HookTautSyncAndStateHelpers.js` (~215 dòng) | `seatStsSpreaderToCargo`, `syncHookToRigTaut`, `activeCogLocal`, `cargoComNow`, `writeCargoCom`, `spinQuat`, `cableIsBroken`, `cargoHasIntactLoadLegs`, `cargoAabbClearance`, `lowerLegIsUnloadedByTopFailure`, `basketUsesKinematicPose`, `beamIsSuspended` | **~2.805 → ~2.415 dòng** |
| **Bước 3** | `src/sim/physics/beams/StsYawAndTwinLayout.js` (~225 dòng)<br>`src/sim/physics/beams/TwinHalfKinematicsAndReset.js` (~145 dòng) | `stsLockedYawRad`, `softLockYawQuat`, `constrainStsSpreaderYaw`, `stsTwinCableMode`, `twinTwentyLayout`, `ensureTwinCableFlareState`, `twinHalfLocalCog`, `twinOuterToCogLever`, `twinCableFlareTargetPitch`, `makeTwinCogMarker`, `ensureTwinCogMarkers`, `clearTwinCogMarkers`, `twinCableInnerBottomOutward`, `twinCableGeometricSep`, `twinCableFrictionParams`, `twinHalfPose`, `twinHalfMatrix`, `placeTwinHalfAboutOuterPivot`, `resetStsTwinCableFlareVisual`, `clearStsTwinCableFlareState` | **~2.415 → ~2.100 dòng** |
| **Bước 4** | `src/sim/physics/beams/TwinHalfDetachmentPhysics.js` (~210 dòng)<br>`src/sim/physics/beams/TwinFlareVisualAndContacts.js` (~210 dòng) | `twinHalfLegIndices`, `twinHalfFullyCut`, `clearTwinFallenHalves`, `detachTwinHalfIfCut`, `checkTwinHalfDetachment`, `stepTwinFallenHalves`, `applyStsTwinCableFlareVisual`, `syncTwinCableLugsFromFlare`, `twinCableContactLocals`, `twinInnerBottomLocals`, `twinInnerBottomWorldMinY`, `twinPitchToPlantInner`, `stsLegsGeometricallyTaut`, `clampTwinInnerToesPenetration` | **~2.100 → ~1.730 dòng** |
| **Bước 5** | `src/sim/physics/beams/StsTwinCableFlareStep.js` (~200 dòng)<br>`src/sim/physics/beams/StsHeadblockAndTwistlock.js` (~225 dòng) | `stepStsTwinCableFlare`, `enforceStsSpreaderAsHeadblock`, `enforceStsDirectTwistlockCouple` | **~1.730 → ~1.355 dòng** |
| **Bước 6** | `src/sim/physics/beams/CableEndComplianceAndBeamGeo.js` (~205 dòng)<br>`src/sim/physics/beams/BeamSolidDepenetration.js` (~230 dòng)<br>`src/sim/physics/beams/CargoContactsAndBridleBalance.js` (~95 dòng) | `endCompliance`, `endCompliancePos`, `pushEnd`, `kickEnd`, `endVelocity`, `solidRadius`, `beamCollisionRadius`, `calibrateBeamCollisionProxy`, `beamAxis`, `segmentEnds`, `beamSegments`, `closestOnSegments`, `craneSolids`, `boxExit`, `stopClosing`, `shoveBody`, `beamContactSamples`, `depenetrateBeamFromCargo`, `keepSolidsApart`, `contactLocals`, `balanceBeamBridles` | **~1.355 → ~895 dòng** |
| **Bước 7** | `src/sim/physics/beams/XpbdSubstepIntegrator.js` (~220 dòng)<br>`src/sim/physics/beams/XpbdGroundAndDamping.js` (~195 dòng) | Pha tích phân cargo/beams + Split-Impulse cáp 8 pass (`stepXpbdSubstepBodiesAndCables`) & Pha tiếp xúc đất/đà kê + chống bật ngược + giảm chấn (`stepXpbdSubstepContactsAndDamping`) | **~895 → ~515 dòng** |
| **Bước 8** | `src/sim/physics/beams/XpbdFrameOrchestrator.js` (~225 dòng)<br>`src/sim/physics/beams/StructuralDeformationStep.js` (~155 dòng) | `runXpbdFrame` (điều phối vòng substep + hậu xử lý STS/H-Beam/Basket/OOG/Telemetry/RigSolver) & `stepStructuralDeformation` | **~515 → ~195 dòng (`< 250`!)** |

---

## 6. CHI TIẾT TỪNG BƯỚC & CHỐT KIỂM CHỨNG

### Bước 1: Dựng cầu nối `GFX.BeamPhysicsModules` + Tách Khởi tạo Dầm, Điểm Gắn, Cáp & Visual Dầm
- [x] **Tạo mới:** `src/sim/physics/beams/BeamSeedingAndAttach.js` (`183` dòng), `src/sim/physics/beams/BeamRestAndVisuals.js` (`80` dòng), `src/sim/physics/beams/index.js`.
- [x] **Sửa:** `src/graphics/index.js` (+1 dòng `export * as BeamPhysicsModules`), `src/sim/physics/beams_seed.js` (dựng túi `_beamsDeps` zero-alloc + wrapper mỏng Bước 1).
- [x] **CẤM đụng:** Toàn bộ `[LOCK-01..06]`.
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 1 (`f8f3f18`).

### Bước 2: Tách Hạ/Đặt Ngáng STS Lên Kiện & Đồng Bộ Móc Cẩu Căng Cáp + Helper Trạng Thái
- [x] **Tạo mới:** `src/sim/physics/beams/StsSpreaderSeating.js` (`223` dòng), `src/sim/physics/beams/HookTautSyncAndStateHelpers.js` (`203` dòng).
- [x] **Sửa:** `src/sim/physics/beams/index.js`, `src/sim/physics/beams_seed.js` (giữ nguyên `window.seatStsSpreaderToCargo` & `window.syncHookToRigTaut`).
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 2 (`4397b2f`).

### Bước 3: Tách Khóa Yaw STS, Bố Cục Twin-20ft, Marker CoG Đôi & Động Học Nửa Container
- [x] **Tạo mới:** `src/sim/physics/beams/StsYawAndTwinLayout.js` (`207` dòng), `src/sim/physics/beams/TwinHalfKinematicsAndReset.js` (`134` dòng).
- [x] **Sửa:** `src/sim/physics/beams/index.js`, `src/sim/physics/beams_seed.js`.
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 3 (`53d348c`).

### Bước 4: Tách Cơ Học Rơi Nửa Container Twin Khi Đứt Cáp & Đồng Bộ Tai Cẩu/Tiếp Xúc Twin
- [x] **Tạo mới:** `src/sim/physics/beams/TwinHalfDetachmentPhysics.js` (`200` dòng), `src/sim/physics/beams/TwinFlareVisualAndContacts.js` (`200` dòng).
- [x] **Sửa:** `src/sim/physics/beams/index.js`, `src/sim/physics/beams_seed.js`.
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 4 (`932cd0b`).

### Bước 5: Tách Bước Tách Góc Twin-Cable Flare, Headblock STS & Khớp Chốt Twistlock Trực Tiếp
- [x] **Tạo mới:** `src/sim/physics/beams/StsTwinCableFlareStep.js` (`187` dòng), `src/sim/physics/beams/StsHeadblockAndTwistlock.js` (`188` dòng).
- [x] **Sửa:** `src/sim/physics/beams/index.js`, `src/sim/physics/beams_seed.js` (giữ nguyên đủ 29 gán `window.*`).
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 5 (`2f9c435`).

### Bước 6: Tách Độ Mềm/Xung Đầu Dây, Hình Học Va Chạm Dầm, Đẩy Khỏi Xuyên Vật Thể & Điểm Tiếp Xúc Sàn
- [x] **Tạo mới:** `src/sim/physics/beams/CableEndComplianceAndBeamGeo.js` (`202` dòng), `src/sim/physics/beams/BeamSolidDepenetration.js` (`237` dòng), `src/sim/physics/beams/CargoContactsAndBridleBalance.js` (`73` dòng).
- [x] **Sửa:** `src/sim/physics/beams/index.js`, `src/sim/physics/beams_seed.js`.
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 6 (`414e2aa`).

### Bước 7: Tách Hai Pha Lõi Substep XPBD (Tích Phân + Split-Impulse Cáp & Tiếp Xúc Mặt Đất + Giảm Chấn)
- [x] **Tạo mới:** `src/sim/physics/beams/XpbdSubstepIntegrator.js` (`202` dòng), `src/sim/physics/beams/XpbdGroundAndDamping.js` (`176` dòng).
- [x] **Sửa:** `src/sim/physics/beams/index.js`, `src/sim/physics/beams_seed.js`.
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 7 (`2041fef`).

### Bước 8: Tách Điều Phối `runXpbdFrame` & Biến Dạng Kết Cấu + Nghiệm Thu Cuối Đợt 7
- [x] **Tạo mới:** `src/sim/physics/beams/XpbdFrameOrchestrator.js` (`210` dòng), `src/sim/physics/beams/StructuralDeformationStep.js` (`139` dòng).
- [x] **Sửa:** `src/sim/physics/beams/index.js` (`119` dòng), `src/sim/physics/beams_seed.js` (rút gọn còn **`186` dòng `< 250` — thoát hẳn danh sách `⚠️>300`!**), commit Bước 8 (`2858077`).
- [x] **Nghiệm thu cuối Đợt 7 (chạy tuần tự, không chạy song song Vitest + Playwright):**
  1. Kiểm tra số dòng 100% file trong `src/sim/physics/beams/` (18 file, `73–237` dòng) và `src/sim/physics/beams_seed.js` (`186` dòng) đều `< 250` dòng.
  2. `npm run architecture:gate` — PASSED.
  3. `npx vitest run` (`90/90` file, `518/518` tests xanh 100%).
  4. `npm run build` (13 trang) & `npm run check:dist` — PASSED.
  5. `npx playwright test e2e/unified-physics.spec.js --project=fhd-1080p` — PASSED.
  6. Cập nhật `auto_memory/PLAN.md` (`DONE`), `auto_memory/CONTEXT.md` (`<= 80` dòng), `STATE.md`, chạy `./scripts/auto_log.ps1` và `./scripts/auto_check.ps1`.
