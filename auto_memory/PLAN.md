# KẾ HOẠCH TRIỂN KHAI `[LENH_DONG_DOI_AI_WEB]` CHẶNG 2/3 — KHÓA LIỀN MẠCH CHUỖI CÁP – MA NÍ – TAI CẨU (`0.0 mm`) & TRIỆT TIÊU GIẬT NHÁY KHI CHẠY DEMO
STATUS: COMPLETED
BRANCH: `feat/safelift3d-natural-quay-cable-bearing-zero-jitter` (từ `4e23d81`, tiếp nối Chặng 1/3 `v9.6`)
QUY TẮC: Khóa cứng `[LOCK-01..06]` (`LOCK_DIFF_FILES = 0`), không sửa `.glb`/`.obj` (`106/106 calibrationHash`), giữ nguyên `DEMO-P1..P6` (`AaaDemoPhysicsRules.js`) & 15 luật AAA Oracle/Watchdog; `DemoRiggingCoherenceSync.js <= 210L`, file modular `< 250L`, file legacy `> 300L` chỉ nối hook mỏng (`<= 8L` tăng thêm).

---

## BƯỚC 1 — Vá Cache Tĩnh, Chống Lật Bản Lề 1-DOF, Xích Khớp & Substeps XPBD Trong Demo
- [x] `src/rigging/SlingStaticDrawCache.js` (`<= 135L`): bỏ `allowDemoReuse` (`140–180 mm` lag) & bỏ ép `tautBit=1/tBucket=1`; khi `demoActive` và `rigMoving`, trả về `false` tức thì (`0` đóng băng), chỉ tái sử dụng khi đứng yên tuyệt đối (`<= 0.5 mm`).
- [x] `src/rigging/MechanicalBearingAndJitterGuard.js` (`<= 247L`) & `src/rigging/ShackleHingeKinematicsSolver.js` (`<= 158L`): thêm `isSuspendedLoad` + `slackHold >= 4` chống nhấp nháy `engaged -> false` (lật về `76°` droop) khi solver tụt lực căng 1 frame lúc đang treo/nhấc Demo.
- [x] `src/rigging/UnifiedShackleSync.js` (`<= 122L`): bỏ kẹp `beamHalfLimitX` kéo lệch ma ní dầm, chuẩn hóa fallback `hwMeshes` theo pháp tuyến `lugNormals[i]` trừ `cornerSag[i]`.
- [x] `src/sim/physics/beams/XpbdFrameOrchestrator.js` (`<= 225L`): nâng `substeps = 16` khi `demoActive` đang chuyển động/treo hàng để triệt tiêu dao động lực căng `T -> 0`.

## BƯỚC 2 — Tạo `src/rigging/DemoRiggingCoherenceSync.js` (`<= 210L`) & Export Qua `src/rigging/index.js`
- [x] Tạo `src/rigging/DemoRiggingCoherenceSync.js` (`199L <= 210L`, `// @purpose:`, zero-alloc scratch) + `src/rigging/DemoRiggingCoherenceAudit.js` (`76L`):
  - `computeSustainedSlingTensionN`: giữ sàn lực căng liên tục cho ma ní theo tải treo/căng Demo (không sửa `cable.tensionT` để giữ chuẩn `DEMO-P4`).
  - `syncRiggingChainCoherence`: làm mới `matrixWorld(true)` cho Hook/Cargo/Beams, khóa chặt chuỗi `[Lỗ Tai cẩu Padeye -> Chốt & Cung Ma ní 1-DOF -> Bẹn cáp Thimble / Đốt cuối Xích -> Thân Cáp -> Móc cẩu / Dầm] <= 2.0 mm` ngay trước render.
  - `measureRiggingChainCoherence`: đo sai số tách khớp thực tế trong không gian thế giới (`maxPadeyeToPinMm`, `maxBeamLugToPinMm`, `maxCrownToEyeMm`, `maxEyeToRopeMm`).
- [x] Export 3 hàm qua `src/rigging/index.js`.

## BƯỚC 3 — Khóa Thứ Tự Frame Tại `MainAnimationLoop.js`, `DemoDirector.js`, `draw_update.js`, `telemetry.js` & `step_engine.js`
- [x] `src/ui/demo/DemoDirector.js` (`244L`) + `src/sim/library/reconstruction_export.js` (`202L`) + `src/sim/library/modules/MainAnimationLoop.js` (`228L`): khóa `SafeLiftDemo.onFrame(SIM_STEP)` chạy đồng bộ ngay trước `stepPhysicsEngine()` trong vòng tích lũy cố định `1/60s` (`hudOnly` cho frame phụ), đưa `SafeLiftDestructionFx.step` lên trước `updateSceneAndTelemetry()`, và gọi `RIG.syncRiggingChainCoherence` ngay trước `render()`.
- [x] `src/sim/rigging/draw_update.js` (`+4/-2L`), `src/sim/telemetry.js` (`+3L`), `src/sim/physics/step_engine.js` (`+6/-1L`): bỏ `rafStagger` trên xích đang di chuyển/Demo, bỏ cấp phát `new PCS()` thừa khi `demoActive`, cập nhật `matrixWorld(true)` trước `paintSling`, truyền `chordM` thực & `isSuspendedLoad` cho `jointLinks`, gọi `syncRiggingChainCoherence` cuối `alignLinkedHardware`.

## BƯỚC 4 — Test Định Lượng, E2E Demo 1080p & Đóng Gói Đồng Đội
- [x] Tạo `test/v96_demo_rigging_chain_coherence.test.js` (`214L <= 245L`): kiểm chứng `SlingStaticDrawCache` `0` đóng băng khi Demo chạy, `0` lật bản lề ma ní 180 frame khi tụt `T`, và `<= 2.0 mm` liền mạch chuỗi Tai cẩu–Ma ní–Bẹn/Xích–Dây qua 240 frame Demo 3D (`wire`, `chain`, `web`).
- [x] Chạy PASS 100%: `v96`, `v95`, `performance_idle_and_ram`, `demo_mode_beat_sync`, `v93`, `e2e/v91_flexible_oog_demo_stability.spec.js`, `e2e/v93_studio_demo_cinematography_audit.spec.js`, `auto_check.ps1`, `architecture:gate`, `auto_done.ps1`, `npm run sync:gemini`.
